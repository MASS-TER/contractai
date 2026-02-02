import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ContractsStore } from '../stores/contracts.store';
import {
  DataTableComponent,
  ColumnDef,
} from '../../../shared/components/data-table.component';
import { SearchInputComponent } from '../../../shared/components/search-input.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';

@Component({
  selector: 'app-contract-list',
  standalone: true,
  imports: [DataTableComponent, SearchInputComponent, EmptyStateComponent],
  template: `
    <div class="p-6">
      <div class="mb-6 flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900">Contracts</h1>
      </div>
      <div class="mb-4 flex gap-4">
        <div class="flex-1">
          <app-search-input (searchChanged)="store.setSearchFilter($event)" />
        </div>
        <select
          (change)="onStatusChange($event)"
          class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="internal_review">Internal Review</option>
          <option value="negotiation">Negotiation</option>
          <option value="approval">Approval</option>
          <option value="signing">Signing</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
          <option value="terminated">Terminated</option>
        </select>
      </div>
      @if (store.filteredContracts().length > 0) {
        <app-data-table
          [columns]="columns"
          [rows]="store.filteredContracts()"
          (rowClicked)="onRowClick($event)"
        />
      } @else {
        <app-empty-state
          title="No contracts"
          message="Contracts will appear here when created within projects."
        />
      }
    </div>
  `,
})
export class ContractListComponent implements OnInit {
  protected readonly store = inject(ContractsStore);
  private readonly router = inject(Router);

  columns: ColumnDef[] = [
    { key: 'title', label: 'Title' },
    { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status' },
  ];

  ngOnInit() {
    this.store.load();
  }

  onStatusChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.store.setStatusFilter(value as any);
  }

  onRowClick(row: Record<string, any>) {
    this.router.navigate(['/contracts', row['projectId'], row['id']]);
  }
}
