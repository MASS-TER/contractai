import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WorkflowsStore } from './stores/workflows.store';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-workflow-list',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Workflows</h1>
          <p class="text-sm text-gray-500 mt-1">Automate contract lifecycle processes</p>
        </div>
        <div class="flex gap-3">
          <a routerLink="approvals" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Approval Queue
          </a>
          <a routerLink="intake" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Intake Forms
          </a>
          <a routerLink="new" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            + New Workflow
          </a>
        </div>
      </div>

      @if (store.loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      } @else {
        <div class="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Name</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Trigger</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Steps</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Created</th>
                <th class="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              @for (wf of store.workflows(); track wf.id) {
                <tr class="hover:bg-gray-50">
                  <td class="px-6 py-4 text-sm font-medium text-gray-900">{{ wf.name }}</td>
                  <td class="px-6 py-4">
                    <span class="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">{{ wf.triggerType }}</span>
                  </td>
                  <td class="px-6 py-4 text-sm text-gray-500">{{ wf.steps.length }} steps</td>
                  <td class="px-6 py-4">
                    <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-medium ' + (wf.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500')">
                      {{ wf.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td class="px-6 py-4 text-sm text-gray-500">{{ wf.createdAt | date:'mediumDate' }}</td>
                  <td class="px-6 py-4 text-right">
                    <div class="flex justify-end gap-2">
                      <a [routerLink]="[wf.id, 'edit']" class="text-xs text-indigo-600 hover:text-indigo-800">Edit</a>
                      <button (click)="deleteWorkflow(wf.id)" class="text-xs text-red-600 hover:text-red-800">Delete</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-6 py-12 text-center text-gray-400">No workflows created yet.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class WorkflowListComponent implements OnInit {
  readonly store = inject(WorkflowsStore);

  ngOnInit() {
    this.store.loadWorkflows();
  }

  deleteWorkflow(id: string) {
    if (confirm('Delete this workflow?')) {
      this.store.deleteWorkflow(id);
    }
  }
}
