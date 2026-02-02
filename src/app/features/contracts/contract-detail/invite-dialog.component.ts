import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { ToastService } from '../../../shared/components/toast.service';
import { NegotiationPermission } from '../../../shared/models/negotiation.model';

@Component({
  selector: 'app-invite-dialog',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      (click)="close.emit()"
    >
      <div
        class="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        (click)="$event.stopPropagation()"
      >
        <h2 class="text-lg font-semibold text-gray-900">
          Invite to Negotiate
        </h2>
        <p class="mt-1 text-sm text-gray-500">
          Send a secure magic link to an external party.
        </p>

        <form (ngSubmit)="onSubmit()" class="mt-5 space-y-4">
          <div>
            <label for="guestEmail" class="block text-sm font-medium text-gray-700">
              Guest Email
            </label>
            <input
              id="guestEmail"
              type="email"
              required
              [(ngModel)]="guestEmail"
              name="guestEmail"
              placeholder="counterparty&#64;example.com"
              class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <fieldset>
            <legend class="block text-sm font-medium text-gray-700">
              Permissions
            </legend>
            <div class="mt-2 space-y-2">
              <label class="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  [checked]="true"
                  [disabled]="true"
                  class="h-4 w-4 rounded border-gray-300 text-blue-600"
                />
                View
              </label>
              <label class="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  [(ngModel)]="permComment"
                  name="permComment"
                  class="h-4 w-4 rounded border-gray-300 text-blue-600"
                />
                Comment
              </label>
              <label class="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  [(ngModel)]="permSuggest"
                  name="permSuggest"
                  class="h-4 w-4 rounded border-gray-300 text-blue-600"
                />
                Suggest Edit
              </label>
            </div>
          </fieldset>

          <div>
            <label for="expiry" class="block text-sm font-medium text-gray-700">
              Link Expiry
            </label>
            <select
              id="expiry"
              [(ngModel)]="expiryHours"
              name="expiryHours"
              class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            >
              <option [ngValue]="24">24 hours</option>
              <option [ngValue]="48">48 hours</option>
              <option [ngValue]="168">7 days</option>
              <option [ngValue]="720">30 days</option>
            </select>
          </div>

          <div class="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              (click)="close.emit()"
              class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              [disabled]="sending()"
              class="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              @if (sending()) {
                <svg
                  class="mr-2 h-4 w-4 animate-spin"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    class="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    stroke-width="4"
                  ></circle>
                  <path
                    class="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  ></path>
                </svg>
                Sending...
              } @else {
                Send Invitation
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class InviteDialogComponent {
  private readonly functions = inject(Functions);
  private readonly toast = inject(ToastService);

  contractId = input.required<string>();
  projectId = input.required<string>();
  orgId = input.required<string>();
  close = output<void>();

  guestEmail = '';
  permComment = false;
  permSuggest = false;
  expiryHours = 24;
  sending = signal(false);

  async onSubmit() {
    if (!this.guestEmail) return;

    const permissions: NegotiationPermission[] = ['view'];
    if (this.permComment) permissions.push('comment');
    if (this.permSuggest) permissions.push('suggest');

    this.sending.set(true);
    try {
      const generateLink = httpsCallable(this.functions, 'generateNegotiationLink');
      await generateLink({
        contractId: this.contractId(),
        projectId: this.projectId(),
        orgId: this.orgId(),
        guestEmail: this.guestEmail,
        permissions,
        expiryHours: this.expiryHours,
      });
      this.toast.success(`Invitation sent to ${this.guestEmail}`);
      this.close.emit();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send invitation';
      this.toast.error(message);
    } finally {
      this.sending.set(false);
    }
  }
}
