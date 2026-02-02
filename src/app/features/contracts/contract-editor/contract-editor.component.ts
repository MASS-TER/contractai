import {
  Component,
  input,
  output,
  signal,
  ElementRef,
  afterNextRender,
  inject,
  DestroyRef,
  effect,
  viewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Editor, Extension } from '@tiptap/core';
import { StarterKit } from '@tiptap/starter-kit';
import { Collaboration } from '@tiptap/extension-collaboration';
import { CollaborationCursor } from '@tiptap/extension-collaboration-cursor';
import { Awareness } from 'y-protocols/awareness';
import { YjsFirestoreProvider } from '../../../core/realtime/yjs-firestore.provider';
import { AuthService } from '../../../core/auth/auth.service';
import { TextRange } from '../../../shared/models/contract.model';

export interface TextSelection {
  text: string;
  range: TextRange;
  position: { top: number; left: number };
}

/** Generate a random hex color for cursor identification. */
function randomCursorColor(): string {
  const colors = [
    '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3',
    '#00bcd4', '#009688', '#4caf50', '#ff9800', '#ff5722',
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

@Component({
  selector: 'app-contract-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="border border-gray-200 rounded-lg overflow-hidden">
      <!-- Toolbar -->
      <div class="flex flex-wrap gap-1 p-2 border-b border-gray-200 bg-gray-50">
        <button
          type="button"
          (click)="toggleBold()"
          [class.bg-gray-300]="isBoldActive()"
          class="px-2 py-1 text-sm font-bold rounded hover:bg-gray-200"
        >
          B
        </button>
        <button
          type="button"
          (click)="toggleItalic()"
          [class.bg-gray-300]="isItalicActive()"
          class="px-2 py-1 text-sm italic rounded hover:bg-gray-200"
        >
          I
        </button>
        <button
          type="button"
          (click)="toggleUnderline()"
          [class.bg-gray-300]="isUnderlineActive()"
          class="px-2 py-1 text-sm underline rounded hover:bg-gray-200"
        >
          U
        </button>

        <div class="w-px bg-gray-300 mx-1"></div>

        <button
          type="button"
          (click)="setHeading(1)"
          [class.bg-gray-300]="isHeadingActive(1)"
          class="px-2 py-1 text-sm rounded hover:bg-gray-200"
        >
          H1
        </button>
        <button
          type="button"
          (click)="setHeading(2)"
          [class.bg-gray-300]="isHeadingActive(2)"
          class="px-2 py-1 text-sm rounded hover:bg-gray-200"
        >
          H2
        </button>
        <button
          type="button"
          (click)="setHeading(3)"
          [class.bg-gray-300]="isHeadingActive(3)"
          class="px-2 py-1 text-sm rounded hover:bg-gray-200"
        >
          H3
        </button>

        <div class="w-px bg-gray-300 mx-1"></div>

        <button
          type="button"
          (click)="toggleBulletList()"
          [class.bg-gray-300]="isBulletListActive()"
          class="px-2 py-1 text-sm rounded hover:bg-gray-200"
        >
          &bull; List
        </button>
        <button
          type="button"
          (click)="toggleOrderedList()"
          [class.bg-gray-300]="isOrderedListActive()"
          class="px-2 py-1 text-sm rounded hover:bg-gray-200"
        >
          1. List
        </button>
        <button
          type="button"
          (click)="toggleBlockquote()"
          [class.bg-gray-300]="isBlockquoteActive()"
          class="px-2 py-1 text-sm rounded hover:bg-gray-200"
        >
          &ldquo; Quote
        </button>
      </div>
      <!-- Editor container -->
      <div
        #editorContainer
        class="prose max-w-none p-4 min-h-[300px] focus-within:ring-2 focus-within:ring-blue-500"
      ></div>
    </div>
  `,
  styles: `
    :host ::ng-deep .tiptap {
      outline: none;
      min-height: 280px;
    }
    :host ::ng-deep .tiptap p {
      margin: 0.5em 0;
    }
    :host ::ng-deep .tiptap h1 {
      font-size: 1.875rem;
      font-weight: 700;
      margin: 0.75em 0 0.5em;
    }
    :host ::ng-deep .tiptap h2 {
      font-size: 1.5rem;
      font-weight: 600;
      margin: 0.75em 0 0.5em;
    }
    :host ::ng-deep .tiptap h3 {
      font-size: 1.25rem;
      font-weight: 600;
      margin: 0.75em 0 0.5em;
    }
    :host ::ng-deep .tiptap ul {
      list-style: disc;
      padding-left: 1.5em;
      margin: 0.5em 0;
    }
    :host ::ng-deep .tiptap ol {
      list-style: decimal;
      padding-left: 1.5em;
      margin: 0.5em 0;
    }
    :host ::ng-deep .tiptap blockquote {
      border-left: 3px solid #d1d5db;
      padding-left: 1em;
      margin: 0.5em 0;
      color: #6b7280;
    }
    :host ::ng-deep .collaboration-cursor__caret {
      position: relative;
      border-left: 2px solid;
      border-right: none;
      margin-left: -1px;
      margin-right: -1px;
      pointer-events: none;
    }
    :host ::ng-deep .collaboration-cursor__label {
      position: absolute;
      top: -1.4em;
      left: -1px;
      font-size: 12px;
      font-weight: 600;
      padding: 0.1rem 0.3rem;
      border-radius: 3px 3px 3px 0;
      color: white;
      white-space: nowrap;
      user-select: none;
    }
  `,
})
export class ContractEditorComponent {
  readonly content = input<string>('');
  readonly editable = input<boolean>(true);
  readonly contractId = input<string>('');
  readonly collaborativeMode = input<boolean>(false);
  readonly contentChange = output<string>();
  readonly onTextSelected = output<TextSelection | null>();

  private readonly editorContainerRef =
    viewChild.required<ElementRef<HTMLElement>>('editorContainer');
  private readonly destroyRef = inject(DestroyRef);
  private readonly yjsProvider = inject(YjsFirestoreProvider);
  private readonly authService = inject(AuthService);

  private editor: Editor | null = null;
  private suppressContentUpdate = false;
  private yjsDestroyFn: (() => void) | null = null;

  /** Toolbar active-state signals */
  readonly isBoldActive = signal(false);
  readonly isItalicActive = signal(false);
  readonly isUnderlineActive = signal(false);
  private readonly headingActiveLevel = signal<number>(0);
  readonly isBulletListActive = signal(false);
  readonly isOrderedListActive = signal(false);
  readonly isBlockquoteActive = signal(false);

  constructor() {
    afterNextRender(() => {
      this.initEditor();
    });

    // React to parent content input changes (only in non-collaborative mode)
    effect(() => {
      const newContent = this.content();
      const ed = this.editor;
      if (ed && !this.suppressContentUpdate && !this.collaborativeMode()) {
        const currentHTML = ed.getHTML();
        if (newContent !== currentHTML) {
          this.suppressContentUpdate = true;
          ed.commands.setContent(newContent, { emitUpdate: false });
          this.suppressContentUpdate = false;
        }
      }
    });

    // React to editable input changes
    effect(() => {
      const isEditable = this.editable();
      this.editor?.setEditable(isEditable);
    });

    this.destroyRef.onDestroy(() => {
      this.editor?.destroy();
      this.editor = null;
      this.yjsDestroyFn?.();
      this.yjsDestroyFn = null;
    });
  }

  isHeadingActive(level: number): boolean {
    return this.headingActiveLevel() === level;
  }

  toggleBold(): void {
    this.editor?.chain().focus().toggleBold().run();
  }

  toggleItalic(): void {
    this.editor?.chain().focus().toggleItalic().run();
  }

  toggleUnderline(): void {
    this.editor?.chain().focus().toggleUnderline().run();
  }

  setHeading(level: 1 | 2 | 3): void {
    this.editor?.chain().focus().toggleHeading({ level }).run();
  }

  toggleBulletList(): void {
    this.editor?.chain().focus().toggleBulletList().run();
  }

  toggleOrderedList(): void {
    this.editor?.chain().focus().toggleOrderedList().run();
  }

  toggleBlockquote(): void {
    this.editor?.chain().focus().toggleBlockquote().run();
  }

  private initEditor(): void {
    const container = this.editorContainerRef().nativeElement;
    const isCollaborative = this.collaborativeMode() && !!this.contractId();

    const extensions: Extension[] = [];

    if (isCollaborative) {
      // Connect to Yjs document via our Firestore provider
      const { doc: ydoc, destroy } = this.yjsProvider.connect(this.contractId());
      this.yjsDestroyFn = destroy;

      // Create a local Awareness instance bound to this Y.Doc.
      // Awareness sync across clients requires a transport layer; cursor
      // positions are local-only unless awareness sync over Firestore is added.
      const awareness = new Awareness(ydoc);

      const user = this.authService.currentUser();
      const cursorColor = randomCursorColor();
      awareness.setLocalStateField('user', {
        name: user?.displayName ?? 'Anonymous',
        color: cursorColor,
      });

      // Wrap awareness in a provider-like object that CollaborationCursor expects
      const awarenessProvider = { awareness };

      // Use StarterKit with history disabled (Collaboration provides yUndoPlugin)
      extensions.push(
        StarterKit.configure({ history: false } as any) as unknown as Extension,
      );

      // Collaboration extension: wires ySyncPlugin + yUndoPlugin
      extensions.push(
        Collaboration.configure({
          document: ydoc,
          field: 'prosemirror',
        }) as unknown as Extension,
      );

      // CollaborationCursor: renders remote cursors via yCursorPlugin
      extensions.push(
        CollaborationCursor.configure({
          provider: awarenessProvider,
          user: {
            name: user?.displayName ?? 'Anonymous',
            color: cursorColor,
          },
        }) as unknown as Extension,
      );
    } else {
      // Non-collaborative mode: full StarterKit with built-in history
      extensions.push(StarterKit as unknown as Extension);
    }

    this.editor = new Editor({
      element: container,
      extensions,
      // In collaborative mode Yjs owns the content; do not set initial content
      ...(isCollaborative ? {} : { content: this.content() }),
      editable: this.editable(),
      onUpdate: ({ editor }) => {
        if (!this.suppressContentUpdate) {
          this.suppressContentUpdate = true;
          this.contentChange.emit(editor.getHTML());
          this.suppressContentUpdate = false;
        }
      },
      onSelectionUpdate: ({ editor }) => {
        this.updateActiveStates(editor);
        this.emitTextSelection(editor);
      },
      onTransaction: ({ editor }) => {
        this.updateActiveStates(editor);
      },
    });
  }

  private updateActiveStates(editor: Editor): void {
    this.isBoldActive.set(editor.isActive('bold'));
    this.isItalicActive.set(editor.isActive('italic'));
    this.isUnderlineActive.set(editor.isActive('underline'));

    if (editor.isActive('heading', { level: 1 })) {
      this.headingActiveLevel.set(1);
    } else if (editor.isActive('heading', { level: 2 })) {
      this.headingActiveLevel.set(2);
    } else if (editor.isActive('heading', { level: 3 })) {
      this.headingActiveLevel.set(3);
    } else {
      this.headingActiveLevel.set(0);
    }

    this.isBulletListActive.set(editor.isActive('bulletList'));
    this.isOrderedListActive.set(editor.isActive('orderedList'));
    this.isBlockquoteActive.set(editor.isActive('blockquote'));
  }

  private emitTextSelection(editor: Editor): void {
    const { from, to } = editor.state.selection;

    // If no text is selected (cursor only), emit null
    if (from === to) {
      this.onTextSelected.emit(null);
      return;
    }

    const selectedText = editor.state.doc.textBetween(from, to, ' ');
    if (!selectedText.trim()) {
      this.onTextSelected.emit(null);
      return;
    }

    // Get screen coordinates of the selection
    const domSelection = window.getSelection();
    if (!domSelection || domSelection.rangeCount === 0) {
      this.onTextSelected.emit(null);
      return;
    }

    const domRange = domSelection.getRangeAt(0);
    const rect = domRange.getBoundingClientRect();

    this.onTextSelected.emit({
      text: selectedText,
      range: { start: from, end: to },
      position: {
        top: rect.top + window.scrollY - 40,
        left: rect.left + window.scrollX + rect.width / 2,
      },
    });
  }
}
