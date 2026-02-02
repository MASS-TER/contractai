import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnalyticsStore } from './stores/analytics.store';

@Component({
  selector: 'app-risk-heatmap-full',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Risk Heatmap</h1>
          <p class="text-sm text-gray-500 mt-1">Risk distribution by counterparty and contract type</p>
        </div>
        <a routerLink="/analytics" class="text-sm text-gray-500 hover:text-gray-700">Back to Analytics</a>
      </div>

      <!-- Legend -->
      <div class="flex items-center gap-4 text-xs">
        <span class="flex items-center gap-1"><span class="h-3 w-3 rounded bg-green-400"></span> Low (0-3)</span>
        <span class="flex items-center gap-1"><span class="h-3 w-3 rounded bg-amber-400"></span> Medium (4-6)</span>
        <span class="flex items-center gap-1"><span class="h-3 w-3 rounded bg-red-400"></span> High (7-10)</span>
      </div>

      @if (store.loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      } @else {
        <!-- Heatmap grid -->
        <div class="overflow-x-auto">
          <div class="inline-grid gap-1" [style.grid-template-columns]="'160px repeat(' + contractTypes().length + ', 120px)'">
            <!-- Header row -->
            <div class="text-xs font-medium text-gray-500 p-2"></div>
            @for (type of contractTypes(); track type) {
              <div class="text-xs font-medium text-gray-700 text-center p-2 bg-gray-50 rounded">{{ type }}</div>
            }

            <!-- Data rows -->
            @for (cp of counterparties(); track cp) {
              <div class="text-xs font-medium text-gray-700 p-2 flex items-center truncate">{{ cp }}</div>
              @for (type of contractTypes(); track type) {
                @if (getCellData(cp, type); as cell) {
                  <button
                    (click)="selectCell(cell)"
                    [class]="'rounded-md p-2 text-center text-xs font-bold cursor-pointer transition-transform hover:scale-105 ' + getCellColor(cell.avgRisk)"
                    [title]="cell.contracts.length + ' contracts, avg risk: ' + cell.avgRisk.toFixed(1)"
                  >
                    {{ cell.avgRisk.toFixed(1) }}
                  </button>
                } @else {
                  <div class="rounded-md bg-gray-50 p-2 text-center text-xs text-gray-300">-</div>
                }
              }
            }
          </div>
        </div>

        <!-- Drill-down panel -->
        @if (selectedCell()) {
          <div class="rounded-lg border border-gray-200 bg-white p-6">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-sm font-semibold text-gray-900">
                {{ selectedCell()!.counterparty }} — {{ selectedCell()!.contractType }}
              </h3>
              <button (click)="selectedCell.set(null)" class="text-xs text-gray-500 hover:text-gray-700">Close</button>
            </div>
            <div class="space-y-2">
              @for (c of selectedCell()!.contracts; track c.id) {
                <div class="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2">
                  <span class="text-sm text-gray-900">{{ c.title }}</span>
                  <span [class]="'rounded-full px-2 py-0.5 text-xs font-medium ' + (c.riskScore >= 7 ? 'bg-red-100 text-red-700' : c.riskScore >= 4 ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700')">
                    Risk: {{ c.riskScore }}
                  </span>
                </div>
              }
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class RiskHeatmapFullComponent implements OnInit {
  readonly store = inject(AnalyticsStore);
  selectedCell = signal<{ counterparty: string; contractType: string; avgRisk: number; contracts: { id: string; title: string; riskScore: number }[] } | null>(null);

  ngOnInit() {
    if (this.store.riskHeatmap().length === 0) {
      this.store.loadAnalytics();
    }
  }

  counterparties = () => [...new Set(this.store.riskHeatmap().map((c) => c.counterparty))];
  contractTypes = () => [...new Set(this.store.riskHeatmap().map((c) => c.contractType))];

  getCellData(counterparty: string, contractType: string) {
    return this.store.riskHeatmap().find((c) => c.counterparty === counterparty && c.contractType === contractType) ?? null;
  }

  getCellColor(risk: number): string {
    if (risk >= 7) return 'bg-red-200 text-red-900';
    if (risk >= 4) return 'bg-amber-200 text-amber-900';
    return 'bg-green-200 text-green-900';
  }

  selectCell(cell: any) {
    this.selectedCell.set(cell);
  }
}
