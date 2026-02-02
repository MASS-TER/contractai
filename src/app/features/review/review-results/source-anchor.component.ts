import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-source-anchor',
  standalone: true,
  template: `
    <button
      (click)="clicked.emit(pageNumber())"
      class="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 hover:underline"
      [title]="'Jump to page ' + pageNumber()"
    >
      <svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/>
      </svg>
      Page {{ pageNumber() }}
    </button>
  `,
})
export class SourceAnchorComponent {
  pageNumber = input.required<number>();
  clicked = output<number>();
}
