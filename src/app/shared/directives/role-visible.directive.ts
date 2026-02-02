import {
  Directive,
  inject,
  input,
  effect,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

const ROLE_HIERARCHY = ['viewer', 'business', 'legal', 'admin', 'owner'];

@Directive({
  selector: '[appRoleVisible]',
  standalone: true,
})
export class RoleVisibleDirective {
  private readonly authService = inject(AuthService);
  private readonly templateRef = inject(TemplateRef<any>);
  private readonly viewContainer = inject(ViewContainerRef);
  private hasView = false;

  appRoleVisible = input.required<string>();

  constructor() {
    effect(() => {
      const minRole = this.appRoleVisible();
      const user = this.authService.currentUser();
      const userRoleIndex = user ? ROLE_HIERARCHY.indexOf(user.role) : -1;
      const requiredIndex = ROLE_HIERARCHY.indexOf(minRole);

      if (userRoleIndex >= requiredIndex && !this.hasView) {
        this.viewContainer.createEmbeddedView(this.templateRef);
        this.hasView = true;
      } else if (userRoleIndex < requiredIndex && this.hasView) {
        this.viewContainer.clear();
        this.hasView = false;
      }
    });
  }
}
