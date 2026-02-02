import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center" (click)="onBackdropClick($event)">
      <div class="fixed inset-0 bg-black/50"></div>
      <div class="relative z-10 w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-semibold text-gray-900">{{ title() }}</h2>
          <button (click)="closed.emit()" class="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>
        <ng-content />
      </div>
    </div>
  `,
})
export class ModalComponent {
  title = input<string>('');
  closed = output<void>();

  onBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('fixed')) {
      this.closed.emit();
    }
  }
}
