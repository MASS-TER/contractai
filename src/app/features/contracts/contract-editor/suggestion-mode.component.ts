import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { Annotation } from '../../../shared/models/contract.model';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';

export type SuggestionAnnotation = Annotation & { id: string };

@Component({
  selector: 'app-suggestion-mode',
  standalone: true,
  imports: [RelativeTimePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-2 p-2">
      @for (s of suggestions(); track s.id) {
        <div
          class="rounded-lg border p-3 text-sm"
          [class]="
            s.status === 'accepted'
              ? 'border-green-200 bg-green-50'
              : s.status === 'rejected'
                ? 'border-red-200 bg-red-50'
                : 'border-amber-200 bg-amber-50'
          "
        >
          <div class="flex items-center gap-2 mb-1">
            <span class="font-medium text-gray-700">{{ s.authorEmail }}</span>
            <span class="text-xs px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded-full"
              >suggestion</span
            >
            <span class="text-xs text-gray-400">{{ s.createdAt | relativeTime }}</span>
          </div>
          <p class="text-gray-700">{{ s.content }}</p>
          @if (s.status === 'open' && canReview()) {
            <div class="mt-2 flex gap-2">
              <button
                (click)="onAccept.emit(s.id)"
                class="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
              >
                Accept
              </button>
              <button
                (click)="onReject.emit(s.id)"
                class="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
              >
                Reject
              </button>
            </div>
          }
          @if (s.status !== 'open') {
            <span
              class="mt-1 inline-block text-xs font-medium"
              [class]="s.status === 'accepted' ? 'text-green-700' : 'text-red-700'"
            >
              {{ s.status }}
            </span>
          }
        </div>
      } @empty {
        <p class="text-center text-sm text-gray-400 py-4">No suggestions</p>
      }
    </div>
  `,
})
export class SuggestionModeComponent {
  readonly suggestions = input<SuggestionAnnotation[]>([]);
  readonly canReview = input<boolean>(false);

  readonly onAccept = output<string>();
  readonly onReject = output<string>();
}
