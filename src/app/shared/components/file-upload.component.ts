import { Component, computed, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-file-upload',
  standalone: true,
  template: `
    <div
      class="flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors"
      [class]="isDragging() ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50 hover:border-gray-400'"
      (dragover)="onDragOver($event)"
      (dragleave)="isDragging.set(false)"
      (drop)="onDrop($event)"
    >
      <svg class="mb-3 h-10 w-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
      </svg>
      <p class="mb-1 text-sm text-gray-600">
        <span class="font-medium text-blue-600">Click to upload</span> or drag and drop
      </p>
      <p class="text-xs text-gray-500">{{ acceptedTypes().join(', ').toUpperCase() }} (max {{ maxSizeMb() }}MB)</p>
      <input
        #fileInput
        type="file"
        class="hidden"
        [accept]="acceptAttribute()"
        (change)="onFileSelected($event)"
      />
      <button
        (click)="fileInput.click()"
        class="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Select File
      </button>
      @if (selectedFile()) {
        <div class="mt-3 flex items-center gap-2 text-sm text-gray-700">
          <span>{{ selectedFile()!.name }}</span>
          <span class="text-gray-400">({{ (selectedFile()!.size / 1024 / 1024).toFixed(2) }}MB)</span>
        </div>
      }
      @if (errorMessage()) {
        <p class="mt-2 text-sm text-red-600">{{ errorMessage() }}</p>
      }
    </div>
  `,
})
export class FileUploadComponent {
  acceptedTypes = input<string[]>(['pdf', 'docx']);
  maxSizeMb = input<number>(50);

  acceptAttribute = computed(() => this.acceptedTypes().map(t => '.' + t).join(','));
  fileSelected = output<File>();

  isDragging = signal(false);
  selectedFile = signal<File | null>(null);
  errorMessage = signal('');

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) this.validateAndEmit(file);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.validateAndEmit(file);
  }

  private validateAndEmit(file: File) {
    this.errorMessage.set('');
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!this.acceptedTypes().includes(ext)) {
      this.errorMessage.set('Invalid file type. Accepted: ' + this.acceptedTypes().join(', '));
      return;
    }
    if (file.size > this.maxSizeMb() * 1024 * 1024) {
      this.errorMessage.set('File too large. Maximum: ' + this.maxSizeMb() + 'MB');
      return;
    }
    this.selectedFile.set(file);
    this.fileSelected.emit(file);
  }
}
