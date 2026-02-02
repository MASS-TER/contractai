import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { getIdTokenResult } from '@angular/fire/auth';
import { Auth } from '@angular/fire/auth';
import { AuthService } from '../../core/auth/auth.service';

interface ValidateTokenResponse {
  customToken: string;
}

@Component({
  selector: 'app-negotiate-entry',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen items-center justify-center bg-gray-50">
      <div class="w-full max-w-md rounded-lg bg-white p-8 shadow-lg text-center">
        @if (loading()) {
          <div class="flex flex-col items-center gap-4">
            <div class="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
            <p class="text-sm text-gray-600">Validating your access link...</p>
          </div>
        }
        @if (error()) {
          <div class="flex flex-col items-center gap-4">
            <div class="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <span class="text-2xl text-red-600">!</span>
            </div>
            <h2 class="text-lg font-semibold text-gray-900">Access Denied</h2>
            <p class="text-sm text-red-600">{{ error() }}</p>
            <p class="mt-2 text-xs text-gray-500">
              If you believe this is an error, please contact the person who sent you the link.
            </p>
          </div>
        }
      </div>
    </div>
  `,
})
export class NegotiateEntryComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly functions = inject(Functions);
  private readonly auth = inject(Auth);
  private readonly authService = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal('');

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');

    if (!token) {
      this.loading.set(false);
      this.error.set('No access token provided. Please use the link you were sent.');
      return;
    }

    this.validateAndSignIn(token);
  }

  private async validateAndSignIn(token: string): Promise<void> {
    try {
      const validateFn = httpsCallable<{ token: string }, ValidateTokenResponse>(
        this.functions,
        'validateNegotiationToken',
      );

      const result = await validateFn({ token });
      const { customToken } = result.data;

      await this.authService.signInWithCustomToken(customToken);

      // Read the custom claims to get the allowed contract ID for redirect
      const user = this.auth.currentUser;
      if (!user) {
        throw new Error('Authentication failed. Please try again.');
      }

      const tokenResult = await getIdTokenResult(user);
      const contractId = tokenResult.claims['allowedContractId'] as string | undefined;

      if (!contractId) {
        throw new Error('No contract associated with this access link.');
      }

      await this.router.navigate(['/negotiate', contractId]);
    } catch (e: unknown) {
      this.loading.set(false);

      if (e instanceof Error && 'code' in e) {
        const code = (e as { code: string }).code;
        if (code === 'functions/not-found') {
          this.error.set('This link is invalid or has already been used.');
        } else if (code === 'functions/deadline-exceeded') {
          this.error.set('This link has expired. Please request a new one.');
        } else if (code === 'functions/permission-denied') {
          this.error.set('This link has been revoked and is no longer valid.');
        } else {
          this.error.set('Unable to validate your access link. Please try again later.');
        }
      } else if (e instanceof Error) {
        this.error.set(e.message);
      } else {
        this.error.set('An unexpected error occurred. Please try again later.');
      }
    }
  }
}
