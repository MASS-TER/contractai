import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TemplatesStore } from '../stores/templates.store';
import { TemplateVariable, VariableType, FormConfig } from '../../../shared/models/template.model';

@Component({
  selector: 'app-template-builder',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="p-6 max-w-5xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900">{{ isEdit() ? 'Edit Template' : 'New Template' }}</h1>
        <a routerLink="/templates" class="text-sm text-gray-500 hover:text-gray-700">Back to Templates</a>
      </div>

      <!-- Tabs -->
      <div class="border-b border-gray-200">
        <nav class="flex gap-6">
          @for (tab of tabs; track tab.id) {
            <button
              (click)="activeTab.set(tab.id)"
              [class]="'pb-3 text-sm font-medium border-b-2 transition-colors ' +
                (activeTab() === tab.id ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700')"
            >{{ tab.label }}</button>
          }
        </nav>
      </div>

      <!-- Details tab -->
      @if (activeTab() === 'details') {
        <div class="space-y-4 bg-white rounded-lg border border-gray-200 p-6">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input [(ngModel)]="name" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea [(ngModel)]="description" rows="3" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"></textarea>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <input [(ngModel)]="category" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500" />
          </div>
        </div>
      }

      <!-- Content tab -->
      @if (activeTab() === 'content') {
        <div class="bg-white rounded-lg border border-gray-200 p-6">
          <label class="block text-sm font-medium text-gray-700 mb-2">Template Content (use {{ '{{variableName}}' }} for placeholders)</label>
          <textarea [(ngModel)]="content" rows="20" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"></textarea>
        </div>
      }

      <!-- Variables tab -->
      @if (activeTab() === 'variables') {
        <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-gray-900">Variables</h3>
            <button (click)="addVariable()" class="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
              + Add Variable
            </button>
          </div>
          @for (v of variables; track v.key; let i = $index) {
            <div class="grid grid-cols-5 gap-3 items-start border-b border-gray-100 pb-4">
              <div>
                <label class="block text-xs text-gray-500 mb-1">Key</label>
                <input [(ngModel)]="v.key" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
              <div>
                <label class="block text-xs text-gray-500 mb-1">Label</label>
                <input [(ngModel)]="v.label" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
              <div>
                <label class="block text-xs text-gray-500 mb-1">Type</label>
                <select [(ngModel)]="v.type" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm">
                  @for (t of variableTypes; track t) {
                    <option [value]="t">{{ t }}</option>
                  }
                </select>
              </div>
              <div class="flex items-end gap-2">
                <label class="flex items-center gap-1 text-xs text-gray-500">
                  <input type="checkbox" [(ngModel)]="v.required" class="rounded border-gray-300" />
                  Required
                </label>
              </div>
              <div class="flex items-end">
                <button (click)="removeVariable(i)" class="text-xs text-red-600 hover:text-red-800">Remove</button>
              </div>
            </div>
          }
        </div>
      }

      <!-- Form tab -->
      @if (activeTab() === 'form') {
        <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-gray-900">Form Pages</h3>
            <button (click)="addFormPage()" class="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
              + Add Page
            </button>
          </div>
          @for (page of formConfig.pages; track $index; let pi = $index) {
            <div class="border border-gray-200 rounded-lg p-4 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-sm font-medium text-gray-700">Page {{ pi + 1 }}</span>
                <button (click)="removeFormPage(pi)" class="text-xs text-red-600 hover:text-red-800">Remove</button>
              </div>
              <input [(ngModel)]="page.title" placeholder="Page title" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
              <textarea [(ngModel)]="page.description" placeholder="Description" rows="2" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm"></textarea>
              <div>
                <label class="block text-xs text-gray-500 mb-1">Fields (variable keys, comma-separated)</label>
                <input [ngModel]="page.fields.join(', ')" (ngModelChange)="updatePageFields(pi, $event)" class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
            </div>
          }
        </div>
      }

      <!-- Save -->
      <div class="flex justify-end gap-3">
        <a routerLink="/templates" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</a>
        <button (click)="save()" class="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          {{ isEdit() ? 'Update Template' : 'Create Template' }}
        </button>
      </div>
    </div>
  `,
})
export class TemplateBuilderComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private store = inject(TemplatesStore);

  isEdit = signal(false);
  activeTab = signal<string>('details');

  tabs = [
    { id: 'details', label: 'Details' },
    { id: 'content', label: 'Content' },
    { id: 'variables', label: 'Variables' },
    { id: 'form', label: 'Form Designer' },
  ];

  name = '';
  description = '';
  category = '';
  content = '';
  variables: TemplateVariable[] = [];
  formConfig: FormConfig = { pages: [] };
  variableTypes: VariableType[] = ['text', 'date', 'number', 'select', 'party', 'currency'];

  private templateId: string | null = null;

  ngOnInit() {
    this.templateId = this.route.snapshot.paramMap.get('id');
    if (this.templateId) {
      this.isEdit.set(true);
      this.store.loadTemplate(this.templateId).then(() => {
        const tpl = this.store.currentTemplate();
        if (tpl) {
          this.name = tpl.name;
          this.description = tpl.description;
          this.category = tpl.category;
          this.content = tpl.content;
          this.variables = [...tpl.variables];
          this.formConfig = tpl.formConfig ? { pages: [...tpl.formConfig.pages] } : { pages: [] };
        }
      });
    }
  }

  addVariable() {
    this.variables.push({ key: '', label: '', type: 'text', required: false, options: [], defaultValue: '' });
  }

  removeVariable(i: number) {
    this.variables.splice(i, 1);
  }

  addFormPage() {
    this.formConfig.pages.push({ title: '', description: '', fields: [] });
  }

  removeFormPage(i: number) {
    this.formConfig.pages.splice(i, 1);
  }

  updatePageFields(pi: number, value: string) {
    this.formConfig.pages[pi].fields = value.split(',').map((s) => s.trim()).filter(Boolean);
  }

  async save() {
    const data = {
      name: this.name,
      description: this.description,
      category: this.category,
      content: this.content,
      variables: this.variables,
      formConfig: this.formConfig,
      clauseIds: [],
      isActive: true,
    };
    await this.store.saveTemplate(data, this.templateId ?? undefined);
    this.router.navigate(['/templates']);
  }
}
