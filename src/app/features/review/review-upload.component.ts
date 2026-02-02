import { Component, inject, signal, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { FileUploadComponent } from '../../shared/components/file-upload.component';
import { ReviewStore, PlaybookEntity } from './stores/review.store';

@Component({
  selector: 'app-review-upload',
  standalone: true,
  imports: [FileUploadComponent],
  template: `
    <div class="mx-auto max-w-3xl px-6 py-8">
      <h1 class="text-2xl font-bold text-gray-900">AI Contract Review</h1>
      <p class="mt-1 text-sm text-gray-500">
        Upload a contract for AI-powered risk analysis and clause review.
      </p>

      @if (!processing()) {
        <!-- File upload -->
        <div class="mt-8">
          <h2 class="text-sm font-medium text-gray-700 mb-3">Contract Document</h2>
          <app-file-upload
            [acceptedTypes]="['pdf', 'docx']"
            [maxSizeMb]="50"
            (fileSelected)="onFileSelected($event)"
          />
        </div>

        <!-- Playbook selection -->
        <div class="mt-6">
          <label for="playbook" class="block text-sm font-medium text-gray-700 mb-1">
            Review Playbook (optional)
          </label>
          <select
            id="playbook"
            class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            (change)="onPlaybookChange($event)"
          >
            <option value="">No playbook — general review</option>
            @for (pb of playbooks(); track pb.id) {
              <option [value]="pb.id">{{ pb.name }} ({{ pb.contractType }})</option>
            }
          </select>
          <p class="mt-1 text-xs text-gray-400">
            Playbooks apply your team's standard positions and red flags to the review.
          </p>
        </div>

        <!-- Start review -->
        <div class="mt-8 flex items-center gap-4">
          <button
            (click)="startReview()"
            [disabled]="!selectedFile()"
            class="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Start AI Review
          </button>
          @if (error()) {
            <p class="text-sm text-red-600">{{ error() }}</p>
          }
        </div>
      } @else {
        <!-- Processing state -->
        <div class="mt-16 flex flex-col items-center justify-center">
          <div class="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600"></div>
          <p class="mt-4 text-lg font-medium text-gray-700">Analyzing contract...</p>
          <p class="mt-1 text-sm text-gray-500">
            AI is reviewing clauses, assessing risks, and generating suggestions.
          </p>
        </div>
      }
    </div>
  `,
})
export class ReviewUploadComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly reviewStore = inject(ReviewStore);

  selectedFile = signal<File | null>(null);
  selectedPlaybookId = signal('');
  processing = this.reviewStore.processing;
  error = this.reviewStore.error;

  playbooks = this.reviewStore.playbooks;

  // Route params from contract detail navigation
  private contractId = '';
  private projectId = '';
  private versionId = '';

  ngOnInit() {
    const params = this.route.snapshot.queryParams;
    this.contractId = params['contractId'] ?? '';
    this.projectId = params['projectId'] ?? '';
    this.versionId = params['versionId'] ?? '';
    this.reviewStore.loadPlaybooks();
  }

  onFileSelected(file: File) {
    this.selectedFile.set(file);
    this.reviewStore.clearError();
  }

  onPlaybookChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.selectedPlaybookId.set(select.value);
  }

  async startReview() {
    if (!this.contractId || !this.projectId || !this.versionId) {
      return;
    }
    const reviewId = await this.reviewStore.startReview(
      this.contractId,
      this.projectId,
      this.versionId,
      this.selectedPlaybookId() || undefined,
    );
    if (reviewId) {
      this.router.navigate(['/review', 'results'], {
        queryParams: {
          contractId: this.contractId,
          projectId: this.projectId,
          reviewId,
        },
      });
    }
  }
}
