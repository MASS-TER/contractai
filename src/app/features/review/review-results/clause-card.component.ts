import { Component, input, output, signal } from '@angular/core';
import { AiBadgeComponent } from '../../../shared/components/ai-badge.component';
import { RiskBadgeComponent } from './risk-badge.component';
import { SourceAnchorComponent } from './source-anchor.component';
import type { ClauseAnalysis } from '../../../shared/models/review.model';

@Component({
  selector: 'app-clause-card',
  standalone: true,
  imports: [AiBadgeComponent, RiskBadgeComponent, SourceAnchorComponent],
  template: `
    <div class="rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-sm">
      <!-- Collapsed header (always visible) -->
      <button
        class="flex w-full items-center justify-between px-4 py-3 text-left"
        (click)="expanded.set(!expanded())"
      >
        <div class="flex items-center gap-3 min-w-0">
          <app-risk-badge [risk]="clause().risk" />
          <span class="text-sm font-medium text-gray-900 truncate">{{ clause().type }}</span>
          <span class="text-xs text-gray-400 truncate hidden sm:inline">{{ clause().text }}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          @if (clause().pageNumber) {
            <app-source-anchor
              [pageNumber]="clause().pageNumber!"
              (clicked)="anchorClicked.emit($event)"
            />
          }
          <svg
            class="h-4 w-4 text-gray-400 transition-transform"
            [class.rotate-180]="expanded()"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
          </svg>
        </div>
      </button>

      <!-- Expanded content -->
      @if (expanded()) {
        <div class="border-t border-gray-100 px-4 py-4 space-y-4">
          <!-- Verbatim clause -->
          <div>
            <h4 class="text-xs font-semibold text-gray-500 uppercase mb-1">Verbatim Clause</h4>
            <p class="text-sm text-gray-700 italic bg-gray-50 rounded p-3 leading-relaxed">
              "{{ clause().verbatimClause }}"
            </p>
          </div>

          <!-- Playbook position -->
          @if (clause().playbookPosition) {
            <div>
              <h4 class="text-xs font-semibold text-gray-500 uppercase mb-1">Playbook Position</h4>
              <p class="text-sm text-gray-700">{{ clause().playbookPosition }}</p>
            </div>
          }

          <!-- Issues -->
          @if (clause().issues.length) {
            <div>
              <h4 class="text-xs font-semibold text-gray-500 uppercase mb-1">
                Issues ({{ clause().issues.length }})
              </h4>
              <ul class="space-y-1">
                @for (issue of clause().issues; track $index) {
                  <li class="flex items-start gap-2 text-sm text-gray-600">
                    <span class="text-red-400 shrink-0 mt-0.5">&#x2022;</span>
                    {{ issue }}
                  </li>
                }
              </ul>
            </div>
          }

          <!-- Suggestions -->
          @if (clause().suggestions.length) {
            <div>
              <h4 class="text-xs font-semibold text-gray-500 uppercase mb-1">
                Suggestions ({{ clause().suggestions.length }})
              </h4>
              <ul class="space-y-1">
                @for (sug of clause().suggestions; track $index) {
                  <li class="flex items-start gap-2 text-sm text-gray-600">
                    <span class="text-blue-400 shrink-0 mt-0.5">&#x25B8;</span>
                    {{ sug }}
                  </li>
                }
              </ul>
            </div>
          }

          <div class="flex items-center justify-between pt-2 border-t border-gray-100">
            <app-ai-badge />
            @if (clause().pageNumber) {
              <app-source-anchor
                [pageNumber]="clause().pageNumber!"
                (clicked)="anchorClicked.emit($event)"
              />
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class ClauseCardComponent {
  clause = input.required<ClauseAnalysis>();
  anchorClicked = output<number>();
  expanded = signal(false);
}
