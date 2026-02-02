import { Component, inject, OnInit, signal, SecurityContext } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Functions, httpsCallable } from '@angular/fire/functions';

@Component({
  selector: 'app-redline-viewer',
  standalone: true,
  imports: [],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Redline Comparison</h1>
          <p class="text-sm text-gray-500 mt-1">Compare two versions of a contract</p>
        </div>
        <div class="flex items-center gap-3">
          <div class="flex items-center gap-2 text-xs">
            <span class="inline-flex items-center gap-1"><span class="inline-block h-3 w-3 rounded bg-red-100 border border-red-300"></span> Removed</span>
            <span class="inline-flex items-center gap-1"><span class="inline-block h-3 w-3 rounded bg-green-100 border border-green-300"></span> Added</span>
          </div>
        </div>
      </div>

      <!-- Version selectors -->
      <div class="flex gap-4">
        <div class="flex-1">
          <label class="block text-sm font-medium text-gray-700 mb-1">Version A (Original)</label>
          <select (change)="onVersionAChange($event)" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
            <option value="">Select version...</option>
            @for (v of versions(); track v.id) {
              <option [value]="v.id">{{ v.label }}</option>
            }
          </select>
        </div>
        <div class="flex-1">
          <label class="block text-sm font-medium text-gray-700 mb-1">Version B (Revised)</label>
          <select (change)="onVersionBChange($event)" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
            <option value="">Select version...</option>
            @for (v of versions(); track v.id) {
              <option [value]="v.id">{{ v.label }}</option>
            }
          </select>
        </div>
        <div class="flex items-end">
          <button
            (click)="compare()"
            [disabled]="!versionA() || !versionB() || loading()"
            class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >Compare</button>
        </div>
      </div>

      @if (loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      }

      @if (sanitizedDiffHtml()) {
        <div class="rounded-lg border border-gray-200 bg-white p-6">
          <div class="prose prose-sm max-w-none" [innerHTML]="sanitizedDiffHtml()"></div>
        </div>

        @if (stats()) {
          <div class="flex gap-4 text-xs text-gray-500">
            <span class="text-red-600">{{ stats()!.removed }} removed</span>
            <span class="text-green-600">{{ stats()!.added }} added</span>
            <span>{{ stats()!.unchanged }} unchanged</span>
          </div>
        }
      }
    </div>
  `,
})
export class RedlineViewerComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private functions = inject(Functions);
  private sanitizer = inject(DomSanitizer);

  versions = signal<{ id: string; label: string }[]>([]);
  versionA = signal('');
  versionB = signal('');
  diffHtml = signal('');
  sanitizedDiffHtml = signal<SafeHtml>('');
  loading = signal(false);
  stats = signal<{ added: number; removed: number; unchanged: number } | null>(null);

  ngOnInit() {
    // Populate mock versions from route params
    const contractId = this.route.snapshot.queryParamMap.get('contractId');
    if (contractId) {
      this.versions.set([
        { id: 'v1', label: 'Version 1 (Original)' },
        { id: 'v2', label: 'Version 2 (Draft)' },
        { id: 'v3', label: 'Version 3 (Negotiated)' },
      ]);
    }
  }

  onVersionAChange(event: Event) {
    this.versionA.set((event.target as HTMLSelectElement).value);
  }

  onVersionBChange(event: Event) {
    this.versionB.set((event.target as HTMLSelectElement).value);
  }

  async compare() {
    if (!this.versionA() || !this.versionB()) return;
    this.loading.set(true);
    try {
      const callable = httpsCallable<
        { versionA: string; versionB: string; contractId: string },
        { html: string; stats: { added: number; removed: number; unchanged: number } }
      >(this.functions, 'compareVersions');

      const contractId = this.route.snapshot.queryParamMap.get('contractId') ?? '';
      const result = await callable({
        versionA: this.versionA(),
        versionB: this.versionB(),
        contractId,
      });
      this.diffHtml.set(result.data.html);
      // Sanitize HTML to prevent XSS — only allow safe tags/attributes
      const sanitized = this.sanitizer.sanitize(SecurityContext.HTML, result.data.html) ?? '';
      this.sanitizedDiffHtml.set(this.sanitizer.bypassSecurityTrustHtml(sanitized));
      this.stats.set(result.data.stats);
    } catch {
      this.sanitizedDiffHtml.set('<p class="text-red-600">Failed to generate comparison.</p>');
    } finally {
      this.loading.set(false);
    }
  }
}
