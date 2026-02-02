import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-screen bg-white">
      <nav class="flex items-center justify-between px-8 py-4 border-b border-gray-100">
        <span class="text-xl font-bold text-blue-600">Pactly</span>
        <div class="flex items-center gap-4">
          <a routerLink="/pricing" class="text-sm text-gray-600 hover:text-gray-900">Pricing</a>
          <a routerLink="/login" class="text-sm text-gray-600 hover:text-gray-900">Sign In</a>
          <a routerLink="/signup" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Start Free Trial</a>
        </div>
      </nav>
      <section class="mx-auto max-w-4xl px-8 py-24 text-center">
        <h1 class="text-5xl font-bold tracking-tight text-gray-900">Contract Management,<br/><span class="text-blue-600">Powered by AI</span></h1>
        <p class="mx-auto mt-6 max-w-2xl text-lg text-gray-600">Streamline your entire contract lifecycle with AI-powered review, Magic Link negotiation, and enterprise-grade workflows.</p>
        <div class="mt-8 flex justify-center gap-4">
          <a routerLink="/signup" class="rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700">Start Free Trial</a>
          <a routerLink="/pricing" class="rounded-lg border border-gray-300 px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50">View Pricing</a>
        </div>
      </section>
      <section class="mx-auto max-w-6xl px-8 py-16">
        <h2 class="mb-12 text-center text-3xl font-bold text-gray-900">Everything you need</h2>
        <div class="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          @for (f of features; track f.title) {
            <div class="rounded-lg border border-gray-200 p-6">
              <h3 class="text-lg font-semibold text-gray-900">{{ f.title }}</h3>
              <p class="mt-2 text-sm text-gray-600">{{ f.desc }}</p>
            </div>
          }
        </div>
      </section>
      <section class="bg-blue-600 py-16 text-center text-white">
        <h2 class="text-3xl font-bold">Ready to get started?</h2>
        <p class="mt-4 text-blue-100">Join thousands of legal teams using Pactly.</p>
        <a routerLink="/signup" class="mt-6 inline-block rounded-lg bg-white px-6 py-3 text-sm font-medium text-blue-600 hover:bg-blue-50">Start Free Trial</a>
      </section>
    </div>
  `,
})
export class LandingComponent {
  features = [
    { title: 'AI Contract Review', desc: 'Analyze contracts instantly with Gemini AI. Get risk scores, clause analysis, and suggestions.' },
    { title: 'Magic Link Negotiation', desc: 'Invite external parties to collaborate without accounts. Zero-friction negotiation.' },
    { title: 'Smart Templates', desc: 'Create reusable templates with variables and auto-generate contracts from intake forms.' },
    { title: 'Approval Workflows', desc: 'Build configurable workflows with conditional routing and multi-step approvals.' },
    { title: 'E-Signatures', desc: 'Send contracts for signing via DocuSign or Adobe Sign directly from the platform.' },
    { title: 'Analytics & Insights', desc: 'Track deal velocity, risk heatmaps, and build custom reports across your portfolio.' },
  ];
}
