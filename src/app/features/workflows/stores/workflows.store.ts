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
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  where,
} from '@angular/fire/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { Workflow, IntakeForm, IntakeSubmission } from '../../../shared/models/workflow.model';

export interface WorkflowEntity extends Workflow {
  id: string;
}

export interface IntakeFormEntity extends IntakeForm {
  id: string;
}

export interface IntakeSubmissionEntity extends IntakeSubmission {
  id: string;
}

interface WorkflowsState {
  workflows: WorkflowEntity[];
  intakeForms: IntakeFormEntity[];
  submissions: IntakeSubmissionEntity[];
  currentWorkflow: WorkflowEntity | null;
  loading: boolean;
  error: string;
}

const initialState: WorkflowsState = {
  workflows: [],
  intakeForms: [],
  submissions: [],
  currentWorkflow: null,
  loading: false,
  error: '',
};

export const WorkflowsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    activeWorkflows: computed(() => store.workflows().filter((w) => w.isActive)),
    pendingSubmissions: computed(() => store.submissions().filter((s) => s.status === 'pending')),
  })),
  withMethods((store) => {
    const firestore = inject(Firestore);
    const authService = inject(AuthService);

    return {
      async loadWorkflows() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true, error: '' });
        try {
          const snap = await getDocs(
            query(collection(firestore, 'organizations', orgId, 'workflows'), orderBy('createdAt', 'desc')),
          );
          const workflows = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as WorkflowEntity);
          patchState(store, { workflows, loading: false });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async loadWorkflow(workflowId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true });
        try {
          const snap = await getDoc(doc(firestore, 'organizations', orgId, 'workflows', workflowId));
          if (snap.exists()) {
            patchState(store, { currentWorkflow: { id: snap.id, ...snap.data() } as WorkflowEntity, loading: false });
          } else {
            patchState(store, { loading: false, error: 'Workflow not found' });
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async saveWorkflow(data: Partial<Workflow>, workflowId?: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return null;
        try {
          if (workflowId) {
            await updateDoc(doc(firestore, 'organizations', orgId, 'workflows', workflowId), data as Record<string, any>);
            return workflowId;
          } else {
            const ref = await addDoc(collection(firestore, 'organizations', orgId, 'workflows'), { ...data, createdAt: new Date() });
            return ref.id;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
          return null;
        }
      },

      async deleteWorkflow(workflowId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        try {
          await deleteDoc(doc(firestore, 'organizations', orgId, 'workflows', workflowId));
          patchState(store, { workflows: store.workflows().filter((w) => w.id !== workflowId) });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async loadIntakeForms() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        try {
          const snap = await getDocs(
            query(collection(firestore, 'organizations', orgId, 'intakeForms'), orderBy('createdAt', 'desc')),
          );
          const intakeForms = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as IntakeFormEntity);
          patchState(store, { intakeForms });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async saveIntakeForm(data: Partial<IntakeForm>, formId?: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return null;
        try {
          if (formId) {
            await updateDoc(doc(firestore, 'organizations', orgId, 'intakeForms', formId), data as Record<string, any>);
            return formId;
          } else {
            const ref = await addDoc(collection(firestore, 'organizations', orgId, 'intakeForms'), { ...data, createdAt: new Date() });
            return ref.id;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
          return null;
        }
      },

      async deleteIntakeForm(formId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        try {
          await deleteDoc(doc(firestore, 'organizations', orgId, 'intakeForms', formId));
          patchState(store, { intakeForms: store.intakeForms().filter((f) => f.id !== formId) });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async loadSubmissions() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        try {
          const snap = await getDocs(
            query(collection(firestore, 'organizations', orgId, 'intakeSubmissions'), orderBy('createdAt', 'desc')),
          );
          const submissions = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as IntakeSubmissionEntity);
          patchState(store, { submissions });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async approveSubmission(submissionId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        try {
          await updateDoc(doc(firestore, 'organizations', orgId, 'intakeSubmissions', submissionId), { status: 'in_progress' });
          patchState(store, {
            submissions: store.submissions().map((s) => s.id === submissionId ? { ...s, status: 'in_progress' as const } : s),
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async rejectSubmission(submissionId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        try {
          await updateDoc(doc(firestore, 'organizations', orgId, 'intakeSubmissions', submissionId), { status: 'rejected' });
          patchState(store, {
            submissions: store.submissions().map((s) => s.id === submissionId ? { ...s, status: 'rejected' as const } : s),
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      clearError() {
        patchState(store, { error: '' });
      },
    };
  }),
);
