import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-negotiate-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-6">
      <h1 class="text-2xl font-bold text-gray-900">Contract Negotiation</h1>
      <p class="mt-2 text-sm text-gray-600">Negotiation view will be implemented in a follow-up story.</p>
    </div>
  `,
})
export class NegotiateViewComponent {}
