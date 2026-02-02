import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium" [class]="colorClasses()">
      {{ status() }}
    </span>
  `,
})
export class StatusBadgeComponent {
  status = input.required<string>();

  private readonly colorMap: Record<string, string> = {
    active: 'bg-green-100 text-green-800',
    completed: 'bg-green-100 text-green-800',
    signed: 'bg-green-100 text-green-800',
    draft: 'bg-gray-100 text-gray-800',
    pending: 'bg-yellow-100 text-yellow-800',
    in_progress: 'bg-blue-100 text-blue-800',
    negotiation: 'bg-blue-100 text-blue-800',
    internal_review: 'bg-indigo-100 text-indigo-800',
    approval: 'bg-purple-100 text-purple-800',
    signing: 'bg-cyan-100 text-cyan-800',
    expired: 'bg-red-100 text-red-800',
    terminated: 'bg-red-100 text-red-800',
    overdue: 'bg-red-100 text-red-800',
    closed: 'bg-gray-100 text-gray-800',
    archived: 'bg-gray-100 text-gray-800',
  };

  colorClasses = computed(() => this.colorMap[this.status()] ?? 'bg-gray-100 text-gray-800');
}
