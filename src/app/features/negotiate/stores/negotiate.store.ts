import { computed, inject } from '@angular/core';
import {
  signalStore,
  withState,
  withComputed,
  withMethods,
  patchState,
} from '@ngrx/signals';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { Contract, Annotation, AnnotationStatus } from '../../../shared/models/contract.model';
import type { PresenceUser } from '../../../core/realtime/presence.service';

export interface ContractEntity extends Contract {
  id: string;
}

interface NegotiateState {
  contract: ContractEntity | null;
  annotations: Annotation[];
  participants: PresenceUser[];
  loading: boolean;
}

const initialState: NegotiateState = {
  contract: null,
  annotations: [],
  participants: [],
  loading: false,
};

export const NegotiateStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    contractTitle: computed(() => store.contract()?.title ?? ''),
    contractStatus: computed(() => store.contract()?.status ?? 'draft'),
    lockStatus: computed(() => store.contract()?.lockStatus ?? 'unlocked'),
    isLocked: computed(() => store.contract()?.lockStatus !== 'unlocked'),
    openAnnotations: computed(() =>
      store.annotations().filter((a) => a.status === 'open'),
    ),
    resolvedAnnotations: computed(() =>
      store.annotations().filter((a) => a.status === 'resolved'),
    ),
  })),
  withMethods((store) => {
    const firestore = inject(Firestore);

    return {
      async loadContract(orgId: string, projectId: string, contractId: string) {
        patchState(store, { loading: true });

        try {
          const snap = await getDoc(
            doc(
              firestore,
              'organizations',
              orgId,
              'projects',
              projectId,
              'contracts',
              contractId,
            ),
          );

          if (snap.exists()) {
            patchState(store, {
              contract: { id: snap.id, ...snap.data() } as ContractEntity,
              loading: false,
            });
          } else {
            patchState(store, { contract: null, loading: false });
          }
        } catch (err) {
          console.error('[NegotiateStore] Failed to load contract', err);
          patchState(store, { loading: false });
        }
      },

      addAnnotation(annotation: Annotation) {
        patchState(store, {
          annotations: [...store.annotations(), annotation],
        });
      },

      resolveAnnotation(index: number) {
        const updated = store.annotations().map((a, i) =>
          i === index ? { ...a, status: 'resolved' as AnnotationStatus } : a,
        );
        patchState(store, { annotations: updated });
      },

      setParticipants(users: PresenceUser[]) {
        patchState(store, { participants: users });
      },
    };
  }),
);
