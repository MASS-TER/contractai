import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DataTableComponent, ColumnDef } from '../../shared/components/data-table.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { TasksStore } from './stores/tasks.store';
import { TaskStatus, TaskSource } from '../../shared/models/task.model';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [DataTableComponent, StatusBadgeComponent],
  template: `
    <div class="px-6 py-8">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">My Tasks</h1>
          <p class="mt-1 text-sm text-gray-500">Obligations and action items across all contracts.</p>
        </div>
        @if (tasksStore.draftCount() > 0) {
          <button
            (click)="router.navigate(['/tasks/queue'])"
            class="relative rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600"
          >
            Review Queue
            <span class="absolute -top-2 -right-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs text-white">
              {{ tasksStore.draftCount() }}
            </span>
          </button>
        }
      </div>

      <!-- Filters -->
      <div class="flex items-center gap-4 mb-4">
        <select
          class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          (change)="onStatusFilter($event)"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="overdue">Overdue</option>
        </select>
        <select
          class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          (change)="onSourceFilter($event)"
        >
          <option value="">All Sources</option>
          <option value="manual">Manual</option>
          <option value="ai_extracted">AI Extracted</option>
          <option value="workflow">Workflow</option>
        </select>
      </div>

      @if (tasksStore.loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600"></div>
        </div>
      } @else {
        <app-data-table
          [columns]="columns"
          [rows]="tableRows()"
          (rowClicked)="onRowClicked($event)"
        />
      }
    </div>
  `,
})
export class TaskListComponent implements OnInit {
  readonly router = inject(Router);
  readonly tasksStore = inject(TasksStore);

  readonly columns: ColumnDef[] = [
    { key: 'summary', label: 'Summary' },
    { key: 'obligationType', label: 'Type' },
    { key: 'status', label: 'Status' },
    { key: 'dueDate', label: 'Due Date', sortable: true },
    { key: 'riskLevel', label: 'Risk' },
    { key: 'source', label: 'Source' },
  ];

  tableRows = () =>
    this.tasksStore.filteredTasks().map((t) => ({
      id: t.id,
      summary: t.summary,
      obligationType: t.obligationType,
      status: t.status,
      dueDate: t.dueDate instanceof Date ? t.dueDate.toLocaleDateString() : t.dueDate ?? '—',
      riskLevel: t.riskLevel,
      source: t.source,
    }));

  ngOnInit() {
    this.tasksStore.load();
  }

  onStatusFilter(event: Event) {
    const val = (event.target as HTMLSelectElement).value as TaskStatus | '';
    this.tasksStore.setStatusFilter(val);
  }

  onSourceFilter(event: Event) {
    const val = (event.target as HTMLSelectElement).value as TaskSource | '';
    this.tasksStore.setSourceFilter(val);
  }

  onRowClicked(row: Record<string, any>) {
    this.router.navigate(['/tasks', row['id']]);
  }
}
