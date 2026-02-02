import { Routes } from '@angular/router';

export const signaturesRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./signature-tracker.component').then((m) => m.SignatureTrackerComponent),
  },
  {
    path: 'request',
    loadComponent: () => import('./signature-request.component').then((m) => m.SignatureRequestComponent),
  },
];
