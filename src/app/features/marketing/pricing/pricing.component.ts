import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-screen bg-gray-50">
      <nav class="flex items-center justify-between bg-white px-8 py-4 border-b border-gray-100">
        <a routerLink="/" class="text-xl font-bold text-blue-600">Pactly</a>
        <a routerLink="/login" class="text-sm text-gray-600 hover:text-gray-900">Sign In</a>
      </nav>
      <div class="mx-auto max-w-6xl px-8 py-16">
        <h1 class="mb-12 text-center text-4xl font-bold text-gray-900">Simple, transparent pricing</h1>
        <div class="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          @for (tier of tiers; track tier.name) {
            <div class="rounded-lg border bg-white p-6 shadow-sm" [class]="tier.popular ? 'border-blue-600 ring-2 ring-blue-600' : 'border-gray-200'">
              @if (tier.popular) {
                <span class="mb-4 inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800">Most Popular</span>
              }
              <h3 class="text-lg font-semibold text-gray-900">{{ tier.name }}</h3>
              <p class="mt-2 text-3xl font-bold text-gray-900">{{ tier.price }}</p>
              <p class="text-sm text-gray-500">{{ tier.period }}</p>
              <ul class="mt-6 space-y-3">
                @for (f of tier.features; track f) {
                  <li class="flex items-start gap-2 text-sm text-gray-600">
                    <span class="mt-0.5 text-green-500">&#10003;</span>{{ f }}
                  </li>
                }
              </ul>
              <a [routerLink]="tier.cta === 'Contact Sales' ? null : '/signup'" class="mt-6 block w-full rounded-lg px-4 py-2 text-center text-sm font-medium" [class]="tier.popular ? 'bg-blue-600 text-white hover:bg-blue-700' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'">{{ tier.cta }}</a>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class PricingComponent {
  tiers = [
    { name: 'Essentials', price: '$99', period: '/user/mo', popular: false, cta: 'Start Trial', features: ['3 Smart Templates', '10 AI Reviews/mo', '10 E-Sign/mo', 'Magic Link Negotiation'] },
    { name: 'Growth', price: '$139', period: '/user/mo', popular: true, cta: 'Start Trial', features: ['12 Smart Templates', '50 AI Reviews/mo', '50 E-Sign/mo', 'Playbooks & Workflows', 'CRM Integrations', 'Audit Log'] },
    { name: 'Ultimate', price: '$179', period: '/user/mo', popular: false, cta: 'Start Trial', features: ['30 Smart Templates', '100 AI Reviews/mo', '100 E-Sign/mo', 'SSO/SAML', 'API Access', 'Data Residency'] },
    { name: 'Enterprise', price: 'Custom', period: '', popular: false, cta: 'Contact Sales', features: ['Unlimited Everything', 'White-Label Branding', 'Dedicated Support', '99.99% SLA'] },
  ];
}
