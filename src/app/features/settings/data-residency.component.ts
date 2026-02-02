import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Firestore, doc, getDoc, updateDoc } from '@angular/fire/firestore';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-data-residency',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="space-y-6">
      <p class="text-sm text-gray-500">Configure data residency region for compliance requirements.</p>

      <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Data Residency Region</label>
          <div class="space-y-2">
            @for (region of regions; track region.value) {
              <label
                [class]="'flex items-center gap-3 rounded-lg border p-4 cursor-pointer hover:bg-gray-50 ' + (selectedRegion() === region.value ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200')"
              >
                <input type="radio" [value]="region.value" [(ngModel)]="selectedRegionInput" (ngModelChange)="selectedRegion.set($event)" class="text-indigo-600" />
                <div>
                  <p class="text-sm font-medium text-gray-900">{{ region.label }}</p>
                  <p class="text-xs text-gray-500">{{ region.description }}</p>
                </div>
              </label>
            }
          </div>
        </div>

        @if (currentRegion() && selectedRegion() !== currentRegion()) {
          <div class="rounded-md bg-amber-50 border border-amber-200 p-4 text-sm text-amber-700">
            <p class="font-medium">Warning: Changing data region</p>
            <p class="mt-1 text-xs">Changing the data region after data exists requires a migration. Existing data will not be automatically moved. Contact support for assistance with data migration.</p>
          </div>
        }

        <button
          (click)="save()"
          [disabled]="saving() || selectedRegion() === currentRegion()"
          class="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >{{ saving() ? 'Saving...' : 'Save Region' }}</button>
      </div>
    </div>
  `,
})
export class DataResidencyComponent implements OnInit {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  currentRegion = signal('us-central1');
  selectedRegion = signal('us-central1');
  selectedRegionInput = 'us-central1';
  saving = signal(false);

  regions = [
    { value: 'us-central1', label: 'United States', description: 'us-central1 — Iowa, USA' },
    { value: 'europe-west3', label: 'European Union', description: 'europe-west3 — Frankfurt, Germany (GDPR compliant)' },
    { value: 'asia-east1', label: 'Asia-Pacific', description: 'asia-east1 — Taiwan' },
  ];

  async ngOnInit() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    const orgDoc = await getDoc(doc(this.firestore, 'organizations', orgId));
    const region = orgDoc.data()?.['settings']?.['dataRegion'] ?? 'us-central1';
    this.currentRegion.set(region);
    this.selectedRegion.set(region);
    this.selectedRegionInput = region;
  }

  async save() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId || this.selectedRegion() === this.currentRegion()) return;

    if (!confirm('Are you sure you want to change the data residency region? Existing data will not be automatically migrated.')) return;

    this.saving.set(true);
    await updateDoc(doc(this.firestore, 'organizations', orgId), {
      'settings.dataRegion': this.selectedRegion(),
    });
    this.currentRegion.set(this.selectedRegion());
    this.saving.set(false);
  }
}
