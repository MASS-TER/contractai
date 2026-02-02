import { Component, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ContractStatus } from '../../../shared/models/contract.model';

@Component({
  selector: 'app-contract-filters',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="flex flex-wrap gap-3">
      <select
        [(ngModel)]="statusValue"
        (ngModelChange)="statusChanged.emit($event)"
        class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
      >
        <option value="">All Statuses</option>
        <option value="draft">Draft</option>
        <option value="internal_review">Internal Review</option>
        <option value="negotiation">Negotiation</option>
        <option value="active">Active</option>
        <option value="expired">Expired</option>
      </select>
    </div>
  `,
})
export class ContractFiltersComponent {
  statusValue = '';
  statusChanged = output<ContractStatus | ''>();
}
