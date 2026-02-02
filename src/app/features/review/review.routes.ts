import { Routes } from '@angular/router';

export const reviewRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./review-upload.component').then((m) => m.ReviewUploadComponent),
  },
  {
    path: 'results',
    loadComponent: () =>
      import('./review-results/review-results.component').then(
        (m) => m.ReviewResultsComponent,
      ),
  },
  {
    path: 'playbooks',
    loadComponent: () =>
      import('./playbooks/playbook-list.component').then(
        (m) => m.PlaybookListComponent,
      ),
  },
  {
    path: 'playbooks/new',
    loadComponent: () =>
      import('./playbooks/playbook-editor.component').then(
        (m) => m.PlaybookEditorComponent,
      ),
  },
  {
    path: 'playbooks/:playbookId',
    loadComponent: () =>
      import('./playbooks/playbook-editor.component').then(
        (m) => m.PlaybookEditorComponent,
      ),
  },
];
