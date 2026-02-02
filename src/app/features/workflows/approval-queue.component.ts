import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WorkflowsStore } from './stores/workflows.store';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-approval-queue',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Approval Queue</h1>
          <p class="text-sm text-gray-500 mt-1">Review pending intake submissions and contract approvals</p>
        </div>
        <a routerLink="/workflows" class="text-sm text-gray-500 hover:text-gray-700">Back to Workflows</a>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-3 gap-4">
        <div class="rounded-lg border border-gray-200 bg-white p-4">
          <p class="text-xs font-medium text-gray-500 uppercase">Pending</p>
          <p class="mt-1 text-2xl font-bold text-amber-600">{{ store.pendingSubmissions().length }}</p>
        </div>
        <div class="rounded-lg border border-gray-200 bg-white p-4">
          <p class="text-xs font-medium text-gray-500 uppercase">In Progress</p>
          <p class="mt-1 text-2xl font-bold text-blue-600">{{ inProgressCount() }}</p>
        </div>
        <div class="rounded-lg border border-gray-200 bg-white p-4">
          <p class="text-xs font-medium text-gray-500 uppercase">Total</p>
          <p class="mt-1 text-2xl font-bold text-gray-900">{{ store.submissions().length }}</p>
        </div>
      </div>

      @if (store.loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      } @else {
        <div class="space-y-3">
          @for (sub of store.submissions(); track sub.id) {
            <div class="rounded-lg border border-gray-200 bg-white p-5">
              <div class="flex items-start justify-between">
                <div>
                  <p class="text-sm font-medium text-gray-900">Submission from {{ sub.submittedBy || 'Anonymous' }}</p>
                  <p class="text-xs text-gray-500 mt-1">Form: {{ sub.formId }}</p>
                  <p class="text-xs text-gray-400 mt-0.5">{{ sub.createdAt | date:'medium' }}</p>
                </div>
                <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-medium ' + getStatusStyle(sub.status)">
                  {{ sub.status }}
                </span>
              </div>
              <div class="mt-3 rounded-md bg-gray-50 p-3">
                <p class="text-xs font-medium text-gray-500 mb-1">Submitted Data:</p>
                @for (entry of getEntries(sub.data); track entry[0]) {
                  <p class="text-xs text-gray-600"><span class="font-medium">{{ entry[0] }}:</span> {{ entry[1] }}</p>
                }
              </div>
              @if (sub.status === 'pending') {
                <div class="mt-3 flex gap-2">
                  <button (click)="approve(sub.id)" class="rounded-md bg-green-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-green-700">Approve</button>
                  <button (click)="reject(sub.id)" class="rounded-md bg-red-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-red-700">Reject</button>
                </div>
              }
            </div>
          } @empty {
            <div class="text-center py-12 text-gray-400">No submissions in the queue.</div>
          }
        </div>
      }
    </div>
  `,
})
export class ApprovalQueueComponent implements OnInit {
  readonly store = inject(WorkflowsStore);

  inProgressCount = () => this.store.submissions().filter((s) => s.status === 'in_progress').length;

  ngOnInit() {
    this.store.loadSubmissions();
  }

  getStatusStyle(status: string): string {
    const styles: Record<string, string> = {
      pending: 'bg-amber-50 text-amber-700',
      in_progress: 'bg-blue-50 text-blue-700',
      completed: 'bg-green-50 text-green-700',
      rejected: 'bg-red-50 text-red-700',
    };
    return styles[status] ?? 'bg-gray-100 text-gray-500';
  }

  getEntries(data: Record<string, any>): [string, any][] {
    return Object.entries(data ?? {});
  }

  approve(id: string) {
    this.store.approveSubmission(id);
  }

  reject(id: string) {
    if (confirm('Reject this submission?')) {
      this.store.rejectSubmission(id);
    }
  }
}
