import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TemplatesStore } from '../stores/templates.store';
import { ClausePosition, PositionLabel } from '../../../shared/models/clause.model';

@Component({
  selector: 'app-clause-editor',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="p-6 max-w-3xl mx-auto space-y-6">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900">{{ clauseId ? 'Edit Clause' : 'New Clause' }}</h1>
        <a routerLink="/templates/clauses" class="text-sm text-gray-500 hover:text-gray-700">Back to Library</a>
      </div>

      <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Title</label>
          <input [(ngModel)]="title" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
          <input [(ngModel)]="category" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
          <input [ngModel]="tags.join(', ')" (ngModelChange)="updateTags($event)" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
        </div>

        <div class="space-y-3">
          <h3 class="text-sm font-semibold text-gray-900">Positions</h3>
          @for (pos of positions; track pos.label; let i = $index) {
            <div class="border border-gray-200 rounded-lg p-4 space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-sm font-medium" [class]="pos.label === 'aggressive' ? 'text-red-600' : pos.label === 'fallback' ? 'text-amber-600' : 'text-green-600'">
                  {{ pos.label }}
                </span>
                <button (click)="removePosition(i)" class="text-xs text-red-600 hover:text-red-800">Remove</button>
              </div>
              <textarea [(ngModel)]="pos.content" rows="4" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"></textarea>
            </div>
          }
          <div class="flex gap-2">
            @for (label of availablePositions(); track label) {
              <button (click)="addPosition(label)" class="rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200">
                + {{ label }}
              </button>
            }
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-3">
        <a routerLink="/templates/clauses" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</a>
        <button (click)="save()" class="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white hover:bg-indigo-700">Save Clause</button>
      </div>
    </div>
  `,
})
export class ClauseEditorComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private store = inject(TemplatesStore);

  clauseId: string | null = null;
  title = '';
  category = '';
  tags: string[] = [];
  positions: ClausePosition[] = [];

  private allLabels: PositionLabel[] = ['standard', 'aggressive', 'fallback'];

  availablePositions = () => this.allLabels.filter((l) => !this.positions.some((p) => p.label === l));

  ngOnInit() {
    this.clauseId = this.route.snapshot.paramMap.get('id');
    if (this.clauseId) {
      this.store.loadClauses().then(() => {
        const clause = this.store.clauses().find((c) => c.id === this.clauseId);
        if (clause) {
          this.title = clause.title;
          this.category = clause.category;
          this.tags = [...clause.tags];
          this.positions = clause.positions.map((p) => ({ ...p }));
        }
      });
    }
  }

  updateTags(value: string) {
    this.tags = value.split(',').map((s) => s.trim()).filter(Boolean);
  }

  addPosition(label: PositionLabel) {
    this.positions.push({ label, content: '' });
  }

  removePosition(i: number) {
    this.positions.splice(i, 1);
  }

  async save() {
    await this.store.saveClause(
      { title: this.title, category: this.category, tags: this.tags, positions: this.positions },
      this.clauseId ?? undefined,
    );
    this.router.navigate(['/templates/clauses']);
  }
}
