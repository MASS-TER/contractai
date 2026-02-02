import { Routes } from '@angular/router';

export const contractsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./contract-list/contract-list.component').then(
        (m) => m.ContractListComponent,
      ),
  },
  {
    path: ':projectId/:id',
    loadComponent: () =>
      import('./contract-detail/contract-detail.component').then(
        (m) => m.ContractDetailComponent,
      ),
  },
];
