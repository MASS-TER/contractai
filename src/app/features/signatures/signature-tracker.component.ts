import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SignaturesStore } from './stores/signatures.store';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-signature-tracker',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Signature Tracker</h1>
          <p class="text-sm text-gray-500 mt-1">Track all e-signature requests across contracts</p>
        </div>
        <a routerLink="request" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          + New Signature Request
        </a>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-4 gap-4">
        <div class="rounded-lg border border-gray-200 bg-white p-4">
          <p class="text-xs font-medium text-gray-500 uppercase">Sent</p>
          <p class="mt-1 text-2xl font-bold text-blue-600">{{ sentCount() }}</p>
        </div>
        <div class="rounded-lg border border-gray-200 bg-white p-4">
          <p class="text-xs font-medium text-gray-500 uppercase">Viewed</p>
          <p class="mt-1 text-2xl font-bold text-amber-600">{{ viewedCount() }}</p>
        </div>
        <div class="rounded-lg border border-gray-200 bg-white p-4">
          <p class="text-xs font-medium text-gray-500 uppercase">Signed</p>
          <p class="mt-1 text-2xl font-bold text-green-600">{{ store.completedSignatures().length }}</p>
        </div>
        <div class="rounded-lg border border-gray-200 bg-white p-4">
          <p class="text-xs font-medium text-gray-500 uppercase">Declined</p>
          <p class="mt-1 text-2xl font-bold text-red-600">{{ declinedCount() }}</p>
        </div>
      </div>

      <!-- Filter tabs -->
      <div class="flex gap-2">
        @for (f of filters; track f.value) {
          <button
            (click)="activeFilter.set(f.value)"
            [class]="'rounded-full px-3 py-1 text-xs font-medium ' + (activeFilter() === f.value ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')"
          >{{ f.label }}</button>
        }
      </div>

      @if (store.loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      } @else {
        <div class="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Contract</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Provider</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Signers</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Requested</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              @for (sig of filteredSignatures(); track sig.id) {
                <tr class="hover:bg-gray-50">
                  <td class="px-6 py-4 text-sm text-gray-900">{{ sig.contractId }}</td>
                  <td class="px-6 py-4">
                    <span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">{{ sig.provider }}</span>
                  </td>
                  <td class="px-6 py-4">
                    <div class="flex flex-col gap-1">
                      @for (signer of sig.signers; track signer.email) {
                        <div class="flex items-center gap-2">
                          <span class="text-xs text-gray-600">{{ signer.name }}</span>
                          <span [class]="'h-2 w-2 rounded-full ' + getSignerDot(signer.status)"></span>
                        </div>
                      }
                    </div>
                  </td>
                  <td class="px-6 py-4">
                    <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-medium ' + getStatusStyle(sig.status)">
                      {{ sig.status }}
                    </span>
                  </td>
                  <td class="px-6 py-4 text-xs text-gray-500">{{ sig.createdAt | date:'mediumDate' }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="px-6 py-12 text-center text-gray-400">No signature requests found.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class SignatureTrackerComponent implements OnInit {
  readonly store = inject(SignaturesStore);
  activeFilter = signal('all');

  filters = [
    { label: 'All', value: 'all' },
    { label: 'Pending', value: 'pending' },
    { label: 'Signed', value: 'signed' },
    { label: 'Declined', value: 'declined' },
  ];

  sentCount = () => this.store.signatures().filter((s) => s.status === 'sent').length;
  viewedCount = () => this.store.signatures().filter((s) => s.status === 'viewed').length;
  declinedCount = () => this.store.signatures().filter((s) => s.status === 'declined').length;

  filteredSignatures = () => {
    const f = this.activeFilter();
    if (f === 'all') return this.store.signatures();
    if (f === 'pending') return this.store.signatures().filter((s) => s.status === 'sent' || s.status === 'viewed');
    return this.store.signatures().filter((s) => s.status === f);
  };

  ngOnInit() {
    this.store.loadAllSignatures();
  }

  getStatusStyle(status: string): string {
    const styles: Record<string, string> = {
      sent: 'bg-blue-50 text-blue-700',
      viewed: 'bg-amber-50 text-amber-700',
      signed: 'bg-green-50 text-green-700',
      declined: 'bg-red-50 text-red-700',
      voided: 'bg-gray-100 text-gray-500',
    };
    return styles[status] ?? 'bg-gray-100 text-gray-500';
  }

  getSignerDot(status: string): string {
    const dots: Record<string, string> = {
      sent: 'bg-blue-400',
      viewed: 'bg-amber-400',
      signed: 'bg-green-400',
      declined: 'bg-red-400',
    };
    return dots[status] ?? 'bg-gray-400';
  }
}
