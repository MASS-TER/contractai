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
} from '@angular/fire/firestore';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { AuthService } from '../../../core/auth/auth.service';
import { Review, ReviewStatus } from '../../../shared/models/review.model';
import { Playbook } from '../../../shared/models/playbook.model';

export interface ReviewEntity extends Review {
  id: string;
  contractId: string;
  projectId: string;
}

export interface PlaybookEntity extends Playbook {
  id: string;
}

interface ReviewState {
  reviews: ReviewEntity[];
  playbooks: PlaybookEntity[];
  currentReview: ReviewEntity | null;
  loading: boolean;
  processing: boolean;
  error: string;
}

const initialState: ReviewState = {
  reviews: [],
  playbooks: [],
  currentReview: null,
  loading: false,
  processing: false,
  error: '',
};

export const ReviewStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    completedReviews: computed(() =>
      store.reviews().filter((r) => r.status === 'completed'),
    ),
    hasError: computed(() => store.error().length > 0),
  })),
  withMethods((store) => {
    const firestore = inject(Firestore);
    const functions = inject(Functions);
    const authService = inject(AuthService);

    return {
      async loadPlaybooks() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        const snap = await getDocs(
          query(
            collection(firestore, 'organizations', orgId, 'playbooks'),
            orderBy('createdAt', 'desc'),
          ),
        );
        const playbooks = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() }) as PlaybookEntity,
        );
        patchState(store, { playbooks });
      },

      async loadReviews(projectId: string, contractId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true, error: '' });
        const snap = await getDocs(
          query(
            collection(
              firestore,
              'organizations', orgId,
              'projects', projectId,
              'contracts', contractId,
              'reviews',
            ),
            orderBy('createdAt', 'desc'),
          ),
        );
        const reviews = snap.docs.map(
          (d) =>
            ({ id: d.id, contractId, projectId, ...d.data() }) as ReviewEntity,
        );
        patchState(store, { reviews, loading: false });
      },

      async loadReview(projectId: string, contractId: string, reviewId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true, error: '' });
        const snap = await getDoc(
          doc(
            firestore,
            'organizations', orgId,
            'projects', projectId,
            'contracts', contractId,
            'reviews', reviewId,
          ),
        );
        if (snap.exists()) {
          const review = {
            id: snap.id,
            contractId,
            projectId,
            ...snap.data(),
          } as ReviewEntity;
          patchState(store, { currentReview: review, loading: false });
        } else {
          patchState(store, { loading: false, error: 'Review not found' });
        }
      },

      async startReview(
        contractId: string,
        projectId: string,
        versionId: string,
        playbookId?: string,
      ) {
        patchState(store, { processing: true, error: '' });
        try {
          const callable = httpsCallable<
            { contractId: string; projectId: string; versionId: string; playbookId?: string },
            { reviewId: string }
          >(functions, 'reviewContract');
          const result = await callable({
            contractId,
            projectId,
            versionId,
            ...(playbookId ? { playbookId } : {}),
          });
          patchState(store, { processing: false });
          return result.data.reviewId;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Review failed';
          patchState(store, { processing: false, error: msg });
          return null;
        }
      },

      clearError() {
        patchState(store, { error: '' });
      },
    };
  }),
);
