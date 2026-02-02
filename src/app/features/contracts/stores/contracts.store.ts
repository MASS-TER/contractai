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
  addDoc,
} from '@angular/fire/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { Contract, ContractStatus } from '../../../shared/models/contract.model';

interface ContractEntity extends Contract {
  id: string;
  projectId: string;
}

interface ContractsState {
  contracts: ContractEntity[];
  loading: boolean;
  searchFilter: string;
  statusFilter: ContractStatus | '';
}

const initialState: ContractsState = {
  contracts: [],
  loading: false,
  searchFilter: '',
  statusFilter: '',
};

export const ContractsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    filteredContracts: computed(() => {
      let items = store.contracts();
      const search = store.searchFilter().toLowerCase();
      const status = store.statusFilter();
      if (search) {
        items = items.filter(
          (c) =>
            c.title.toLowerCase().includes(search) ||
            c.type.toLowerCase().includes(search),
        );
      }
      if (status) {
        items = items.filter((c) => c.status === status);
      }
      return items;
    }),
  })),
  withMethods((store) => {
    const firestore = inject(Firestore);
    const authService = inject(AuthService);
    return {
      setSearchFilter(f: string) {
        patchState(store, { searchFilter: f });
      },
      setStatusFilter(f: ContractStatus | '') {
        patchState(store, { statusFilter: f });
      },
      async load() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true });
        const projectsSnap = await getDocs(
          collection(firestore, 'organizations', orgId, 'projects'),
        );
        const allContracts: ContractEntity[] = [];
        for (const projDoc of projectsSnap.docs) {
          const contractsSnap = await getDocs(
            collection(
              firestore,
              'organizations',
              orgId,
              'projects',
              projDoc.id,
              'contracts',
            ),
          );
          for (const cDoc of contractsSnap.docs) {
            allContracts.push({
              id: cDoc.id,
              projectId: projDoc.id,
              ...cDoc.data(),
            } as ContractEntity);
          }
        }
        patchState(store, { contracts: allContracts, loading: false });
      },
      async create(projectId: string, data: Partial<Contract>) {
        const orgId = authService.currentUser()?.orgId;
        const userId = authService.currentUser()?.uid ?? '';
        if (!orgId) return;
        const contractData = {
          title: data.title ?? '',
          status: 'draft' as ContractStatus,
          statusHistory: [
            { status: 'draft' as ContractStatus, changedBy: userId, at: new Date() },
          ],
          type: data.type ?? '',
          parties: data.parties ?? [],
          currentVersionId: '',
          lockStatus: 'unlocked' as const,
          lockedBy: null,
          templateId: null,
          workflowId: null,
          riskScore: 0,
          geminiCacheId: null,
          dates: {
            effectiveDate: data.dates?.effectiveDate ?? null,
            expirationDate: data.dates?.expirationDate ?? null,
            renewalDate: null,
            signedDate: null,
          },
          renewal: { autoRenew: false, noticePeriodDays: 30, reminderSent: false },
          signerStatus: {},
          assignedTo: userId,
          createdBy: userId,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        const ref = await addDoc(
          collection(
            firestore,
            'organizations',
            orgId,
            'projects',
            projectId,
            'contracts',
          ),
          contractData,
        );
        patchState(store, {
          contracts: [
            ...store.contracts(),
            { id: ref.id, projectId, ...contractData } as ContractEntity,
          ],
        });
        return ref.id;
      },
    };
  }),
);
