import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from './auth.service';
import { ToastService } from '../../shared/components/toast.service';

const ROLE_HIERARCHY = ['viewer', 'business', 'legal', 'admin', 'owner'];

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const requiredRole = route.data['minRole'] as string;
  const user = authService.currentUser();

  if (!user) {
    return router.createUrlTree(['/login']);
  }

  const userRoleIndex = ROLE_HIERARCHY.indexOf(user.role);
  const requiredRoleIndex = ROLE_HIERARCHY.indexOf(requiredRole);

  if (userRoleIndex >= requiredRoleIndex) {
    return true;
  }

  toast.error('You do not have permission to access this page.');
  return router.createUrlTree(['/dashboard']);
};
