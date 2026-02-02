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
import { Template } from '../../../shared/models/template.model';
import { Clause } from '../../../shared/models/clause.model';

export interface TemplateEntity extends Template {
  id: string;
}

export interface ClauseEntity extends Clause {
  id: string;
}

interface TemplatesState {
  templates: TemplateEntity[];
  clauses: ClauseEntity[];
  currentTemplate: TemplateEntity | null;
  currentClause: ClauseEntity | null;
  loading: boolean;
  error: string;
}

const initialState: TemplatesState = {
  templates: [],
  clauses: [],
  currentTemplate: null,
  currentClause: null,
  loading: false,
  error: '',
};

export const TemplatesStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    activeTemplates: computed(() => store.templates().filter((t) => t.isActive)),
    categories: computed(() => [...new Set(store.templates().map((t) => t.category))]),
    clauseCategories: computed(() => [...new Set(store.clauses().map((c) => c.category))]),
  })),
  withMethods((store) => {
    const firestore = inject(Firestore);
    const authService = inject(AuthService);

    return {
      async loadTemplates() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true, error: '' });
        try {
          const snap = await getDocs(
            query(collection(firestore, 'organizations', orgId, 'templates'), orderBy('createdAt', 'desc')),
          );
          const templates = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TemplateEntity);
          patchState(store, { templates, loading: false });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async loadTemplate(templateId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true, error: '' });
        try {
          const snap = await getDoc(doc(firestore, 'organizations', orgId, 'templates', templateId));
          if (snap.exists()) {
            patchState(store, { currentTemplate: { id: snap.id, ...snap.data() } as TemplateEntity, loading: false });
          } else {
            patchState(store, { loading: false, error: 'Template not found' });
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async saveTemplate(data: Partial<Template>, templateId?: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return null;
        try {
          const col = collection(firestore, 'organizations', orgId, 'templates');
          if (templateId) {
            await updateDoc(doc(firestore, 'organizations', orgId, 'templates', templateId), { ...data, updatedAt: new Date() } as Record<string, any>);
            return templateId;
          } else {
            const ref = await addDoc(col, { ...data, createdBy: authService.currentUser()?.uid ?? '', createdAt: new Date() });
            return ref.id;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
          return null;
        }
      },

      async deleteTemplate(templateId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        try {
          await deleteDoc(doc(firestore, 'organizations', orgId, 'templates', templateId));
          patchState(store, { templates: store.templates().filter((t) => t.id !== templateId) });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async loadClauses() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true });
        try {
          const snap = await getDocs(
            query(collection(firestore, 'organizations', orgId, 'clauses'), orderBy('createdAt', 'desc')),
          );
          const clauses = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ClauseEntity);
          patchState(store, { clauses, loading: false });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
        }
      },

      async saveClause(data: Partial<Clause>, clauseId?: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return null;
        try {
          const col = collection(firestore, 'organizations', orgId, 'clauses');
          if (clauseId) {
            await updateDoc(doc(firestore, 'organizations', orgId, 'clauses', clauseId), { ...data } as Record<string, any>);
            return clauseId;
          } else {
            const ref = await addDoc(col, { ...data, usageCount: 0, createdBy: authService.currentUser()?.uid ?? '', createdAt: new Date() });
            return ref.id;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Operation failed';
          patchState(store, { loading: false, error: msg });
          return null;
        }
      },

      async deleteClause(clauseId: string) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        try {
          await deleteDoc(doc(firestore, 'organizations', orgId, 'clauses', clauseId));
          patchState(store, { clauses: store.clauses().filter((c) => c.id !== clauseId) });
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
