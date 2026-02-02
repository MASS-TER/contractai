import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { AiBadgeComponent } from '../../../shared/components/ai-badge.component';
import { CitationCardComponent, Citation } from './citation-card.component';

interface ResearchResult {
  finding: string;
  citations: Citation[];
  riskAssessment: string;
}

@Component({
  selector: 'app-research-panel',
  standalone: true,
  imports: [FormsModule, AiBadgeComponent, CitationCardComponent],
  template: `
    <div class="rounded-lg border border-gray-200 bg-white p-4 space-y-4">
      <div class="flex items-center gap-2">
        <h3 class="text-sm font-semibold text-gray-900">Validate Enforceability</h3>
        <app-ai-badge />
      </div>

      @if (!result()) {
        <!-- Input form -->
        <div class="space-y-3">
          <div>
            <label class="block text-xs text-gray-500 mb-1">Clause Text</label>
            <textarea
              [(ngModel)]="clauseText"
              name="clauseText"
              rows="3"
              class="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              [placeholder]="clauseInput()"
            ></textarea>
          </div>
          <div>
            <label class="block text-xs text-gray-500 mb-1">Jurisdiction</label>
            <select
              [(ngModel)]="jurisdiction"
              name="jurisdiction"
              class="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="US-Federal">US Federal</option>
              <option value="US-CA">California</option>
              <option value="US-NY">New York</option>
              <option value="US-DE">Delaware</option>
              <option value="US-TX">Texas</option>
              <option value="UK">United Kingdom</option>
              <option value="EU">European Union</option>
              <option value="CA">Canada</option>
              <option value="AU">Australia</option>
            </select>
          </div>
          <button
            (click)="validate()"
            [disabled]="loading() || !clauseText.trim()"
            class="w-full rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
          >
            @if (loading()) {
              <span class="flex items-center justify-center gap-2">
                <div class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                Researching...
              </span>
            } @else {
              Validate Enforceability
            }
          </button>
        </div>
      } @else {
        <!-- Results -->
        <div class="space-y-4">
          <section>
            <h4 class="text-xs font-semibold text-gray-500 uppercase mb-1">Finding</h4>
            <p class="text-sm text-gray-700 leading-relaxed">{{ result()!.finding }}</p>
          </section>

          <section>
            <h4 class="text-xs font-semibold text-gray-500 uppercase mb-1">Risk Assessment</h4>
            <p class="text-sm text-gray-700 leading-relaxed">{{ result()!.riskAssessment }}</p>
          </section>

          @if (result()!.citations.length) {
            <section>
              <h4 class="text-xs font-semibold text-gray-500 uppercase mb-2">
                Sources ({{ result()!.citations.length }})
              </h4>
              <div class="space-y-2">
                @for (cite of result()!.citations; track $index) {
                  <app-citation-card [citation]="cite" />
                }
              </div>
            </section>
          }

          <button
            (click)="reset()"
            class="text-sm text-blue-600 hover:text-blue-800"
          >
            &larr; Run another search
          </button>
        </div>
      }

      @if (error()) {
        <p class="text-sm text-red-600">{{ error() }}</p>
      }
    </div>
  `,
})
export class ResearchPanelComponent {
  private readonly functions = inject(Functions);

  clauseInput = input<string>('');
  contractType = input<string>('');

  clauseText = '';
  jurisdiction = 'US-Federal';
  loading = signal(false);
  result = signal<ResearchResult | null>(null);
  error = signal('');

  async validate() {
    const text = this.clauseText.trim() || this.clauseInput();
    if (!text) return;

    this.loading.set(true);
    this.error.set('');

    try {
      const callable = httpsCallable<
        { clauseText: string; jurisdiction: string; contractType: string },
        ResearchResult
      >(this.functions, 'validateClause');

      const res = await callable({
        clauseText: text,
        jurisdiction: this.jurisdiction,
        contractType: this.contractType(),
      });

      this.result.set(res.data);
    } catch (err: unknown) {
      this.error.set(err instanceof Error ? err.message : 'Research failed');
    } finally {
      this.loading.set(false);
    }
  }

  reset() {
    this.result.set(null);
    this.error.set('');
  }
}
