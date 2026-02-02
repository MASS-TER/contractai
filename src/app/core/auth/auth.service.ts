import { Injectable, inject, signal, computed } from '@angular/core';
import {
  Auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  user,
  User,
  updateProfile,
  getIdTokenResult,
} from '@angular/fire/auth';
import { Router } from '@angular/router';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  role: string;
  orgId: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly currentUser = signal<AppUser | null>(null);
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isGuest = computed(() => this.currentUser()?.role === 'guest');

  constructor() {
    user(this.auth).subscribe(async (u) => {
      if (u) {
        const tokenResult = await getIdTokenResult(u);
        this.currentUser.set({
          uid: u.uid,
          email: u.email,
          displayName: u.displayName,
          photoURL: u.photoURL,
          role: (tokenResult.claims['role'] as string) ?? 'viewer',
          orgId: (tokenResult.claims['orgId'] as string) ?? '',
        });
      } else {
        this.currentUser.set(null);
      }
    });
  }

  async signUp(email: string, password: string, displayName: string) {
    const cred = await createUserWithEmailAndPassword(this.auth, email, password);
    await updateProfile(cred.user, { displayName });
    this.router.navigate(['/dashboard']);
  }

  async signIn(email: string, password: string) {
    await signInWithEmailAndPassword(this.auth, email, password);
    this.router.navigate(['/dashboard']);
  }

  async signInWithGoogle() {
    await signInWithPopup(this.auth, new GoogleAuthProvider());
    this.router.navigate(['/dashboard']);
  }

  async signInWithCustomToken(token: string) {
    const { signInWithCustomToken } = await import('@angular/fire/auth');
    await signInWithCustomToken(this.auth, token);
  }

  async logout() {
    await signOut(this.auth);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  async getIdToken(): Promise<string | null> {
    const u = this.auth.currentUser;
    return u ? u.getIdToken() : null;
  }
}
