import { Injectable, inject, signal, NgZone, type Signal } from '@angular/core';
import {
  Database,
  ref,
  set,
  onValue,
  onDisconnect,
  remove,
  serverTimestamp,
  type Unsubscribe,
} from '@angular/fire/database';
import { AuthService } from '../auth/auth.service';

export interface PresenceUser {
  uid: string;
  displayName: string;
  email: string;
  color: string;
}

const COLORS: readonly string[] = [
  '#EF4444',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#F97316',
] as const;

/**
 * Manages user presence for a contract editing session using Firebase
 * Realtime Database.
 *
 * Presence entries are stored at `/presence/{contractId}/{uid}` and are
 * automatically removed when the client disconnects thanks to
 * `onDisconnect().remove()`.
 */
@Injectable({ providedIn: 'root' })
export class PresenceService {
  private readonly db = inject(Database);
  private readonly authService = inject(AuthService);
  private readonly ngZone = inject(NgZone);

  /** Active listener unsubscribe callbacks keyed by contractId. */
  private readonly listeners = new Map<string, Unsubscribe>();

  /** Presence signal caches keyed by contractId. */
  private readonly presenceSignals = new Map<string, ReturnType<typeof signal<PresenceUser[]>>>();

  /**
   * Announce the current user's presence for the given contract.
   *
   * A color is deterministically assigned based on a hash of the user's UID
   * so that each user always gets the same avatar color.
   */
  join(contractId: string): void {
    const user = this.authService.currentUser();
    if (!user) {
      return;
    }

    const presenceRef = ref(this.db, `presence/${contractId}/${user.uid}`);
    const color = COLORS[hashCode(user.uid) % COLORS.length];

    set(presenceRef, {
      displayName: user.displayName ?? 'Anonymous',
      email: user.email ?? '',
      color,
      lastSeen: serverTimestamp(),
    }).catch((err) => console.error('[Presence] Failed to write presence', err));

    // Ensure the entry is cleaned up when the client disconnects.
    onDisconnect(presenceRef)
      .remove()
      .catch((err) => console.error('[Presence] Failed to set onDisconnect', err));
  }

  /**
   * Returns a signal containing the list of users currently present for a
   * contract. The signal updates in real-time as users join / leave.
   */
  getPresence(contractId: string): Signal<PresenceUser[]> {
    // Return existing signal if we already have a listener for this contract.
    const existing = this.presenceSignals.get(contractId);
    if (existing) {
      return existing.asReadonly();
    }

    const sig = signal<PresenceUser[]>([]);
    this.presenceSignals.set(contractId, sig);

    const presenceRef = ref(this.db, `presence/${contractId}`);

    // Run the listener outside Angular zone to avoid excessive CD cycles.
    this.ngZone.runOutsideAngular(() => {
      const unsubscribe = onValue(
        presenceRef,
        (snapshot) => {
          const users: PresenceUser[] = [];
          snapshot.forEach((child) => {
            const val = child.val() as {
              displayName: string;
              email: string;
              color: string;
            };
            users.push({
              uid: child.key!,
              displayName: val.displayName,
              email: val.email,
              color: val.color,
            });
          });
          sig.set(users);
        },
        (err) => console.error('[Presence] Listener error', err),
      );

      this.listeners.set(contractId, unsubscribe);
    });

    return sig.asReadonly();
  }

  /**
   * Explicitly removes the current user's presence and tears down the
   * real-time listener for the given contract.
   */
  leave(contractId: string): void {
    const user = this.authService.currentUser();
    if (user) {
      const presenceRef = ref(this.db, `presence/${contractId}/${user.uid}`);
      remove(presenceRef).catch((err) =>
        console.error('[Presence] Failed to remove presence', err),
      );
    }

    const unsub = this.listeners.get(contractId);
    if (unsub) {
      unsub();
      this.listeners.delete(contractId);
    }

    this.presenceSignals.delete(contractId);
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Simple deterministic hash so each UID always maps to the same color. */
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}
