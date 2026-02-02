import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  input,
  effect,
  DestroyRef,
  ElementRef,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Firestore,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from '@angular/fire/firestore';
import { AuthService } from '../../core/auth/auth.service';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';
import type { Annotation, AuthorRole } from '../../shared/models/contract.model';

type CommentEntry = Annotation & { id: string };

@Component({
  selector: 'app-negotiate-sidebar',
  standalone: true,
  imports: [FormsModule, RelativeTimePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex h-full flex-col">
      <!-- Tab headers -->
      <div class="flex border-b border-gray-200">
        <button
          (click)="activeTab.set('comments')"
          [class]="
            activeTab() === 'comments'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-500'
          "
          class="flex-1 px-4 py-3 text-sm font-medium"
        >
          Comments
        </button>
        <button
          (click)="activeTab.set('activity')"
          [class]="
            activeTab() === 'activity'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-500'
          "
          class="flex-1 px-4 py-3 text-sm font-medium"
        >
          Activity
        </button>
      </div>

      <!-- Comments tab -->
      @if (activeTab() === 'comments') {
        <div #commentsList class="flex-1 space-y-3 overflow-y-auto p-3">
          @for (comment of comments(); track comment.id) {
            <div class="flex gap-2">
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium text-white"
                [class]="
                  comment.authorRole === 'guest'
                    ? 'bg-green-500'
                    : 'bg-blue-500'
                "
              >
                {{ comment.authorEmail[0]?.toUpperCase() ?? '?' }}
              </div>
              <div class="flex-1">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-medium text-gray-900">{{
                    comment.authorEmail
                  }}</span>
                  <span
                    class="rounded-full px-1.5 py-0.5 text-xs"
                    [class]="
                      comment.authorRole === 'guest'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-blue-100 text-blue-700'
                    "
                  >
                    {{ comment.authorRole }}
                  </span>
                </div>
                <p class="mt-0.5 text-sm text-gray-700">
                  {{ comment.content }}
                </p>
                <span class="text-xs text-gray-400">{{
                  comment.createdAt | relativeTime
                }}</span>
              </div>
            </div>
          } @empty {
            <p class="mt-8 text-center text-sm text-gray-400">
              No comments yet
            </p>
          }
        </div>
        <!-- New comment input -->
        <div class="border-t border-gray-200 p-3">
          <div class="flex gap-2">
            <input
              type="text"
              [(ngModel)]="newComment"
              placeholder="Add a comment..."
              (keydown.enter)="postComment()"
              class="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
            <button
              (click)="postComment()"
              [disabled]="!newComment()"
              class="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      }

      <!-- Activity tab -->
      @if (activeTab() === 'activity') {
        <div class="flex-1 space-y-2 overflow-y-auto p-3">
          @for (event of activityFeed(); track event.id) {
            <div
              class="flex items-start gap-2 rounded-md border border-gray-100 bg-gray-50 px-3 py-2"
            >
              <div
                class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-300 text-xs font-medium text-white"
              >
                {{ event.authorEmail[0]?.toUpperCase() ?? '?' }}
              </div>
              <div class="flex-1 text-sm text-gray-700">
                <span class="font-medium">{{ event.authorEmail }}</span>
                added a
                <span class="font-medium">{{ event.type }}</span>
                <span class="ml-1 text-xs text-gray-400">{{
                  event.createdAt | relativeTime
                }}</span>
              </div>
            </div>
          } @empty {
            <p class="mt-8 text-center text-sm text-gray-400">
              No activity yet
            </p>
          }
        </div>
      }
    </div>
  `,
})
export class NegotiateSidebarComponent {
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly contractId = input.required<string>();
  readonly orgId = input.required<string>();
  readonly projectId = input.required<string>();

  readonly activeTab = signal<'comments' | 'activity'>('comments');
  readonly comments = signal<CommentEntry[]>([]);
  readonly activityFeed = signal<CommentEntry[]>([]);
  readonly newComment = signal('');

  private readonly commentsList =
    viewChild<ElementRef<HTMLDivElement>>('commentsList');

  private commentsUnsubscribe: (() => void) | null = null;
  private activityUnsubscribe: (() => void) | null = null;

  constructor() {
    // React to input changes and set up Firestore listeners
    effect(() => {
      const cId = this.contractId();
      const oId = this.orgId();
      const pId = this.projectId();

      if (!cId || !oId || !pId) return;

      this.teardownListeners();
      this.setupCommentsListener(oId, pId, cId);
      this.setupActivityListener(oId, pId, cId);
    });

    // Auto-scroll to bottom when comments change
    effect(() => {
      const items = this.comments();
      if (items.length > 0) {
        // Defer so the DOM has time to render
        queueMicrotask(() => {
          const el = this.commentsList()?.nativeElement;
          if (el) {
            el.scrollTop = el.scrollHeight;
          }
        });
      }
    });

    this.destroyRef.onDestroy(() => {
      this.teardownListeners();
    });
  }

  async postComment(): Promise<void> {
    const text = this.newComment().trim();
    if (!text) return;

    const user = this.authService.currentUser();
    if (!user) return;

    const oId = this.orgId();
    const pId = this.projectId();
    const cId = this.contractId();
    if (!oId || !pId || !cId) return;

    const authorRole: AuthorRole =
      user.role === 'guest' ? 'guest' : 'internal';

    const annotationsCol = collection(
      this.firestore,
      'organizations',
      oId,
      'projects',
      pId,
      'contracts',
      cId,
      'annotations',
    );

    this.newComment.set('');

    try {
      await addDoc(annotationsCol, {
        type: 'comment',
        content: text,
        authorId: user.uid,
        authorEmail: user.email ?? '',
        authorRole,
        status: 'open',
        pageNumber: null,
        coordinates: null,
        textRange: null,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('[NegotiateSidebar] Failed to post comment', err);
    }
  }

  private setupCommentsListener(
    orgId: string,
    projectId: string,
    contractId: string,
  ): void {
    const annotationsCol = collection(
      this.firestore,
      'organizations',
      orgId,
      'projects',
      projectId,
      'contracts',
      contractId,
      'annotations',
    );

    const q = query(
      annotationsCol,
      where('type', '==', 'comment'),
      orderBy('createdAt', 'asc'),
    );

    this.commentsUnsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const entries: CommentEntry[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Annotation, 'createdAt'> & {
            createdAt: { toDate?: () => Date } | Date | null;
          }),
          createdAt:
            (
              d.data() as {
                createdAt: { toDate?: () => Date } | Date | null;
              }
            ).createdAt &&
            typeof (
              d.data() as {
                createdAt: { toDate?: () => Date };
              }
            ).createdAt.toDate === 'function'
              ? (
                  d.data() as {
                    createdAt: { toDate: () => Date };
                  }
                ).createdAt.toDate()
              : new Date(),
        })) as CommentEntry[];
        this.comments.set(entries);
      },
      (err) => {
        console.error(
          '[NegotiateSidebar] Comments listener error',
          err,
        );
      },
    );
  }

  private setupActivityListener(
    orgId: string,
    projectId: string,
    contractId: string,
  ): void {
    const annotationsCol = collection(
      this.firestore,
      'organizations',
      orgId,
      'projects',
      projectId,
      'contracts',
      contractId,
      'annotations',
    );

    const q = query(annotationsCol, orderBy('createdAt', 'desc'));

    this.activityUnsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const entries: CommentEntry[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Annotation, 'createdAt'> & {
            createdAt: { toDate?: () => Date } | Date | null;
          }),
          createdAt:
            (
              d.data() as {
                createdAt: { toDate?: () => Date } | Date | null;
              }
            ).createdAt &&
            typeof (
              d.data() as {
                createdAt: { toDate?: () => Date };
              }
            ).createdAt.toDate === 'function'
              ? (
                  d.data() as {
                    createdAt: { toDate: () => Date };
                  }
                ).createdAt.toDate()
              : new Date(),
        })) as CommentEntry[];
        this.activityFeed.set(entries);
      },
      (err) => {
        console.error(
          '[NegotiateSidebar] Activity listener error',
          err,
        );
      },
    );
  }

  private teardownListeners(): void {
    this.commentsUnsubscribe?.();
    this.commentsUnsubscribe = null;
    this.activityUnsubscribe?.();
    this.activityUnsubscribe = null;
  }
}
