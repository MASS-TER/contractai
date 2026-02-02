import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-sso-config',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="space-y-6">
      <p class="text-sm text-gray-500">Configure Single Sign-On for your organization.</p>

      @if (!planAllowed()) {
        <div class="rounded-md bg-amber-50 border border-amber-200 p-4 text-sm text-amber-700">
          SSO is available on Ultimate and Enterprise plans. Please upgrade to enable this feature.
        </div>
      } @else {
        <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
          @if (ssoEnabled()) {
            <div class="flex items-center gap-2 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
              SSO is enabled. Provider ID: {{ providerId() }}
            </div>
          }

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Provider Type</label>
            <select [(ngModel)]="providerType" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
              <option value="saml">SAML</option>
              <option value="oidc">OIDC</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Entity ID / Issuer URL</label>
            <input [(ngModel)]="entityId" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="https://idp.example.com/..." />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">SSO URL</label>
            <input [(ngModel)]="ssoUrl" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="https://idp.example.com/sso" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">X.509 Certificate</label>
            <textarea [(ngModel)]="certificate" rows="4" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono" placeholder="-----BEGIN CERTIFICATE-----"></textarea>
          </div>

          <button
            (click)="saveSso()"
            [disabled]="saving()"
            class="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >{{ saving() ? 'Saving...' : ssoEnabled() ? 'Update Configuration' : 'Enable SSO' }}</button>
        </div>
      }
    </div>
  `,
})
export class SsoConfigComponent implements OnInit {
  private firestore = inject(Firestore);
  private functions = inject(Functions);
  private authService = inject(AuthService);

  planAllowed = signal(false);
  ssoEnabled = signal(false);
  providerId = signal('');
  saving = signal(false);

  providerType = 'saml';
  entityId = '';
  ssoUrl = '';
  certificate = '';

  async ngOnInit() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    const orgDoc = await getDoc(doc(this.firestore, 'organizations', orgId));
    const data = orgDoc.data();
    const plan = data?.['plan'] ?? 'free';
    this.planAllowed.set(['ultimate', 'enterprise'].includes(plan));

    const sso = data?.['settings']?.['sso'];
    if (sso?.enabled) {
      this.ssoEnabled.set(true);
      this.providerId.set(sso.providerId ?? '');
      this.providerType = sso.providerType ?? 'saml';
      this.entityId = sso.entityId ?? '';
      this.ssoUrl = sso.ssoUrl ?? '';
    }
  }

  async saveSso() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    this.saving.set(true);
    try {
      const callable = httpsCallable<any, { providerId: string }>(this.functions, 'configureSsoProvider');
      const result = await callable({
        orgId,
        providerType: this.providerType,
        entityId: this.entityId,
        ssoUrl: this.ssoUrl,
        certificate: this.certificate,
      });
      this.ssoEnabled.set(true);
      this.providerId.set(result.data.providerId);
    } finally {
      this.saving.set(false);
    }
  }
}
