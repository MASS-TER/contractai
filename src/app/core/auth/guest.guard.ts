import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth, getIdTokenResult } from '@angular/fire/auth';
import { AuthService } from './auth.service';

export const guestGuard: CanActivateFn = async (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const auth = inject(Auth);
  const user = authService.currentUser();

  if (!user) {
    return router.createUrlTree(['/login']);
  }

  // Internal (non-guest) users can access any contract
  if (user.role !== 'guest') {
    return true;
  }

  // Guest users: verify the route's contractId matches their allowed contract
  const routeContractId = route.paramMap.get('contractId');

  if (!routeContractId) {
    return router.createUrlTree(['/login']);
  }

  const firebaseUser = auth.currentUser;
  if (!firebaseUser) {
    return router.createUrlTree(['/login']);
  }

  const tokenResult = await getIdTokenResult(firebaseUser);
  const allowedContractId = tokenResult.claims['allowedContractId'] as string | undefined;

  if (allowedContractId === routeContractId) {
    return true;
  }

  return router.createUrlTree(['/login']);
};
