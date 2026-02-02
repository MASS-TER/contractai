import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { WorkflowsStore } from '../stores/workflows.store';
import { WorkflowStep, StepType, TriggerType, WorkflowCondition, ConditionOperator } from '../../../shared/models/workflow.model';

@Component({
  selector: 'app-workflow-builder',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="p-6 max-w-5xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900">{{ isEdit() ? 'Edit Workflow' : 'New Workflow' }}</h1>
        <a routerLink="/workflows" class="text-sm text-gray-500 hover:text-gray-700">Back to Workflows</a>
      </div>

      <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Workflow Name</label>
            <input [(ngModel)]="name" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Trigger Type</label>
            <select [(ngModel)]="triggerType" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
              @for (t of triggerTypes; track t) {
                <option [value]="t">{{ t }}</option>
              }
            </select>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <input type="checkbox" [(ngModel)]="isActive" id="isActive" class="rounded border-gray-300" />
          <label for="isActive" class="text-sm text-gray-700">Active</label>
        </div>
      </div>

      <!-- Conditions -->
      <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-gray-900">Conditions</h3>
          <button (click)="addCondition()" class="rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200">+ Add Condition</button>
        </div>
        @for (cond of conditions; track $index; let i = $index) {
          <div class="flex gap-3 items-center">
            <input [(ngModel)]="cond.field" placeholder="Field" class="flex-1 rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
            <select [(ngModel)]="cond.operator" class="rounded-md border border-gray-300 px-2 py-1.5 text-sm">
              @for (op of operators; track op) {
                <option [value]="op">{{ op }}</option>
              }
            </select>
            <input [(ngModel)]="cond.value" placeholder="Value" class="flex-1 rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
            <button (click)="conditions.splice(i, 1)" class="text-xs text-red-600 hover:text-red-800">Remove</button>
          </div>
        }
      </div>

      <!-- Steps -->
      <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-gray-900">Steps</h3>
          <button (click)="addStep()" class="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">+ Add Step</button>
        </div>
        @for (step of steps; track $index; let i = $index) {
          <div class="border border-gray-200 rounded-lg p-4 space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium text-gray-700">Step {{ i + 1 }}</span>
              <button (click)="steps.splice(i, 1)" class="text-xs text-red-600 hover:text-red-800">Remove</button>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="block text-xs text-gray-500 mb-1">Type</label>
                <select [(ngModel)]="step.type" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm">
                  @for (t of stepTypes; track t) {
                    <option [value]="t">{{ t }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-xs text-gray-500 mb-1">Assignee Role</label>
                <input [(ngModel)]="step.assigneeRole" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
              <div>
                <label class="block text-xs text-gray-500 mb-1">Escalate After (days)</label>
                <input type="number" [(ngModel)]="step.escalateAfterDays" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Visual Pipeline -->
      @if (steps.length > 0) {
        <div class="bg-white rounded-lg border border-gray-200 p-6">
          <h3 class="text-sm font-semibold text-gray-900 mb-4">Pipeline Preview</h3>
          <div class="flex items-center gap-2 overflow-x-auto pb-2">
            @for (step of steps; track $index; let i = $index; let last = $last) {
              <div class="flex items-center gap-2 shrink-0">
                <div [class]="'rounded-lg px-4 py-2 text-xs font-medium border ' + getStepColor(step.type)">
                  {{ step.type }}
                </div>
                @if (!last) {
                  <svg class="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
                }
              </div>
            }
          </div>
        </div>
      }

      <div class="flex justify-end gap-3">
        <a routerLink="/workflows" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</a>
        <button (click)="save()" class="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          {{ isEdit() ? 'Update Workflow' : 'Create Workflow' }}
        </button>
      </div>
    </div>
  `,
})
export class WorkflowBuilderComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private store = inject(WorkflowsStore);

  isEdit = signal(false);

  name = '';
  triggerType: TriggerType = 'manual';
  isActive = true;
  conditions: WorkflowCondition[] = [];
  steps: WorkflowStep[] = [];

  triggerTypes: TriggerType[] = ['manual', 'intake', 'status_change', 'condition'];
  stepTypes: StepType[] = ['approval', 'review', 'notification', 'signature', 'ai_review'];
  operators: ConditionOperator[] = ['gt', 'lt', 'eq', 'contains', 'in'];

  private workflowId: string | null = null;

  ngOnInit() {
    this.workflowId = this.route.snapshot.paramMap.get('id');
    if (this.workflowId) {
      this.isEdit.set(true);
      this.store.loadWorkflow(this.workflowId).then(() => {
        const wf = this.store.currentWorkflow();
        if (wf) {
          this.name = wf.name;
          this.triggerType = wf.triggerType;
          this.isActive = wf.isActive;
          this.conditions = wf.conditions.map((c) => ({ ...c }));
          this.steps = wf.steps.map((s) => ({ ...s }));
        }
      });
    }
  }

  addCondition() {
    this.conditions.push({ field: '', operator: 'eq', value: '' });
  }

  addStep() {
    this.steps.push({
      order: this.steps.length + 1,
      type: 'approval',
      assigneeRole: null,
      assigneeId: null,
      conditions: null,
      escalateAfterDays: null,
    });
  }

  getStepColor(type: string): string {
    const colors: Record<string, string> = {
      approval: 'bg-blue-50 border-blue-200 text-blue-700',
      review: 'bg-purple-50 border-purple-200 text-purple-700',
      notification: 'bg-yellow-50 border-yellow-200 text-yellow-700',
      signature: 'bg-green-50 border-green-200 text-green-700',
      ai_review: 'bg-violet-50 border-violet-200 text-violet-700',
    };
    return colors[type] ?? 'bg-gray-50 border-gray-200 text-gray-700';
  }

  async save() {
    const data = {
      name: this.name,
      triggerType: this.triggerType,
      isActive: this.isActive,
      conditions: this.conditions,
      steps: this.steps.map((s, i) => ({ ...s, order: i + 1 })),
    };
    await this.store.saveWorkflow(data, this.workflowId ?? undefined);
    this.router.navigate(['/workflows']);
  }
}
