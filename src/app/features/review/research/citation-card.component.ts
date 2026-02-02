import { Component, input } from '@angular/core';

export interface Citation {
  title: string;
  url: string;
}

@Component({
  selector: 'app-citation-card',
  standalone: true,
  template: `
    <a
      [href]="citation().url"
      target="_blank"
      rel="noopener noreferrer"
      class="flex items-start gap-3 rounded-lg border border-gray-200 p-3 hover:border-blue-300 hover:bg-blue-50 transition-colors"
    >
      <svg class="h-4 w-4 text-blue-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/>
      </svg>
      <div class="min-w-0">
        <p class="text-sm font-medium text-blue-700 truncate">{{ citation().title }}</p>
        <p class="text-xs text-gray-400 truncate">{{ citation().url }}</p>
      </div>
    </a>
  `,
})
export class CitationCardComponent {
  citation = input.required<Citation>();
}
