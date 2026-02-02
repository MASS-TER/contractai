import { computed, inject } from '@angular/core';
import { signalStore, withState, withComputed, withMethods, patchState } from '@ngrx/signals';
import { Firestore, collection, getDocs, addDoc } from '@angular/fire/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { Project } from '../../../shared/models/project.model';

interface ProjectEntity extends Project { id: string; }

interface ProjectsState {
  projects: ProjectEntity[];
  loading: boolean;
  filter: string;
}

const initialState: ProjectsState = {
  projects: [],
  loading: false,
  filter: '',
};

export const ProjectsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    filteredProjects: computed(() => {
      const filter = store.filter().toLowerCase();
      if (!filter) return store.projects();
      return store.projects().filter(p =>
        p.name.toLowerCase().includes(filter) ||
        p.counterpartyName.toLowerCase().includes(filter) ||
        p.type.toLowerCase().includes(filter)
      );
    }),
  })),
  withMethods((store) => {
    const firestore = inject(Firestore);
    const authService = inject(AuthService);
    return {
      setFilter(filter: string) { patchState(store, { filter }); },
      async load() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true });
        const snap = await getDocs(collection(firestore, 'organizations', orgId, 'projects'));
        const projects = snap.docs.map(d => ({ id: d.id, ...d.data() } as ProjectEntity));
        patchState(store, { projects, loading: false });
      },
      async create(data: Omit<Project, 'createdAt' | 'lastActivity'>) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        const ref = await addDoc(collection(firestore, 'organizations', orgId, 'projects'), {
          ...data,
          createdAt: new Date(),
          lastActivity: new Date(),
        });
        patchState(store, { projects: [...store.projects(), { id: ref.id, ...data, createdAt: new Date(), lastActivity: new Date() }] });
      },
    };
  }),
);
