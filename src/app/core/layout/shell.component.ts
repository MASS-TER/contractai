import { Component, signal, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './sidebar.component';
import { TopbarComponent } from './topbar.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <!-- Sidebar: hidden on mobile by default, shown via mobileOpen -->
    <!-- Mobile backdrop -->
    @if (mobileOpen()) {
      <div
        class="fixed inset-0 z-20 bg-black/50 lg:hidden"
        (click)="closeMobile()"
      ></div>
    }

    <!-- Sidebar wrapper -->
    <div
      [class]="
        'fixed inset-y-0 left-0 z-30 transition-transform duration-300 lg:translate-x-0 ' +
        (mobileOpen() ? 'translate-x-0' : '-translate-x-full')
      "
    >
      <app-sidebar
        (toggled)="onSidebarToggled($event)"
      />
    </div>

    <!-- Main layout -->
    <div
      [class]="
        'flex min-h-screen flex-col transition-all duration-300 ' +
        (sidebarCollapsed() ? 'lg:ml-16' : 'lg:ml-64')
      "
    >
      <app-topbar (menuToggled)="toggleMobile()" />

      <main class="flex-1 bg-gray-50">
        <router-outlet />
      </main>
    </div>
  `,
})
export class ShellComponent {
  readonly sidebar = viewChild(SidebarComponent);

  sidebarCollapsed = signal(false);
  mobileOpen = signal(false);

  onSidebarToggled(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
  }

  toggleMobile(): void {
    this.mobileOpen.update((v) => !v);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }
}
