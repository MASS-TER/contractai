import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-settings-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="p-6 space-y-6">
      <h1 class="text-2xl font-bold text-gray-900">Settings</h1>

      <div class="flex gap-1 border-b border-gray-200">
        @for (tab of tabs; track tab.route) {
          <a
            [routerLink]="tab.route"
            routerLinkActive="border-indigo-600 text-indigo-600"
            [routerLinkActiveOptions]="{ exact: true }"
            class="px-4 py-2.5 text-sm font-medium border-b-2 border-transparent text-gray-500 hover:text-gray-700 transition-colors"
          >{{ tab.label }}</a>
        }
      </div>

      <router-outlet />
    </div>
  `,
})
export class SettingsShellComponent {
  tabs = [
    { label: 'API Keys', route: 'api-keys' },
    { label: 'Webhooks', route: 'webhooks' },
    { label: 'Integrations', route: 'integrations' },
    { label: 'Billing', route: 'billing' },
    { label: 'SSO', route: 'sso' },
    { label: 'Audit Log', route: 'audit-log' },
    { label: 'Branding', route: 'branding' },
    { label: 'Data Residency', route: 'data-residency' },
  ];
}
