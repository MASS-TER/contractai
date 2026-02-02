import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemplatesStore, ClauseEntity } from '../stores/templates.store';

@Component({
  selector: 'app-clause-library',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Clause Library</h1>
          <p class="text-sm text-gray-500 mt-1">Reusable contract clauses with position variants</p>
        </div>
        <div class="flex gap-3">
          <a routerLink="/templates" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Back to Templates
          </a>
          <button (click)="showNewClause.set(true)" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            + New Clause
          </button>
        </div>
      </div>

      <!-- Filter by category -->
      <div class="flex gap-2 flex-wrap">
        <button
          (click)="selectedCategory.set('')"
          [class]="'rounded-full px-3 py-1 text-xs font-medium ' + (!selectedCategory() ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')"
        >All</button>
        @for (cat of store.clauseCategories(); track cat) {
          <button
            (click)="selectedCategory.set(cat)"
            [class]="'rounded-full px-3 py-1 text-xs font-medium ' + (selectedCategory() === cat ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')"
          >{{ cat }}</button>
        }
      </div>

      @if (store.loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      } @else {
        <div class="space-y-3">
          @for (clause of filteredClauses(); track clause.id) {
            <div class="rounded-lg border border-gray-200 bg-white p-5">
              <div class="flex items-start justify-between">
                <div>
                  <h3 class="text-sm font-semibold text-gray-900">{{ clause.title }}</h3>
                  <div class="mt-1 flex gap-2">
                    <span class="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{{ clause.category }}</span>
                    @for (tag of clause.tags; track tag) {
                      <span class="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-600">{{ tag }}</span>
                    }
                  </div>
                </div>
                <div class="flex gap-2">
                  <a [routerLink]="[clause.id]" class="rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200">Edit</a>
                  <button (click)="deleteClause(clause.id)" class="rounded-md px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">Delete</button>
                </div>
              </div>
              <div class="mt-3 space-y-2">
                @for (pos of clause.positions; track pos.label) {
                  <div class="rounded-md bg-gray-50 px-3 py-2">
                    <span class="text-xs font-medium" [class]="pos.label === 'aggressive' ? 'text-red-600' : pos.label === 'fallback' ? 'text-amber-600' : 'text-green-600'">
                      {{ pos.label }}
                    </span>
                    <p class="mt-1 text-xs text-gray-600 line-clamp-2">{{ pos.content }}</p>
                  </div>
                }
              </div>
              <div class="mt-2 text-xs text-gray-400">Used {{ clause.usageCount }} times</div>
            </div>
          } @empty {
            <div class="text-center py-12 text-gray-400">No clauses found.</div>
          }
        </div>
      }
    </div>
  `,
})
export class ClauseLibraryComponent implements OnInit {
  readonly store = inject(TemplatesStore);
  selectedCategory = signal('');
  showNewClause = signal(false);

  filteredClauses = () => {
    const cat = this.selectedCategory();
    return cat ? this.store.clauses().filter((c) => c.category === cat) : this.store.clauses();
  };

  ngOnInit() {
    this.store.loadClauses();
  }

  deleteClause(id: string) {
    if (confirm('Delete this clause?')) {
      this.store.deleteClause(id);
    }
  }
}
