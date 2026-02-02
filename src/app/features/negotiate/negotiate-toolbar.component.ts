import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { PresenceAvatarsComponent } from '../../shared/components/presence-avatars.component';
import type { PresenceUser } from '../../core/realtime/presence.service';

@Component({
  selector: 'app-negotiate-toolbar',
  standalone: true,
  imports: [StatusBadgeComponent, PresenceAvatarsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-between border-b border-gray-200 bg-white p-3">
      <!-- Left: title + status -->
      <div class="flex items-center gap-3 min-w-0">
        <h1 class="truncate text-lg font-semibold text-gray-900">
          {{ contractTitle() }}
        </h1>
        <app-status-badge [status]="contractStatus()" />
      </div>

      <!-- Center: presence avatars -->
      <div class="hidden sm:flex items-center justify-center">
        <app-presence-avatars [users]="users()" />
      </div>

      <!-- Right: action buttons -->
      <div class="flex items-center gap-2">
        <button
          type="button"
          (click)="onDownload.emit()"
          class="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
        >
          Download
        </button>
        <button
          type="button"
          (click)="onLock.emit()"
          class="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
        >
          Lock/Unlock
        </button>
        <button
          type="button"
          (click)="onSendForSigning.emit()"
          class="inline-flex items-center rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
        >
          Send for Signing
        </button>
      </div>
    </div>
  `,
})
export class NegotiateToolbarComponent {
  readonly contractTitle = input<string>('');
  readonly contractStatus = input<string>('draft');
  readonly users = input<PresenceUser[]>([]);

  readonly onLock = output<void>();
  readonly onDownload = output<void>();
  readonly onSendForSigning = output<void>();
}
