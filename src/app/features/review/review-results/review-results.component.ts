import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DatePipe } from '@angular/common';
import { AiBadgeComponent } from '../../../shared/components/ai-badge.component';
import { ReviewStore } from '../stores/review.store';
import { ClauseCardComponent } from './clause-card.component';
import { RiskBadgeComponent } from './risk-badge.component';
import { ClauseAnalysis } from '../../../shared/models/review.model';

@Component({
  selector: 'app-review-results',
  standalone: true,
  imports: [AiBadgeComponent, ClauseCardComponent, RiskBadgeComponent, DatePipe],
  template: `
    <div class="flex h-[calc(100vh-4rem)]">
      <!-- Left panel: PDF viewer placeholder -->
      <div
        class="flex-1 border-r border-gray-200 bg-gray-100 overflow-auto"
        [style.flex-basis]="leftWidth() + '%'"
      >
        <div class="flex items-center justify-center h-full text-gray-400 text-sm">
          PDF Viewer — contract document
        </div>
      </div>

      <!-- Resize handle -->
      <div
        class="w-1 cursor-col-resize bg-gray-300 hover:bg-blue-400 transition-colors shrink-0"
        (mousedown)="startResize($event)"
      ></div>

      <!-- Right panel: Review results -->
      <div class="flex-1 overflow-auto" [style.flex-basis]="(100 - leftWidth()) + '%'">
        @if (loading()) {
          <div class="flex items-center justify-center h-full">
            <div class="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600"></div>
          </div>
        } @else if (review()) {
          <div class="p-6 space-y-6">
            <!-- Header -->
            <div class="flex items-center justify-between">
              <div>
                <div class="flex items-center gap-3">
                  <h1 class="text-xl font-bold text-gray-900">Review Results</h1>
                  <app-ai-badge />
                </div>
                <p class="mt-1 text-xs text-gray-500">
                  {{ review()!.aiModel }} &middot; {{ review()!.createdAt | date }}
                </p>
              </div>
              <div class="flex items-center gap-3">
                <app-risk-badge [risk]="review()!.results!.overallRisk" />
                <span class="text-2xl font-bold" [class]="scoreColor()">
                  {{ review()!.results!.riskScore }}
                </span>
              </div>
            </div>

            <!-- Summary -->
            <section>
              <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Summary</h2>
              <p class="text-sm text-gray-600 leading-relaxed">{{ review()!.results!.summary }}</p>
            </section>

            <!-- Key terms -->
            @if (review()!.results!.keyTerms.length) {
              <section>
                <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Key Terms</h2>
                <div class="grid grid-cols-2 gap-2">
                  @for (kt of review()!.results!.keyTerms; track $index) {
                    <div class="rounded-lg border border-gray-200 px-3 py-2 text-sm">
                      <span class="font-medium text-gray-800">{{ kt.term }}</span>
                      <span class="text-gray-500 ml-1">{{ kt.value }}</span>
                    </div>
                  }
                </div>
              </section>
            }

            <!-- Missing clauses -->
            @if (review()!.results!.missingClauses.length) {
              <section>
                <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Missing Clauses</h2>
                <ul class="space-y-1">
                  @for (mc of review()!.results!.missingClauses; track $index) {
                    <li class="flex items-start gap-2 text-sm text-gray-600">
                      <span class="text-orange-500 shrink-0">&#9888;</span>
                      {{ mc }}
                    </li>
                  }
                </ul>
              </section>
            }

            <!-- Conflicts -->
            @if (review()!.results!.conflicts.length) {
              <section>
                <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Conflicts</h2>
                <div class="space-y-2">
                  @for (c of review()!.results!.conflicts; track $index) {
                    <div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm">
                      <p class="font-medium text-red-800">{{ c.clause }} vs {{ c.conflictsWith }}</p>
                      <p class="text-red-600 mt-1">{{ c.details }}</p>
                    </div>
                  }
                </div>
              </section>
            }

            <!-- Clauses -->
            <section>
              <div class="flex items-center justify-between mb-3">
                <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                  Clause Analysis ({{ sortedClauses().length }})
                </h2>
                <button
                  (click)="toggleSortOrder()"
                  class="text-xs text-blue-600 hover:text-blue-800"
                >
                  Sort: {{ sortHighRiskFirst() ? 'Highest risk first' : 'Document order' }}
                </button>
              </div>
              <div class="space-y-3">
                @for (clause of sortedClauses(); track $index) {
                  <app-clause-card
                    [clause]="clause"
                    (anchorClicked)="scrollToPage($event)"
                  />
                }
              </div>
            </section>
          </div>
        }
      </div>
    </div>
  `,
})
export class ReviewResultsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly reviewStore = inject(ReviewStore);

  review = this.reviewStore.currentReview;
  loading = this.reviewStore.loading;
  leftWidth = signal(50);
  sortHighRiskFirst = signal(true);

  private readonly riskOrder: Record<string, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };

  sortedClauses = signal<ClauseAnalysis[]>([]);

  ngOnInit() {
    const params = this.route.snapshot.queryParams;
    const projectId = params['projectId'] ?? '';
    const contractId = params['contractId'] ?? '';
    const reviewId = params['reviewId'] ?? '';
    if (projectId && contractId && reviewId) {
      this.reviewStore.loadReview(projectId, contractId, reviewId).then(() => {
        this.updateSortedClauses();
      });
    }
  }

  scoreColor(): string {
    const score = this.review()?.results?.riskScore ?? 0;
    if (score >= 75) return 'text-red-600';
    if (score >= 50) return 'text-orange-500';
    if (score >= 25) return 'text-yellow-600';
    return 'text-green-600';
  }

  toggleSortOrder() {
    this.sortHighRiskFirst.update((v) => !v);
    this.updateSortedClauses();
  }

  private updateSortedClauses() {
    const clauses = [...(this.review()?.results?.clauses ?? [])];
    if (this.sortHighRiskFirst()) {
      clauses.sort(
        (a, b) => (this.riskOrder[a.risk] ?? 4) - (this.riskOrder[b.risk] ?? 4),
      );
    }
    this.sortedClauses.set(clauses);
  }

  scrollToPage(pageNumber: number) {
    // Communicates with PDF viewer to scroll to page
    console.log('Scroll to page', pageNumber);
  }

  // Resizable split pane
  startResize(event: MouseEvent) {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = this.leftWidth();
    const container = (event.target as HTMLElement).parentElement!;
    const totalWidth = container.offsetWidth;

    const onMove = (e: MouseEvent) => {
      const delta = e.clientX - startX;
      const newPct = Math.min(80, Math.max(20, startWidth + (delta / totalWidth) * 100));
      this.leftWidth.set(Math.round(newPct));
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }
}
