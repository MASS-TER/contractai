import { Component, input, output } from '@angular/core';
import { ModalComponent } from './modal.component';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [ModalComponent],
  template: `
    <app-modal [title]="title()" (closed)="cancelled.emit()">
      <p class="text-gray-600 mb-6">{{ message() }}</p>
      <div class="flex justify-end gap-3">
        <button (click)="cancelled.emit()" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
        <button (click)="confirmed.emit()" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">{{ confirmText() }}</button>
      </div>
    </app-modal>
  `,
})
export class ConfirmDialogComponent {
  title = input<string>('Confirm');
  message = input<string>('Are you sure?');
  confirmText = input<string>('Confirm');
  confirmed = output<void>();
  cancelled = output<void>();
}
