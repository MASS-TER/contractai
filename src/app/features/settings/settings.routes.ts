import { Routes } from '@angular/router';

export const settingsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./settings-shell.component').then((m) => m.SettingsShellComponent),
    children: [
      { path: '', redirectTo: 'api-keys', pathMatch: 'full' },
      {
        path: 'api-keys',
        loadComponent: () => import('./api-keys.component').then((m) => m.ApiKeysComponent),
      },
      {
        path: 'webhooks',
        loadComponent: () => import('./webhooks.component').then((m) => m.WebhooksComponent),
      },
      {
        path: 'integrations',
        loadComponent: () => import('./integrations.component').then((m) => m.IntegrationsComponent),
      },
      {
        path: 'billing',
        loadComponent: () => import('./billing.component').then((m) => m.BillingComponent),
      },
      {
        path: 'sso',
        loadComponent: () => import('./sso-config.component').then((m) => m.SsoConfigComponent),
      },
      {
        path: 'audit-log',
        loadComponent: () => import('./audit-log.component').then((m) => m.AuditLogComponent),
      },
      {
        path: 'branding',
        loadComponent: () => import('./branding.component').then((m) => m.BrandingComponent),
      },
      {
        path: 'data-residency',
        loadComponent: () => import('./data-residency.component').then((m) => m.DataResidencyComponent),
      },
    ],
  },
];
