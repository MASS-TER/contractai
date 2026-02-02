import { computed, inject } from '@angular/core';
import {
  signalStore,
  withState,
  withComputed,
  withMethods,
  patchState,
} from '@ngrx/signals';
import {
  Firestore,
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  orderBy,
  where,
} from '@angular/fire/firestore';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { AuthService } from '../../../core/auth/auth.service';
import { Signature, SignatureStatus } from '../../../shared/models/signature.model';

export interface SignatureEntity extends Signature {
  id: string;
}

interface SignaturesState {
  signatures: SignatureEntity[];
  currentSignature: SignatureEntity | null;
  loading: boolean;
  sending: boolean;
  error: string;
}

const initialState: SignaturesState = {
  signatures: [],
  currentSignature: null,
  loading: false,
  sending: false,
  error: '',
};

export const SignaturesStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    pendingSignatures: computed(() =>
      store.signatures().filter((s) => s.status === 'sent' || s.status === 'viewed'),
    ),
    completedSignatures: computed(() =>
      store.signatures().filter((s) => s.status === 'signed'),
    ),
  })),
  withMethods((store) => {
    const firestore = inject(Firestore);
    const functions = inject(Functions);
    const authService = inject(AuthService);

    return {
      async loadSignatures(projectId: string, contractId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true, error: '' });
        try {
          const snap = await getDocs(
            query(
              collection(
                firestore,
                'organizations', orgId,
                'projects', projectId,
                'contracts', contractId,
                'signatures',
              ),
              orderBy('createdAt', 'desc'),
            ),
          );
          const signatures = snap.docs.map(
            (d) => ({ id: d.id, ...d.data() }) as SignatureEntity,
          );
          patchState(store, { signatures, loading: false });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load signatures';
          patchState(store, { loading: false, error: msg });
        }
      },

      async loadAllSignatures() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true, error: '' });
        try {
          const projectsSnap = await getDocs(collection(firestore, 'organizations', orgId, 'projects'));
          const allSigs: SignatureEntity[] = [];
          for (const projDoc of projectsSnap.docs) {
            const contractsSnap = await getDocs(collection(firestore, 'organizations', orgId, 'projects', projDoc.id, 'contracts'));
            for (const contractDoc of contractsSnap.docs) {
              const sigsSnap = await getDocs(
                query(
                  collection(firestore, 'organizations', orgId, 'projects', projDoc.id, 'contracts', contractDoc.id, 'signatures'),
                  orderBy('createdAt', 'desc'),
                ),
              );
              for (const sigDoc of sigsSnap.docs) {
                allSigs.push({ id: sigDoc.id, ...sigDoc.data() } as SignatureEntity);
              }
            }
          }
          patchState(store, { signatures: allSigs, loading: false });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load signatures';
          patchState(store, { loading: false, error: msg });
        }
      },

      async sendForSignature(params: {
        contractId: string;
        projectId: string;
        provider: 'docusign' | 'adobesign';
        signers: { email: string; name: string }[];
      }) {
        patchState(store, { sending: true, error: '' });
        try {
          const callable = httpsCallable<typeof params, { signatureId: string }>(
            functions,
            'sendForSignature',
          );
          const result = await callable(params);
          patchState(store, { sending: false });
          return result.data.signatureId;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to send for signature';
          patchState(store, { sending: false, error: msg });
          return null;
        }
      },

      clearError() {
        patchState(store, { error: '' });
      },
    };
  }),
);
