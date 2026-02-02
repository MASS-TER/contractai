import { Routes } from '@angular/router';

export const tasksRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./task-list.component').then((m) => m.TaskListComponent),
  },
  {
    path: 'queue',
    loadComponent: () =>
      import('./task-queue.component').then((m) => m.TaskQueueComponent),
  },
  {
    path: ':taskId',
    loadComponent: () =>
      import('./task-detail.component').then((m) => m.TaskDetailComponent),
  },
];
