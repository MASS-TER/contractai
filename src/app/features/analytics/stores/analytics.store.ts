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
  query,
  orderBy,
} from '@angular/fire/firestore';
import { AuthService } from '../../../core/auth/auth.service';

interface StatusDuration {
  status: string;
  avgDays: number;
  count: number;
}

interface RiskCell {
  counterparty: string;
  contractType: string;
  avgRisk: number;
  contracts: { id: string; title: string; riskScore: number }[];
}

interface AnalyticsState {
  statusCounts: Record<string, number>;
  dealVelocity: StatusDuration[];
  riskHeatmap: RiskCell[];
  totalContracts: number;
  loading: boolean;
  period: '30d' | '90d' | '12m';
}

const initialState: AnalyticsState = {
  statusCounts: {},
  dealVelocity: [],
  riskHeatmap: [],
  totalContracts: 0,
  loading: false,
  period: '30d',
};

export const AnalyticsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    activeContracts: computed(() => store.statusCounts()['active'] ?? 0),
    draftContracts: computed(() => store.statusCounts()['draft'] ?? 0),
  })),
  withMethods((store) => {
    const firestore = inject(Firestore);
    const authService = inject(AuthService);

    const methods = {
      setPeriod(period: '30d' | '90d' | '12m') {
        patchState(store, { period });
        methods.loadAnalytics();
      },

      async loadAnalytics() {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return;
        patchState(store, { loading: true });

        try {
          const projectsSnap = await getDocs(collection(firestore, 'organizations', orgId, 'projects'));
          const statusCounts: Record<string, number> = {};
          const velocityMap: Record<string, { totalDays: number; count: number }> = {};
          const riskMap = new Map<string, RiskCell>();
          let totalContracts = 0;

          const periodDays = store.period() === '30d' ? 30 : store.period() === '90d' ? 90 : 365;
          const cutoff = new Date();
          cutoff.setDate(cutoff.getDate() - periodDays);

          for (const projDoc of projectsSnap.docs) {
            const contractsSnap = await getDocs(
              query(collection(firestore, 'organizations', orgId, 'projects', projDoc.id, 'contracts'), orderBy('createdAt', 'desc')),
            );

            for (const cDoc of contractsSnap.docs) {
              const data = cDoc.data();
              const createdAt = typeof data['createdAt']?.toDate === 'function' ? data['createdAt'].toDate() : null;
              if (createdAt && createdAt < cutoff) continue;

              totalContracts++;
              const status = data['status'] ?? 'draft';
              statusCounts[status] = (statusCounts[status] ?? 0) + 1;

              // Deal velocity from statusHistory
              const history = (data['statusHistory'] ?? []) as { status: string; at: any }[];
              for (let i = 0; i < history.length - 1; i++) {
                const from = history[i];
                const to = history[i + 1];
                const fromDate = typeof from.at?.toDate === 'function' ? from.at.toDate() : new Date();
                const toDate = typeof to.at?.toDate === 'function' ? to.at.toDate() : new Date();
                const days = (toDate.getTime() - fromDate.getTime()) / 86400000;
                if (days < 0 || days > 3650) continue; // Skip invalid durations
                const key = from.status;
                if (!velocityMap[key]) velocityMap[key] = { totalDays: 0, count: 0 };
                velocityMap[key].totalDays += days;
                velocityMap[key].count++;
              }

              // Risk heatmap
              const counterparty = data['counterpartyName'] ?? projDoc.data()['counterpartyName'] ?? 'Unknown';
              const contractType = data['type'] ?? 'Other';
              const riskScore = data['riskScore'] ?? 0;
              const cellKey = `${counterparty}|${contractType}`;
              if (!riskMap.has(cellKey)) {
                riskMap.set(cellKey, { counterparty, contractType, avgRisk: 0, contracts: [] });
              }
              const cell = riskMap.get(cellKey)!;
              cell.contracts.push({ id: cDoc.id, title: data['title'] ?? '', riskScore });
              cell.avgRisk = cell.contracts.reduce((s, c) => s + c.riskScore, 0) / cell.contracts.length;
            }
          }

          const dealVelocity = Object.entries(velocityMap).map(([status, v]) => ({
            status,
            avgDays: Math.round((v.totalDays / v.count) * 10) / 10,
            count: v.count,
          }));

          patchState(store, {
            statusCounts,
            dealVelocity,
            riskHeatmap: Array.from(riskMap.values()),
            totalContracts,
            loading: false,
          });
        } catch (err) {
          console.error('Failed to load analytics:', err);
          patchState(store, { loading: false });
        }
      },

      async loadReportData(source: string, filters: { field: string; operator: string; value: string }[]) {
        const orgId = authService.currentUser()?.orgId;
        if (!orgId) return [];
        const results: Record<string, any>[] = [];
        const projectsSnap = await getDocs(collection(firestore, 'organizations', orgId, 'projects'));

        for (const projDoc of projectsSnap.docs) {
          let col: string;
          switch (source) {
            case 'contracts': col = 'contracts'; break;
            case 'tasks': col = 'contracts'; break;
            case 'reviews': col = 'contracts'; break;
            case 'signatures': col = 'contracts'; break;
            default: col = 'contracts';
          }

          const snap = await getDocs(collection(firestore, 'organizations', orgId, 'projects', projDoc.id, col));
          for (const d of snap.docs) {
            const data = { id: d.id, projectId: projDoc.id, ...d.data() };
            let match = true;
            for (const f of filters) {
              const val = (data as any)[f.field];
              if (f.operator === 'eq' && val !== f.value) match = false;
              if (f.operator === 'contains' && !String(val).includes(f.value)) match = false;
            }
            if (match) results.push(data);
          }
        }
        return results;
      },
    };
    return methods;
  }),
);
