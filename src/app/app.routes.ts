import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/marketing/marketing.routes').then(m => m.marketingRoutes),
  },
  { path: 'login', loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent) },
  { path: 'signup', loadComponent: () => import('./features/auth/signup.component').then(m => m.SignupComponent) },
  {
    path: 'negotiate',
    loadComponent: () => import('./features/negotiate/negotiate-entry.component').then(m => m.NegotiateEntryComponent),
  },
  {
    path: '',
    loadComponent: () => import('./core/layout/shell.component').then(m => m.ShellComponent),
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'projects', loadChildren: () => import('./features/projects/projects.routes').then(m => m.projectsRoutes) },
      { path: 'contracts', loadChildren: () => import('./features/contracts/contracts.routes').then(m => m.contractsRoutes) },
      {
        path: 'negotiate/:contractId',
        loadComponent: () => import('./features/negotiate/negotiate-room.component').then(m => m.NegotiateRoomComponent),
      },
      { path: 'review', loadChildren: () => import('./features/review/review.routes').then(m => m.reviewRoutes) },
      { path: 'tasks', loadChildren: () => import('./features/tasks/tasks.routes').then(m => m.tasksRoutes) },
      { path: 'templates', loadChildren: () => import('./features/templates/templates.routes').then(m => m.templatesRoutes) },
      { path: 'workflows', loadChildren: () => import('./features/workflows/workflows.routes').then(m => m.workflowsRoutes) },
      { path: 'signatures', loadChildren: () => import('./features/signatures/signatures.routes').then(m => m.signaturesRoutes) },
      { path: 'analytics', loadChildren: () => import('./features/analytics/analytics.routes').then(m => m.analyticsRoutes) },
      { path: 'redline', loadComponent: () => import('./features/redline/redline-viewer.component').then(m => m.RedlineViewerComponent) },
      { path: 'settings', loadChildren: () => import('./features/settings/settings.routes').then(m => m.settingsRoutes) },
    ],
  },
  {
    path: 'intake/:formId',
    loadComponent: () => import('./features/intake/intake-form-public.component').then(m => m.IntakeFormPublicComponent),
  },
  { path: '**', redirectTo: '' },
];
