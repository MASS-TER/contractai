import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  Firestore,
  collection,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
} from '@angular/fire/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import type { Playbook, PlaybookRule } from '../../../shared/models/playbook.model';
import type { RiskLevel } from '../../../shared/models/review.model';

@Component({
  selector: 'app-playbook-editor',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-4xl px-6 py-8">
      <h1 class="text-2xl font-bold text-gray-900">
        {{ isEdit() ? 'Edit Playbook' : 'New Playbook' }}
      </h1>

      <form class="mt-6 space-y-6" (submit)="$event.preventDefault(); save()">
        <!-- Name -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
          <input
            type="text"
            [(ngModel)]="name"
            name="name"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            placeholder="e.g. Standard NDA Review"
          />
        </div>

        <!-- Description -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            [(ngModel)]="description"
            name="description"
            rows="2"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            placeholder="What this playbook covers..."
          ></textarea>
        </div>

        <!-- Contract Type -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Contract Type</label>
          <select
            [(ngModel)]="contractType"
            name="contractType"
            class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          >
            <option value="NDA">NDA</option>
            <option value="MSA">MSA</option>
            <option value="SOW">SOW</option>
            <option value="SaaS">SaaS Agreement</option>
            <option value="Employment">Employment</option>
            <option value="Vendor">Vendor Agreement</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <!-- Rules -->
        <div>
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-sm font-semibold text-gray-700">Rules</h2>
            <button
              type="button"
              (click)="addRule()"
              class="text-sm text-blue-600 hover:text-blue-800"
            >
              + Add Rule
            </button>
          </div>

          @for (rule of rules(); track $index; let i = $index) {
            <div class="mb-4 rounded-lg border border-gray-200 p-4 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-medium text-gray-500">Rule {{ i + 1 }}</span>
                <button
                  type="button"
                  (click)="removeRule(i)"
                  class="text-xs text-red-500 hover:text-red-700"
                >
                  Remove
                </button>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs text-gray-500 mb-1">Clause Type</label>
                  <input
                    type="text"
                    [ngModel]="rule.clauseType"
                    (ngModelChange)="updateRule(i, 'clauseType', $event)"
                    [name]="'clauseType_' + i"
                    class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                    placeholder="e.g. indemnification"
                  />
                </div>
                <div>
                  <label class="block text-xs text-gray-500 mb-1">Risk Level</label>
                  <select
                    [ngModel]="rule.riskLevel"
                    (ngModelChange)="updateRule(i, 'riskLevel', $event)"
                    [name]="'riskLevel_' + i"
                    class="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs text-gray-500 mb-1">Standard Position</label>
                <textarea
                  [ngModel]="rule.standardPosition"
                  (ngModelChange)="updateRule(i, 'standardPosition', $event)"
                  [name]="'standardPosition_' + i"
                  rows="2"
                  class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                  placeholder="Your team's preferred position..."
                ></textarea>
              </div>

              <div>
                <label class="block text-xs text-gray-500 mb-1">Guidance</label>
                <textarea
                  [ngModel]="rule.guidance"
                  (ngModelChange)="updateRule(i, 'guidance', $event)"
                  [name]="'guidance_' + i"
                  rows="2"
                  class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                  placeholder="Negotiation guidance for this clause..."
                ></textarea>
              </div>

              <div>
                <label class="block text-xs text-gray-500 mb-1">Red Flags (one per line)</label>
                <textarea
                  [ngModel]="rule.redFlags.join('\n')"
                  (ngModelChange)="updateRuleFromText(i, 'redFlags', $event)"
                  [name]="'redFlags_' + i"
                  rows="2"
                  class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                  placeholder="Unlimited liability&#10;No cap on damages"
                ></textarea>
              </div>

              <div>
                <label class="block text-xs text-gray-500 mb-1">Fallback Positions (one per line)</label>
                <textarea
                  [ngModel]="rule.fallbackPositions.join('\n')"
                  (ngModelChange)="updateRuleFromText(i, 'fallbackPositions', $event)"
                  [name]="'fallback_' + i"
                  rows="2"
                  class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                  placeholder="Cap at 2x contract value&#10;Cap at 1x annual fees"
                ></textarea>
              </div>
            </div>
          }
        </div>

        <!-- Actions -->
        <div class="flex items-center gap-3 pt-4 border-t border-gray-200">
          <button
            type="submit"
            class="rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {{ isEdit() ? 'Save Changes' : 'Create Playbook' }}
          </button>
          @if (isEdit()) {
            <button
              type="button"
              (click)="deletePlaybook()"
              class="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          }
          <button
            type="button"
            (click)="router.navigate(['/review/playbooks'])"
            class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  `,
})
export class PlaybookEditorComponent implements OnInit {
  readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);

  isEdit = signal(false);
  private playbookId = '';

  name = '';
  description = '';
  contractType = 'NDA';
  rules = signal<PlaybookRule[]>([]);

  ngOnInit() {
    this.playbookId = this.route.snapshot.params['playbookId'] ?? '';
    if (this.playbookId) {
      this.isEdit.set(true);
      this.loadPlaybook();
    }
  }

  private async loadPlaybook() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    const snap = await getDoc(
      doc(this.firestore, 'organizations', orgId, 'playbooks', this.playbookId),
    );
    if (snap.exists()) {
      const data = snap.data() as Playbook;
      this.name = data.name;
      this.description = data.description;
      this.contractType = data.contractType;
      this.rules.set([...data.rules]);
    }
  }

  addRule() {
    this.rules.update((r) => [
      ...r,
      {
        clauseType: '',
        standardPosition: '',
        fallbackPositions: [],
        redFlags: [],
        riskLevel: 'medium' as RiskLevel,
        guidance: '',
      },
    ]);
  }

  removeRule(index: number) {
    this.rules.update((r) => r.filter((_, i) => i !== index));
  }

  updateRule(index: number, field: string, value: any) {
    this.rules.update((r) =>
      r.map((rule, i) => (i === index ? { ...rule, [field]: value } : rule)),
    );
  }

  updateRuleFromText(index: number, field: string, text: string) {
    const list = text.split('\n').filter(Boolean);
    this.updateRule(index, field, list);
  }

  async save() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;

    const data: Omit<Playbook, 'createdAt' | 'createdBy'> & { createdBy?: string; createdAt?: Date; updatedAt: Date } = {
      name: this.name,
      description: this.description,
      contractType: this.contractType,
      rules: this.rules(),
      updatedAt: new Date(),
    };

    if (this.isEdit()) {
      await updateDoc(
        doc(this.firestore, 'organizations', orgId, 'playbooks', this.playbookId),
        data as Record<string, any>,
      );
    } else {
      await addDoc(
        collection(this.firestore, 'organizations', orgId, 'playbooks'),
        {
          ...data,
          createdBy: this.authService.currentUser()?.uid ?? '',
          createdAt: new Date(),
        },
      );
    }
    this.router.navigate(['/review/playbooks']);
  }

  async deletePlaybook() {
    if (!confirm('Delete this playbook? This cannot be undone.')) return;
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    await deleteDoc(
      doc(this.firestore, 'organizations', orgId, 'playbooks', this.playbookId),
    );
    this.router.navigate(['/review/playbooks']);
  }
}
