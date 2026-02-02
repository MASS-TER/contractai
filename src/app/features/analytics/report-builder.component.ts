import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AnalyticsStore } from './stores/analytics.store';
import { DatePipe } from '@angular/common';

interface ReportFilter {
  field: string;
  operator: string;
  value: string;
}

@Component({
  selector: 'app-report-builder',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Report Builder</h1>
          <p class="text-sm text-gray-500 mt-1">Build custom reports from your contract data</p>
        </div>
        <a routerLink="/analytics" class="text-sm text-gray-500 hover:text-gray-700">Back to Analytics</a>
      </div>

      <div class="grid grid-cols-3 gap-6">
        <!-- Left: Config -->
        <div class="col-span-1 space-y-4">
          <div class="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
            <h3 class="text-sm font-semibold text-gray-900">Data Source</h3>
            <select [(ngModel)]="dataSource" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
              @for (src of dataSources; track src.value) {
                <option [value]="src.value">{{ src.label }}</option>
              }
            </select>
          </div>

          <div class="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-semibold text-gray-900">Filters</h3>
              <button (click)="addFilter()" class="text-xs text-indigo-600 hover:text-indigo-800">+ Add</button>
            </div>
            @for (f of filters(); track $index; let i = $index) {
              <div class="flex gap-2 items-center">
                <input [(ngModel)]="f.field" placeholder="Field" class="flex-1 rounded-md border border-gray-300 px-2 py-1 text-xs" />
                <select [(ngModel)]="f.operator" class="rounded-md border border-gray-300 px-2 py-1 text-xs">
                  <option value="eq">equals</option>
                  <option value="contains">contains</option>
                </select>
                <input [(ngModel)]="f.value" placeholder="Value" class="flex-1 rounded-md border border-gray-300 px-2 py-1 text-xs" />
                <button (click)="removeFilter(i)" class="text-xs text-red-600">x</button>
              </div>
            }
          </div>

          <div class="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
            <h3 class="text-sm font-semibold text-gray-900">Columns</h3>
            <div class="space-y-1">
              @for (col of availableColumns; track col) {
                <label class="flex items-center gap-2 text-xs text-gray-700">
                  <input type="checkbox" [checked]="selectedColumns().includes(col)" (change)="toggleColumn(col)" class="rounded border-gray-300" />
                  {{ col }}
                </label>
              }
            </div>
          </div>

          <button
            (click)="runReport()"
            [disabled]="running()"
            class="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >{{ running() ? 'Running...' : 'Run Report' }}</button>
        </div>

        <!-- Right: Results -->
        <div class="col-span-2">
          <div class="rounded-lg border border-gray-200 bg-white">
            <div class="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h3 class="text-sm font-semibold text-gray-900">Results ({{ results().length }} rows)</h3>
              @if (results().length > 0) {
                <div class="flex gap-2">
                  <button (click)="exportCsv()" class="rounded-md bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200">Export CSV</button>
                  <button (click)="exportJson()" class="rounded-md bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200">Export JSON</button>
                </div>
              }
            </div>
            <div class="overflow-x-auto max-h-96">
              @if (results().length > 0) {
                <table class="min-w-full divide-y divide-gray-200">
                  <thead class="bg-gray-50 sticky top-0">
                    <tr>
                      @for (col of selectedColumns(); track col) {
                        <th class="px-4 py-2 text-left text-xs font-medium uppercase text-gray-500">{{ col }}</th>
                      }
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-200">
                    @for (row of results().slice(0, 20); track $index) {
                      <tr class="hover:bg-gray-50">
                        @for (col of selectedColumns(); track col) {
                          <td class="px-4 py-2 text-xs text-gray-600 truncate max-w-[200px]">{{ getFieldValue(row, col) }}</td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              } @else {
                <div class="px-4 py-12 text-center text-gray-400 text-sm">Run a report to see results.</div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ReportBuilderComponent {
  private store = inject(AnalyticsStore);

  dataSource = 'contracts';
  dataSources = [
    { label: 'Contracts', value: 'contracts' },
    { label: 'Tasks', value: 'tasks' },
    { label: 'Reviews', value: 'reviews' },
    { label: 'Signatures', value: 'signatures' },
  ];

  filters = signal<ReportFilter[]>([]);
  selectedColumns = signal<string[]>(['id', 'title', 'status', 'type']);
  results = signal<Record<string, any>[]>([]);
  running = signal(false);

  availableColumns = ['id', 'title', 'status', 'type', 'projectId', 'createdAt', 'updatedAt', 'riskScore', 'assignedTo', 'parties'];

  addFilter() {
    this.filters.update((f) => [...f, { field: '', operator: 'eq', value: '' }]);
  }

  removeFilter(i: number) {
    this.filters.update((f) => f.filter((_, idx) => idx !== i));
  }

  toggleColumn(col: string) {
    const current = this.selectedColumns();
    if (current.includes(col)) {
      this.selectedColumns.set(current.filter((c) => c !== col));
    } else {
      this.selectedColumns.set([...current, col]);
    }
  }

  async runReport() {
    this.running.set(true);
    const data = await this.store.loadReportData(this.dataSource, this.filters());
    this.results.set(data);
    this.running.set(false);
  }

  getFieldValue(row: Record<string, any>, col: string): string {
    const val = row[col];
    if (val === null || val === undefined) return '';
    if (typeof val === 'object' && val.toDate) return val.toDate().toLocaleDateString();
    if (Array.isArray(val)) return val.length + ' items';
    return String(val);
  }

  exportCsv() {
    const cols = this.selectedColumns();
    const header = cols.join(',');
    const rows = this.results().map((r) => cols.map((c) => `"${this.getFieldValue(r, c)}"`).join(','));
    const csv = [header, ...rows].join('\n');
    this.download(csv, 'report.csv', 'text/csv');
  }

  exportJson() {
    const json = JSON.stringify(this.results(), null, 2);
    this.download(json, 'report.json', 'application/json');
  }

  private download(content: string, filename: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
