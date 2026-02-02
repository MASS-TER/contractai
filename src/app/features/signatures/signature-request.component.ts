import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SignaturesStore } from './stores/signatures.store';
import { SignatureProvider } from '../../shared/models/signature.model';

@Component({
  selector: 'app-signature-request',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="p-6 max-w-3xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900">Send for Signature</h1>
        <a routerLink="/signatures" class="text-sm text-gray-500 hover:text-gray-700">Back to Tracker</a>
      </div>

      @if (store.error()) {
        <div class="rounded-md bg-red-50 p-4 text-sm text-red-700">{{ store.error() }}</div>
      }

      <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Project ID</label>
            <input [(ngModel)]="projectId" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Contract ID</label>
            <input [(ngModel)]="contractId" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Provider</label>
          <div class="flex gap-4">
            <label class="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-3 cursor-pointer hover:bg-gray-50"
              [class.border-indigo-600]="provider === 'docusign'" [class.bg-indigo-50]="provider === 'docusign'">
              <input type="radio" [(ngModel)]="provider" value="docusign" class="text-indigo-600" />
              <span class="text-sm font-medium">DocuSign</span>
            </label>
            <label class="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-3 cursor-pointer hover:bg-gray-50"
              [class.border-indigo-600]="provider === 'adobesign'" [class.bg-indigo-50]="provider === 'adobesign'">
              <input type="radio" [(ngModel)]="provider" value="adobesign" class="text-indigo-600" />
              <span class="text-sm font-medium">Adobe Sign</span>
            </label>
          </div>
        </div>

        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-gray-900">Signers</h3>
            <button (click)="addSigner()" class="rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200">+ Add Signer</button>
          </div>
          @for (signer of signers; track $index; let i = $index) {
            <div class="flex gap-3 items-center">
              <div class="flex-1">
                <input [(ngModel)]="signer.name" placeholder="Full name" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div class="flex-1">
                <input [(ngModel)]="signer.email" placeholder="Email address" type="email" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <button (click)="signers.splice(i, 1)" class="text-xs text-red-600 hover:text-red-800">Remove</button>
            </div>
          }
        </div>
      </div>

      <div class="flex justify-end gap-3">
        <a routerLink="/signatures" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</a>
        <button
          (click)="send()"
          [disabled]="store.sending()"
          class="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {{ store.sending() ? 'Sending...' : 'Send for Signature' }}
        </button>
      </div>
    </div>
  `,
})
export class SignatureRequestComponent {
  readonly store = inject(SignaturesStore);
  private router = inject(Router);

  projectId = '';
  contractId = '';
  provider: SignatureProvider = 'docusign';
  signers: { name: string; email: string }[] = [{ name: '', email: '' }];

  addSigner() {
    this.signers.push({ name: '', email: '' });
  }

  async send() {
    if (!this.projectId || !this.contractId || this.signers.length === 0) return;
    const result = await this.store.sendForSignature({
      contractId: this.contractId,
      projectId: this.projectId,
      provider: this.provider,
      signers: this.signers.filter((s) => s.email),
    });
    if (result) {
      this.router.navigate(['/signatures']);
    }
  }
}
