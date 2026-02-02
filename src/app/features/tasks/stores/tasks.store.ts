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
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
} from '@angular/fire/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { Task, TaskStatus, TaskSource } from '../../../shared/models/task.model';

export interface TaskEntity extends Task {
  id: string;
}

interface TasksState {
  tasks: TaskEntity[];
  loading: boolean;
  statusFilter: TaskStatus | '';
  sourceFilter: TaskSource | '';
}

const initialState: TasksState = {
  tasks: [],
  loading: false,
  statusFilter: '',
  sourceFilter: '',
};

export const TasksStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    filteredTasks: computed(() => {
      let items = store.tasks();
      const status = store.statusFilter();
      const source = store.sourceFilter();
      if (status) items = items.filter((t) => t.status === status);
      if (source) items = items.filter((t) => t.source === source);
      return items;
    }),
    draftAiTasks: computed(() =>
      store.tasks().filter((t) => t.status === 'draft' && t.source === 'ai_extracted'),
    ),
    draftCount: computed(() =>
      store.tasks().filter((t) => t.status === 'draft' && t.source === 'ai_extracted').length,
    ),
  })),
  withMethods((store) => {
    const firestore = inject(Firestore);
    const authService = inject(AuthService);

    return {
      setStatusFilter(f: TaskStatus | '') {
        patchState(store, { statusFilter: f });
      },
      setSourceFilter(f: TaskSource | '') {
        patchState(store, { sourceFilter: f });
      },

      async load() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true });
        const snap = await getDocs(
          query(
            collection(firestore, 'organizations', orgId, 'tasks'),
            orderBy('createdAt', 'desc'),
          ),
        );
        const tasks = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() }) as TaskEntity,
        );
        patchState(store, { tasks, loading: false });
      },

      async approveTask(taskId: string) {
        const orgId = authService.currentUser()?.orgId;
        const userId = authService.currentUser()?.uid ?? '';
        if (!orgId) return;
        await updateDoc(
          doc(firestore, 'organizations', orgId, 'tasks', taskId),
          {
            status: 'pending' as TaskStatus,
            approvedBy: userId,
            approvedAt: new Date(),
          },
        );
        patchState(store, {
          tasks: store.tasks().map((t) =>
            t.id === taskId
              ? { ...t, status: 'pending' as TaskStatus, approvedBy: userId, approvedAt: new Date() }
              : t,
          ),
        });
      },

      async rejectTask(taskId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        await deleteDoc(
          doc(firestore, 'organizations', orgId, 'tasks', taskId),
        );
        patchState(store, {
          tasks: store.tasks().filter((t) => t.id !== taskId),
        });
      },

      async approveAll() {
        const drafts = store.tasks().filter(
          (t) => t.status === 'draft' && t.source === 'ai_extracted',
        );
        for (const task of drafts) {
          await this.approveTask(task.id);
        }
      },

      async rejectAll() {
        const drafts = store.tasks().filter(
          (t) => t.status === 'draft' && t.source === 'ai_extracted',
        );
        for (const task of drafts) {
          await this.rejectTask(task.id);
        }
      },
    };
  }),
);
