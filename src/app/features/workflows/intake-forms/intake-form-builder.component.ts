import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { WorkflowsStore } from '../stores/workflows.store';
import { IntakeFormField } from '../../../shared/models/workflow.model';

@Component({
  selector: 'app-intake-form-builder',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="p-6 max-w-3xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900">{{ isEdit() ? 'Edit Form' : 'New Intake Form' }}</h1>
        <a routerLink="/workflows/intake" class="text-sm text-gray-500 hover:text-gray-700">Back</a>
      </div>

      <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Form Name</label>
          <input [(ngModel)]="name" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <div class="flex gap-4">
          <label class="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" [(ngModel)]="isPublic" class="rounded border-gray-300" />
            Public (accessible without login)
          </label>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Linked Workflow ID</label>
            <input [(ngModel)]="targetWorkflowId" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Optional" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Linked Template ID</label>
            <input [(ngModel)]="targetTemplateId" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Optional" />
          </div>
        </div>
      </div>

      <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-gray-900">Fields</h3>
          <button (click)="addField()" class="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">+ Add Field</button>
        </div>
        @for (field of fields; track $index; let i = $index) {
          <div class="border border-gray-200 rounded-lg p-4 space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium text-gray-700">Field {{ i + 1 }}</span>
              <button (click)="fields.splice(i, 1)" class="text-xs text-red-600 hover:text-red-800">Remove</button>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="block text-xs text-gray-500 mb-1">Key</label>
                <input [(ngModel)]="field.key" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
              <div>
                <label class="block text-xs text-gray-500 mb-1">Label</label>
                <input [(ngModel)]="field.label" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
              <div>
                <label class="block text-xs text-gray-500 mb-1">Type</label>
                <select [(ngModel)]="field.type" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm">
                  <option value="text">Text</option>
                  <option value="textarea">Textarea</option>
                  <option value="number">Number</option>
                  <option value="date">Date</option>
                  <option value="select">Select</option>
                  <option value="email">Email</option>
                </select>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <label class="flex items-center gap-1 text-xs text-gray-500">
                <input type="checkbox" [(ngModel)]="field.required" class="rounded border-gray-300" /> Required
              </label>
              @if (field.type === 'select') {
                <div class="flex-1">
                  <label class="block text-xs text-gray-500 mb-1">Options (comma-separated)</label>
                  <input [ngModel]="field.options.join(', ')" (ngModelChange)="updateFieldOptions(i, $event)" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
                </div>
              }
            </div>
          </div>
        }
      </div>

      <div class="flex justify-end gap-3">
        <a routerLink="/workflows/intake" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</a>
        <button (click)="save()" class="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white hover:bg-indigo-700">Save Form</button>
      </div>
    </div>
  `,
})
export class IntakeFormBuilderComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private store = inject(WorkflowsStore);

  isEdit = signal(false);
  name = '';
  isPublic = false;
  targetWorkflowId = '';
  targetTemplateId = '';
  fields: IntakeFormField[] = [];

  private formId: string | null = null;

  ngOnInit() {
    this.formId = this.route.snapshot.paramMap.get('id');
    if (this.formId) {
      this.isEdit.set(true);
      this.store.loadIntakeForms().then(() => {
        const form = this.store.intakeForms().find((f) => f.id === this.formId);
        if (form) {
          this.name = form.name;
          this.isPublic = form.isPublic;
          this.targetWorkflowId = form.targetWorkflowId ?? '';
          this.targetTemplateId = form.targetTemplateId ?? '';
          this.fields = form.fields.map((f) => ({ ...f }));
        }
      });
    }
  }

  addField() {
    this.fields.push({ key: '', label: '', type: 'text', required: false, options: [] });
  }

  updateFieldOptions(i: number, value: string) {
    this.fields[i].options = value.split(',').map((s) => s.trim()).filter(Boolean);
  }

  async save() {
    const data = {
      name: this.name,
      isPublic: this.isPublic,
      targetWorkflowId: this.targetWorkflowId || null,
      targetTemplateId: this.targetTemplateId || null,
      fields: this.fields,
    };
    await this.store.saveIntakeForm(data, this.formId ?? undefined);
    this.router.navigate(['/workflows/intake']);
  }
}
