import { Component, input, computed } from '@angular/core';
import type { PresenceUser } from '../../core/realtime/presence.service';

/**
 * Displays overlapping coloured avatar circles for users that are currently
 * present in a contract editing session.
 *
 * Shows at most 5 avatars; any overflow is indicated with a "+N" badge.
 */
@Component({
  selector: 'app-presence-avatars',
  standalone: true,
  template: `
    <div class="flex -space-x-2">
      @for (user of visibleUsers(); track user.uid) {
        <div
          class="relative flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium
                 text-white ring-2 ring-white"
          [style.background-color]="user.color"
          [title]="user.displayName"
        >
          {{ initial(user.displayName) }}
        </div>
      }
      @if (overflowCount() > 0) {
        <div
          class="relative flex h-8 w-8 items-center justify-center rounded-full bg-gray-200
                 text-xs font-medium text-gray-600 ring-2 ring-white"
          [title]="overflowCount() + ' more'"
        >
          +{{ overflowCount() }}
        </div>
      }
    </div>
  `,
})
export class PresenceAvatarsComponent {
  readonly users = input.required<PresenceUser[]>();

  private readonly maxVisible = 5;

  readonly visibleUsers = computed(() => this.users().slice(0, this.maxVisible));

  readonly overflowCount = computed(() => Math.max(0, this.users().length - this.maxVisible));

  /** Returns the upper-cased first letter of a display name. */
  initial(name: string): string {
    return (name?.[0] ?? '?').toUpperCase();
  }
}
