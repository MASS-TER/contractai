import { Component, input } from '@angular/core';

@Component({
  selector: 'app-pdf-viewer',
  standalone: true,
  template: `
    <div class="flex h-full items-center justify-center rounded-lg border border-gray-200 bg-gray-50 p-8">
      <div class="text-center">
        <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
        <p class="mt-2 text-sm text-gray-600">PDF Viewer</p>
        @if (src()) {
          <a [href]="src()" target="_blank" class="mt-2 inline-block text-sm text-blue-600 hover:text-blue-800">Open PDF</a>
        }
      </div>
    </div>
  `,
})
export class PdfViewerComponent {
  src = input<string>('');
}
