import { Routes } from '@angular/router';

export const workflowsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./workflow-list.component').then((m) => m.WorkflowListComponent),
  },
  {
    path: 'new',
    loadComponent: () => import('./workflow-builder/workflow-builder.component').then((m) => m.WorkflowBuilderComponent),
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./workflow-builder/workflow-builder.component').then((m) => m.WorkflowBuilderComponent),
  },
  {
    path: 'approvals',
    loadComponent: () => import('./approval-queue.component').then((m) => m.ApprovalQueueComponent),
  },
  {
    path: 'intake',
    loadComponent: () => import('./intake-forms/intake-form-list.component').then((m) => m.IntakeFormListComponent),
  },
  {
    path: 'intake/new',
    loadComponent: () => import('./intake-forms/intake-form-builder.component').then((m) => m.IntakeFormBuilderComponent),
  },
  {
    path: 'intake/:id/edit',
    loadComponent: () => import('./intake-forms/intake-form-builder.component').then((m) => m.IntakeFormBuilderComponent),
  },
];
