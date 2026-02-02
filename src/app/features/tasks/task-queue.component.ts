import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AiBadgeComponent } from '../../shared/components/ai-badge.component';
import { RiskBadgeComponent } from '../review/review-results/risk-badge.component';
import { TasksStore } from './stores/tasks.store';
import type { RiskLevel } from '../../shared/models/review.model';

@Component({
  selector: 'app-task-queue',
  standalone: true,
  imports: [AiBadgeComponent, RiskBadgeComponent, DatePipe],
  template: `
    <div class="px-6 py-8">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Review Queue</h1>
          <p class="mt-1 text-sm text-gray-500">
            Approve or reject AI-extracted tasks before they become active.
          </p>
        </div>
        @if (tasksStore.draftAiTasks().length > 0) {
          <div class="flex items-center gap-2">
            <button
              (click)="approveAll()"
              class="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
            >
              Approve All ({{ tasksStore.draftAiTasks().length }})
            </button>
            <button
              (click)="rejectAll()"
              class="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Reject All
            </button>
          </div>
        }
      </div>

      @if (tasksStore.loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600"></div>
        </div>
      } @else if (tasksStore.draftAiTasks().length === 0) {
        <div class="text-center py-16">
          <p class="text-gray-400 text-lg">No tasks to review</p>
          <p class="text-gray-400 text-sm mt-1">AI-extracted tasks will appear here for approval.</p>
        </div>
      } @else {
        <div class="space-y-4">
          @for (task of tasksStore.draftAiTasks(); track task.id) {
            <div class="rounded-lg border border-gray-200 bg-white p-5">
              <div class="flex items-start justify-between">
                <div class="space-y-2 flex-1 min-w-0">
                  <div class="flex items-center gap-2">
                    <h3 class="text-sm font-semibold text-gray-900">{{ task.summary }}</h3>
                    <app-ai-badge />
                    <app-risk-badge [risk]="asRisk(task.riskLevel)" />
                  </div>

                  <div class="flex items-center gap-4 text-xs text-gray-500">
                    <span>{{ task.obligationType }}</span>
                    @if (task.dueDate) {
                      <span>Due: {{ task.dueDate | date }}</span>
                    }
                    @if (task.dueDateLogic) {
                      <span class="italic">{{ task.dueDateLogic }}</span>
                    }
                  </div>

                  <!-- Expandable verbatim -->
                  <details class="mt-2">
                    <summary class="text-xs text-blue-600 cursor-pointer hover:text-blue-800">
                      Show verbatim clause
                    </summary>
                    <p class="mt-2 text-sm text-gray-600 italic bg-gray-50 rounded p-3">
                      "{{ task.verbatimClause }}"
                    </p>
                  </details>
                </div>

                <!-- Actions -->
                <div class="flex items-center gap-2 shrink-0 ml-4">
                  <button
                    (click)="approve(task.id)"
                    class="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                  >
                    Approve
                  </button>
                  <button
                    (click)="reject(task.id)"
                    class="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class TaskQueueComponent implements OnInit {
  readonly tasksStore = inject(TasksStore);

  ngOnInit() {
    this.tasksStore.load();
  }

  asRisk(level: string): RiskLevel {
    return level as RiskLevel;
  }

  approve(taskId: string) {
    this.tasksStore.approveTask(taskId);
  }

  reject(taskId: string) {
    this.tasksStore.rejectTask(taskId);
  }

  approveAll() {
    if (confirm('Approve all AI-extracted tasks?')) {
      this.tasksStore.approveAll();
    }
  }

  rejectAll() {
    if (confirm('Reject all AI-extracted tasks? This cannot be undone.')) {
      this.tasksStore.rejectAll();
    }
  }
}
