import { Component, inject, OnInit, signal } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { AuthService } from '../../core/auth/auth.service';

interface PlanInfo {
  name: string;
  price: string;
  features: string[];
  current: boolean;
}

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [],
  template: `
    <div class="space-y-6">
      <p class="text-sm text-gray-500">Manage your subscription and billing.</p>

      <!-- Current Plan -->
      <div class="rounded-lg border border-indigo-200 bg-indigo-50 p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-indigo-600 uppercase">Current Plan</p>
            <p class="text-xl font-bold text-gray-900 mt-1">{{ currentPlan() }}</p>
          </div>
          <span [class]="'rounded-full px-3 py-1 text-xs font-medium ' + (billingStatus() === 'active' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700')">
            {{ billingStatus() }}
          </span>
        </div>
        @if (usage()) {
          <div class="mt-4 grid grid-cols-3 gap-4">
            <div>
              <p class="text-xs text-gray-500">AI Reviews</p>
              <p class="text-sm font-medium text-gray-900">{{ usage()!.aiReviews }} used</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">E-Signatures</p>
              <p class="text-sm font-medium text-gray-900">{{ usage()!.eSignatures }} used</p>
            </div>
            <div>
              <p class="text-xs text-gray-500">Members</p>
              <p class="text-sm font-medium text-gray-900">{{ usage()!.members }} active</p>
            </div>
          </div>
        }
        <div class="mt-4 flex gap-3">
          <button (click)="manageBilling()" class="rounded-md bg-white border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Manage Billing
          </button>
        </div>
      </div>

      <!-- Plans -->
      <h3 class="text-sm font-semibold text-gray-900">Available Plans</h3>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        @for (plan of plans; track plan.name) {
          <div [class]="'rounded-lg border p-5 ' + (plan.name.toLowerCase() === currentPlan().toLowerCase() ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200 bg-white')">
            <h4 class="text-sm font-bold text-gray-900">{{ plan.name }}</h4>
            <p class="mt-1 text-2xl font-bold text-gray-900">{{ plan.price }}</p>
            <ul class="mt-3 space-y-1">
              @for (feat of plan.features; track feat) {
                <li class="flex items-center gap-2 text-xs text-gray-600">
                  <svg class="h-3.5 w-3.5 text-green-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                  {{ feat }}
                </li>
              }
            </ul>
            @if (plan.name.toLowerCase() !== currentPlan().toLowerCase()) {
              <button
                (click)="upgradeTo(plan.name.toLowerCase())"
                [disabled]="upgrading()"
                class="mt-4 w-full rounded-md bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >Upgrade</button>
            } @else {
              <div class="mt-4 w-full rounded-md bg-gray-100 px-4 py-2 text-center text-xs font-medium text-gray-500">Current Plan</div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class BillingComponent implements OnInit {
  private functions = inject(Functions);
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  currentPlan = signal('free');
  billingStatus = signal('inactive');
  usage = signal<{ aiReviews: number; eSignatures: number; members: number } | null>(null);
  upgrading = signal(false);

  plans: PlanInfo[] = [
    {
      name: 'Essentials',
      price: '$49/mo',
      features: ['50 AI Reviews/mo', '20 E-Signatures/mo', '5 Team Members', 'Email Support'],
      current: false,
    },
    {
      name: 'Growth',
      price: '$149/mo',
      features: ['200 AI Reviews/mo', '100 E-Signatures/mo', '25 Team Members', 'Audit Log', 'Priority Support'],
      current: false,
    },
    {
      name: 'Ultimate',
      price: '$399/mo',
      features: ['Unlimited AI Reviews', 'Unlimited E-Signatures', 'Unlimited Members', 'SSO/SAML', 'Custom Branding', 'Dedicated Support'],
      current: false,
    },
  ];

  async ngOnInit() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    const orgDoc = await getDoc(doc(this.firestore, 'organizations', orgId));
    const data = orgDoc.data();
    if (data) {
      this.currentPlan.set(data['plan'] ?? 'free');
      this.billingStatus.set(data['billingStatus'] ?? 'inactive');
      this.usage.set(data['usage'] ?? null);
    }
  }

  async upgradeTo(plan: string) {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    this.upgrading.set(true);
    try {
      const callable = httpsCallable<any, { url: string }>(this.functions, 'createCheckoutSession');
      const result = await callable({ orgId, plan, seats: 1 });
      if (result.data.url) {
        window.location.href = result.data.url;
      }
    } finally {
      this.upgrading.set(false);
    }
  }

  async manageBilling() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    try {
      const callable = httpsCallable<any, { url: string }>(this.functions, 'createPortalSession');
      const result = await callable({ orgId });
      if (result.data.url) {
        window.location.href = result.data.url;
      }
    } catch (err) {
      console.error('Failed to open billing portal:', err);
    }
  }
}
