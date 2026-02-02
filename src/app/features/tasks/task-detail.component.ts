import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import {
  Firestore,
  doc,
  getDoc,
} from '@angular/fire/firestore';
import { AuthService } from '../../core/auth/auth.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { AiBadgeComponent } from '../../shared/components/ai-badge.component';
import type { Task } from '../../shared/models/task.model';

interface TaskDetail extends Task {
  id: string;
}

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [StatusBadgeComponent, AiBadgeComponent, DatePipe],
  template: `
    <div class="mx-auto max-w-3xl px-6 py-8">
      @if (task()) {
        <div class="space-y-6">
          <!-- Header -->
          <div class="flex items-center justify-between">
            <div>
              <div class="flex items-center gap-2">
                <h1 class="text-xl font-bold text-gray-900">{{ task()!.summary }}</h1>
                @if (task()!.source === 'ai_extracted') {
                  <app-ai-badge />
                }
              </div>
              <div class="flex items-center gap-3 mt-2">
                <app-status-badge [status]="task()!.status" />
                <span class="text-sm text-gray-500">{{ task()!.obligationType }}</span>
              </div>
            </div>
            <button
              (click)="router.navigate(['/tasks'])"
              class="text-sm text-gray-500 hover:text-gray-700"
            >
              &larr; Back to Tasks
            </button>
          </div>

          <!-- Verbatim clause -->
          <section class="rounded-lg border border-gray-200 p-4">
            <h2 class="text-sm font-semibold text-gray-700 mb-2">Verbatim Clause</h2>
            <p class="text-sm text-gray-600 italic leading-relaxed bg-gray-50 rounded p-3">
              "{{ task()!.verbatimClause }}"
            </p>
          </section>

          <!-- Details grid -->
          <section class="grid grid-cols-2 gap-4">
            <div class="rounded-lg border border-gray-200 p-4">
              <h3 class="text-xs font-semibold text-gray-500 uppercase">Due Date</h3>
              <p class="mt-1 text-sm text-gray-800">
                {{ task()!.dueDate ? (task()!.dueDate | date) : 'Not set' }}
              </p>
              @if (task()!.dueDateLogic) {
                <p class="mt-1 text-xs text-gray-400">Logic: {{ task()!.dueDateLogic }}</p>
              }
            </div>
            <div class="rounded-lg border border-gray-200 p-4">
              <h3 class="text-xs font-semibold text-gray-500 uppercase">Risk Level</h3>
              <p class="mt-1 text-sm text-gray-800 capitalize">{{ task()!.riskLevel }}</p>
            </div>
            <div class="rounded-lg border border-gray-200 p-4">
              <h3 class="text-xs font-semibold text-gray-500 uppercase">Source</h3>
              <p class="mt-1 text-sm text-gray-800">{{ task()!.source }}</p>
            </div>
            <div class="rounded-lg border border-gray-200 p-4">
              <h3 class="text-xs font-semibold text-gray-500 uppercase">Linked Contract</h3>
              <button
                (click)="goToContract()"
                class="mt-1 text-sm text-blue-600 hover:underline"
              >
                View Contract
              </button>
            </div>
          </section>

          <!-- Approval info -->
          @if (task()!.approvedBy) {
            <section class="rounded-lg border border-green-200 bg-green-50 p-4">
              <h3 class="text-xs font-semibold text-green-700 uppercase">Approved</h3>
              <p class="mt-1 text-sm text-green-800">
                By {{ task()!.approvedBy }} on {{ task()!.approvedAt | date }}
              </p>
            </section>
          }
        </div>
      } @else {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600"></div>
        </div>
      }
    </div>
  `,
})
export class TaskDetailComponent implements OnInit {
  readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);

  task = signal<TaskDetail | null>(null);

  ngOnInit() {
    const taskId = this.route.snapshot.params['taskId'] ?? '';
    if (taskId) this.loadTask(taskId);
  }

  private async loadTask(taskId: string) {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    const snap = await getDoc(
      doc(this.firestore, 'organizations', orgId, 'tasks', taskId),
    );
    if (snap.exists()) {
      this.task.set({ id: snap.id, ...snap.data() } as TaskDetail);
    }
  }

  goToContract() {
    const t = this.task();
    if (t) {
      this.router.navigate(['/contracts', t.contractId], {
        queryParams: { projectId: t.projectId },
      });
    }
  }
}
