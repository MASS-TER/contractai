import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DataTableComponent, ColumnDef } from '../../../shared/components/data-table.component';
import { ReviewStore, PlaybookEntity } from '../stores/review.store';

@Component({
  selector: 'app-playbook-list',
  standalone: true,
  imports: [DataTableComponent],
  template: `
    <div class="px-6 py-8">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Playbooks</h1>
          <p class="mt-1 text-sm text-gray-500">
            Define standard positions and red flags for contract reviews.
          </p>
        </div>
        <button
          (click)="router.navigate(['/review/playbooks/new'])"
          class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          New Playbook
        </button>
      </div>

      <app-data-table
        [columns]="columns"
        [rows]="tableRows()"
        (rowClicked)="onRowClicked($event)"
      />
    </div>
  `,
})
export class PlaybookListComponent implements OnInit {
  readonly router = inject(Router);
  private readonly reviewStore = inject(ReviewStore);

  readonly columns: ColumnDef[] = [
    { key: 'name', label: 'Name' },
    { key: 'contractType', label: 'Contract Type' },
    { key: 'ruleCount', label: 'Rules' },
    { key: 'createdAt', label: 'Created' },
  ];

  tableRows = () =>
    this.reviewStore.playbooks().map((pb) => ({
      id: pb.id,
      name: pb.name,
      contractType: pb.contractType,
      ruleCount: pb.rules.length,
      createdAt: pb.createdAt instanceof Date
        ? pb.createdAt.toLocaleDateString()
        : String(pb.createdAt),
    }));

  ngOnInit() {
    this.reviewStore.loadPlaybooks();
  }

  onRowClicked(row: Record<string, any>) {
    this.router.navigate(['/review/playbooks', row['id']]);
  }
}
