import { Injectable, inject, NgZone } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  setDoc,
  onSnapshot,
  query,
  orderBy,
  Unsubscribe,
} from '@angular/fire/firestore';
import * as Y from 'yjs';

/**
 * Provides Yjs CRDT document synchronization backed by Firestore.
 *
 * Each update is stored as a base64-encoded Uint8Array in:
 *   crdt/{contractId}/updates/{updateId}
 *
 * On connect the service loads all existing updates, merges them into a fresh
 * Y.Doc, and then subscribes for real-time remote changes via onSnapshot.
 */
@Injectable({ providedIn: 'root' })
export class YjsFirestoreProvider {
  private readonly firestore = inject(Firestore);
  private readonly ngZone = inject(NgZone);

  /**
   * Opens (or creates) a collaborative Yjs document for the given contract.
   *
   * @returns An object containing the Y.Doc and a `destroy` callback that
   *          tears down listeners and cleans up the document.
   */
  connect(contractId: string): { doc: Y.Doc; destroy: () => void } {
    const ydoc = new Y.Doc();
    let unsubscribe: Unsubscribe | null = null;
    let isRemoteUpdate = false;
    let isDestroyed = false;

    const updatesRef = collection(this.firestore, 'crdt', contractId, 'updates');
    const updatesQuery = query(updatesRef, orderBy('timestamp', 'asc'));

    // Track which update IDs we originated so we can skip our own echoes.
    const sentUpdateIds = new Set<string>();

    // Listen for local Y.Doc changes and persist them to Firestore.
    const onUpdate = (update: Uint8Array, origin: unknown) => {
      if (isRemoteUpdate || isDestroyed) {
        return;
      }

      const updateId = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      sentUpdateIds.add(updateId);

      const updateDoc = doc(this.firestore, 'crdt', contractId, 'updates', updateId);

      // Encode to base64 so it survives Firestore serialisation.
      const base64 = uint8ArrayToBase64(update);

      // Fire-and-forget; errors are logged but do not block the editor.
      setDoc(updateDoc, {
        data: base64,
        timestamp: Date.now(),
      }).catch((err) => console.error('[YjsFirestore] Failed to persist update', err));
    };

    ydoc.on('update', onUpdate);

    // Subscribe to remote updates via Firestore snapshot listener.
    // Running outside Angular zone so snapshot callbacks don't trigger
    // unnecessary change detection cycles.
    this.ngZone.runOutsideAngular(() => {
      unsubscribe = onSnapshot(
        updatesQuery,
        (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const id = change.doc.id;

              // Skip updates we sent ourselves.
              if (sentUpdateIds.has(id)) {
                sentUpdateIds.delete(id);
                return;
              }

              const data = change.doc.data() as { data: string };
              const update = base64ToUint8Array(data.data);

              isRemoteUpdate = true;
              try {
                Y.applyUpdate(ydoc, update);
              } finally {
                isRemoteUpdate = false;
              }
            }
          });
        },
        (err) => console.error('[YjsFirestore] Snapshot listener error', err),
      );
    });

    const destroy = () => {
      isDestroyed = true;
      ydoc.off('update', onUpdate);
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
      ydoc.destroy();
    };

    return { doc: ydoc, destroy };
  }
}

// ---------------------------------------------------------------------------
// Base64 helpers
// ---------------------------------------------------------------------------

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
