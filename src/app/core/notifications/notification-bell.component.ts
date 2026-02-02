import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotificationService } from './notification.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="relative">
      <button (click)="open.set(!open())" class="relative p-2 text-gray-400 hover:text-gray-600 transition-colors">
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        @if (notificationService.unreadCount() > 0) {
          <span class="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
            {{ notificationService.unreadCount() > 9 ? '9+' : notificationService.unreadCount() }}
          </span>
        }
      </button>

      @if (open()) {
        <div class="absolute right-0 top-full mt-2 w-80 rounded-lg border border-gray-200 bg-white shadow-lg z-50">
          <div class="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <h3 class="text-sm font-semibold text-gray-900">Notifications</h3>
            @if (notificationService.unreadCount() > 0) {
              <button (click)="notificationService.markAllAsRead()" class="text-xs text-indigo-600 hover:text-indigo-800">Mark all read</button>
            }
          </div>
          <div class="max-h-80 overflow-y-auto">
            @for (n of notificationService.notifications(); track n.id) {
              <div
                (click)="notificationService.markAsRead(n.id)"
                [class]="'flex gap-3 px-4 py-3 border-b border-gray-50 cursor-pointer hover:bg-gray-50 ' + (!n.read ? 'bg-indigo-50/50' : '')"
              >
                <div class="shrink-0 mt-0.5">
                  <span [class]="'block h-2 w-2 rounded-full ' + (!n.read ? 'bg-indigo-500' : 'bg-transparent')"></span>
                </div>
                <div class="min-w-0">
                  <p class="text-xs font-medium text-gray-900 truncate">{{ n.title }}</p>
                  <p class="text-xs text-gray-500 line-clamp-2 mt-0.5">{{ n.message }}</p>
                  <p class="text-[10px] text-gray-400 mt-1">{{ n.createdAt | date:'short' }}</p>
                </div>
              </div>
            } @empty {
              <div class="px-4 py-8 text-center text-xs text-gray-400">No notifications</div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class NotificationBellComponent implements OnInit, OnDestroy {
  readonly notificationService = inject(NotificationService);
  open = signal(false);

  ngOnInit() {
    this.notificationService.startListening();
  }

  ngOnDestroy() {
    this.notificationService.stopListening();
  }
}
