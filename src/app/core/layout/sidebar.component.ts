import { Component, signal, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavLink {
  icon: string;
  label: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside
      [class]="
        'fixed inset-y-0 left-0 z-30 flex flex-col bg-gray-900 text-white transition-all duration-300 ' +
        (collapsed() ? 'w-16' : 'w-64')
      "
    >
      <!-- Logo / Brand -->
      <div class="flex h-16 items-center justify-between px-4 border-b border-gray-800">
        @if (!collapsed()) {
          <span class="text-lg font-bold tracking-wide">Pactly</span>
        }
        <button
          (click)="toggleCollapsed()"
          class="p-1.5 rounded-md hover:bg-gray-800 transition-colors"
          aria-label="Toggle sidebar"
        >
          <svg
            class="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            @if (collapsed()) {
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            } @else {
              <path stroke-linecap="round" stroke-linejoin="round" d="M11 19l-7-7 7-7M19 19l-7-7 7-7" />
            }
          </svg>
        </button>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 overflow-y-auto py-4">
        <ul class="space-y-1 px-2">
          @for (link of navLinks; track link.route) {
            <li>
              <a
                [routerLink]="link.route"
                routerLinkActive="bg-gray-800 text-white"
                [routerLinkActiveOptions]="{ exact: link.route === '/dashboard' }"
                [class]="
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white transition-colors ' +
                  (collapsed() ? 'justify-center' : '')
                "
                [title]="link.label"
              >
                <span class="text-lg shrink-0" aria-hidden="true">{{ link.icon }}</span>
                @if (!collapsed()) {
                  <span>{{ link.label }}</span>
                }
              </a>
            </li>
          }
        </ul>
      </nav>

      <!-- Footer -->
      <div class="border-t border-gray-800 p-4">
        @if (!collapsed()) {
          <p class="text-xs text-gray-500">Pactly CLM v0.1</p>
        }
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  collapsed = signal(false);
  toggled = output<boolean>();

  readonly navLinks: NavLink[] = [
    { icon: '\u{1F4CA}', label: 'Dashboard', route: '/dashboard' },
    { icon: '\u{1F4C1}', label: 'Projects', route: '/projects' },
    { icon: '\u{1F4C4}', label: 'Contracts', route: '/contracts' },
    { icon: '\u{1F9E0}', label: 'AI Review', route: '/review' },
    { icon: '\u{2705}', label: 'Tasks', route: '/tasks' },
    { icon: '\u{1F4CB}', label: 'Templates', route: '/templates' },
    { icon: '\u{1F504}', label: 'Workflows', route: '/workflows' },
    { icon: '\u{270D}\u{FE0F}', label: 'Signatures', route: '/signatures' },
    { icon: '\u{1F4C8}', label: 'Analytics', route: '/analytics' },
    { icon: '\u{2699}\u{FE0F}', label: 'Settings', route: '/settings' },
  ];

  toggleCollapsed(): void {
    this.collapsed.update((v) => !v);
    this.toggled.emit(this.collapsed());
  }

  setCollapsed(value: boolean): void {
    this.collapsed.set(value);
    this.toggled.emit(value);
  }
}
