import { Component, input, computed } from '@angular/core';
import type { RiskLevel } from '../../../shared/models/review.model';

@Component({
  selector: 'app-risk-badge',
  standalone: true,
  template: `
    <span
      class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase"
      [class]="colorClasses()"
    >
      {{ risk() }}
    </span>
  `,
})
export class RiskBadgeComponent {
  risk = input.required<RiskLevel>();

  private readonly colorMap: Record<RiskLevel, string> = {
    low: 'bg-green-100 text-green-800',
    medium: 'bg-yellow-100 text-yellow-800',
    high: 'bg-orange-100 text-orange-800',
    critical: 'bg-red-100 text-red-800',
  };

  colorClasses = computed(() => this.colorMap[this.risk()] ?? 'bg-gray-100 text-gray-800');
}
