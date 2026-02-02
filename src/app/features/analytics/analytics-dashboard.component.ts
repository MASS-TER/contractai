import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnalyticsStore } from './stores/analytics.store';

@Component({
  selector: 'app-analytics-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Analytics</h1>
          <p class="text-sm text-gray-500 mt-1">Contract performance metrics and insights</p>
        </div>
        <div class="flex gap-3">
          <a routerLink="risk" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Risk Heatmap</a>
          <a routerLink="reports" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Report Builder</a>
        </div>
      </div>

      <!-- Period selector -->
      <div class="flex gap-2">
        @for (p of periods; track p.value) {
          <button
            (click)="store.setPeriod(p.value)"
            [class]="'rounded-full px-3 py-1 text-xs font-medium ' + (store.period() === p.value ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')"
          >{{ p.label }}</button>
        }
      </div>

      @if (store.loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      } @else {
        <!-- Summary cards -->
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div class="rounded-lg border border-gray-200 bg-white p-4">
            <p class="text-xs font-medium text-gray-500 uppercase">Total Contracts</p>
            <p class="mt-1 text-2xl font-bold text-gray-900">{{ store.totalContracts() }}</p>
          </div>
          <div class="rounded-lg border border-gray-200 bg-white p-4">
            <p class="text-xs font-medium text-gray-500 uppercase">Active</p>
            <p class="mt-1 text-2xl font-bold text-green-600">{{ store.activeContracts() }}</p>
          </div>
          <div class="rounded-lg border border-gray-200 bg-white p-4">
            <p class="text-xs font-medium text-gray-500 uppercase">Draft</p>
            <p class="mt-1 text-2xl font-bold text-amber-600">{{ store.draftContracts() }}</p>
          </div>
          <div class="rounded-lg border border-gray-200 bg-white p-4">
            <p class="text-xs font-medium text-gray-500 uppercase">Statuses</p>
            <p class="mt-1 text-2xl font-bold text-indigo-600">{{ statusKeys().length }}</p>
          </div>
        </div>

        <!-- Status breakdown -->
        <div class="rounded-lg border border-gray-200 bg-white p-6">
          <h3 class="text-sm font-semibold text-gray-900 mb-4">Contract Status Breakdown</h3>
          <div class="space-y-2">
            @for (key of statusKeys(); track key) {
              <div class="flex items-center gap-3">
                <span class="w-24 text-xs font-medium text-gray-600">{{ key }}</span>
                <div class="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    class="h-full bg-indigo-500 rounded-full transition-all"
                    [style.width.%]="getPercent(key)"
                  ></div>
                </div>
                <span class="w-10 text-right text-xs font-medium text-gray-700">{{ store.statusCounts()[key] }}</span>
              </div>
            }
          </div>
        </div>

        <!-- Deal Velocity -->
        <div class="rounded-lg border border-gray-200 bg-white p-6">
          <h3 class="text-sm font-semibold text-gray-900 mb-4">Deal Velocity (avg days per stage)</h3>
          @if (store.dealVelocity().length > 0) {
            <div class="flex items-end gap-4 h-48">
              @for (v of store.dealVelocity(); track v.status) {
                <div class="flex-1 flex flex-col items-center gap-1">
                  <span class="text-xs font-bold text-gray-900">{{ v.avgDays }}d</span>
                  <div
                    class="w-full bg-indigo-400 rounded-t-md transition-all"
                    [style.height.%]="getVelocityHeight(v.avgDays)"
                  ></div>
                  <span class="text-[10px] text-gray-500 text-center truncate w-full">{{ v.status }}</span>
                </div>
              }
            </div>
          } @else {
            <p class="text-sm text-gray-400 text-center py-8">No velocity data available yet.</p>
          }
        </div>

        <!-- Risk Heatmap (compact) -->
        @if (store.riskHeatmap().length > 0) {
          <div class="rounded-lg border border-gray-200 bg-white p-6">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-sm font-semibold text-gray-900">Risk Heatmap</h3>
              <a routerLink="risk" class="text-xs text-indigo-600 hover:text-indigo-800">View Full Heatmap</a>
            </div>
            <div class="flex flex-wrap gap-2">
              @for (cell of store.riskHeatmap().slice(0, 20); track cell.counterparty + cell.contractType) {
                <div
                  [class]="'rounded-md px-3 py-2 text-xs font-medium border ' + getRiskColor(cell.avgRisk)"
                  [title]="cell.counterparty + ' / ' + cell.contractType + ' — Risk: ' + cell.avgRisk.toFixed(1)"
                >
                  {{ cell.counterparty }} · {{ cell.contractType }}
                </div>
              }
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class AnalyticsDashboardComponent implements OnInit {
  readonly store = inject(AnalyticsStore);

  periods: { label: string; value: '30d' | '90d' | '12m' }[] = [
    { label: 'Last 30 days', value: '30d' },
    { label: 'Last 90 days', value: '90d' },
    { label: 'Last 12 months', value: '12m' },
  ];

  ngOnInit() {
    this.store.loadAnalytics();
  }

  statusKeys = () => Object.keys(this.store.statusCounts());

  getPercent(key: string): number {
    const total = this.store.totalContracts();
    if (!total) return 0;
    return ((this.store.statusCounts()[key] ?? 0) / total) * 100;
  }

  getVelocityHeight(days: number): number {
    const max = Math.max(...this.store.dealVelocity().map((v) => v.avgDays), 1);
    return (days / max) * 100;
  }

  getRiskColor(risk: number): string {
    if (risk >= 7) return 'bg-red-50 border-red-200 text-red-700';
    if (risk >= 4) return 'bg-amber-50 border-amber-200 text-amber-700';
    return 'bg-green-50 border-green-200 text-green-700';
  }
}
