import { Component, inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProjectsStore } from './stores/projects.store';
import { DataTableComponent, ColumnDef } from '../../shared/components/data-table.component';
import { SearchInputComponent } from '../../shared/components/search-input.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { Project, ProjectStatus } from '../../shared/models/project.model';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [FormsModule, DataTableComponent, SearchInputComponent, StatusBadgeComponent, EmptyStateComponent, ModalComponent],
  template: `
    <div class="p-6">
      <div class="mb-6 flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900">Projects</h1>
        <button (click)="showCreateDialog.set(true)" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">New Project</button>
      </div>
      <div class="mb-4"><app-search-input (searchChanged)="store.setFilter($event)" /></div>
      @if (store.filteredProjects().length > 0) {
        <app-data-table [columns]="columns" [rows]="store.filteredProjects()" (rowClicked)="onRowClick($event)" />
      } @else {
        <app-empty-state title="No projects" message="Create your first project to get started." actionLabel="New Project" (actionClicked)="showCreateDialog.set(true)" />
      }
    </div>
    @if (showCreateDialog()) {
      <app-modal title="Create Project" (closed)="showCreateDialog.set(false)">
        <form (ngSubmit)="onCreate()" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700">Name</label>
            <input type="text" [(ngModel)]="form.name" name="name" required class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Counterparty</label>
            <input type="text" [(ngModel)]="form.counterpartyName" name="counterparty" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">Deal Value</label>
              <input type="number" [(ngModel)]="form.dealValue" name="dealValue" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Type</label>
              <select [(ngModel)]="form.type" name="type" class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
                <option value="NDA">NDA</option><option value="MSA">MSA</option><option value="SOW">SOW</option>
                <option value="Vendor">Vendor</option><option value="Employment">Employment</option><option value="M&A">M&amp;A</option>
              </select>
            </div>
          </div>
          <div class="flex justify-end gap-3">
            <button type="button" (click)="showCreateDialog.set(false)" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
            <button type="submit" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Create</button>
          </div>
        </form>
      </app-modal>
    }
  `,
})
export class ProjectListComponent implements OnInit {
  protected readonly store = inject(ProjectsStore);
  private readonly router = inject(Router);
  showCreateDialog = signal(false);
  form = { name: '', counterpartyName: '', dealValue: 0, type: 'NDA' };
  columns: ColumnDef[] = [
    { key: 'name', label: 'Name' },
    { key: 'counterpartyName', label: 'Counterparty' },
    { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status' },
  ];

  ngOnInit() { this.store.load(); }

  onRowClick(row: Record<string, any>) { this.router.navigate(['/projects', row['id']]); }

  async onCreate() {
    await this.store.create({
      name: this.form.name,
      counterpartyName: this.form.counterpartyName,
      dealValue: { amount: this.form.dealValue, currency: 'USD' },
      type: this.form.type,
      tags: [],
      ownerId: '',
      status: 'active' as ProjectStatus,
    });
    this.showCreateDialog.set(false);
    this.form = { name: '', counterpartyName: '', dealValue: 0, type: 'NDA' };
  }
}
