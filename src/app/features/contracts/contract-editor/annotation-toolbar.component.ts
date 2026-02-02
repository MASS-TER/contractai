import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-annotation-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <div
        class="fixed z-50 bg-white shadow-lg rounded-lg border border-gray-200 p-1 flex gap-1"
        [style.top.px]="position().top"
        [style.left.px]="position().left"
      >
        <button
          (click)="onComment.emit()"
          class="px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded"
        >
          Comment
        </button>
        <button
          (click)="onSuggest.emit()"
          class="px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 rounded"
        >
          Suggest
        </button>
        <button
          (click)="onHighlight.emit()"
          class="px-3 py-1.5 text-xs font-medium text-yellow-700 hover:bg-yellow-50 rounded"
        >
          Highlight
        </button>
      </div>
    }
  `,
})
export class AnnotationToolbarComponent {
  readonly editorElement = input<HTMLElement | null>(null);
  readonly visible = input<boolean>(false);
  readonly position = input<{ top: number; left: number }>({ top: 0, left: 0 });

  readonly onComment = output<void>();
  readonly onSuggest = output<void>();
  readonly onHighlight = output<void>();
}
