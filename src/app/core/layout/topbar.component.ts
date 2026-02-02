import { Component, output } from '@angular/core';
import { NotificationBellComponent } from '../notifications/notification-bell.component';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [NotificationBellComponent],
  template: `
    <header
      class="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 shadow-sm"
    >
      <!-- Left section -->
      <div class="flex items-center gap-3">
        <!-- Hamburger menu: mobile only -->
        <button
          (click)="menuToggled.emit()"
          class="rounded-md p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors lg:hidden"
          aria-label="Toggle navigation menu"
        >
          <svg
            class="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <!-- App name -->
        <span class="text-xl font-bold text-gray-900 tracking-tight">Pactly</span>
      </div>

      <!-- Right section -->
      <div class="flex items-center gap-3">
        <!-- Notification bell -->
        <app-notification-bell />

        <!-- User avatar placeholder -->
        <div
          class="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-sm font-medium text-gray-600"
          aria-label="User avatar"
        >
          U
        </div>

        <!-- Sign out button -->
        <button
          class="rounded-md px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
        >
          Sign out
        </button>
      </div>
    </header>
  `,
})
export class TopbarComponent {
  menuToggled = output<void>();
}
