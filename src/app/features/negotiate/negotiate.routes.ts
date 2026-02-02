import { Routes } from '@angular/router';

export const negotiateRoutes: Routes = [
  {
    path: ':contractId',
    loadComponent: () =>
      import('./negotiate-room.component').then((m) => m.NegotiateRoomComponent),
  },
];
