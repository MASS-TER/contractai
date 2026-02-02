import {
  Component,
  input,
  output,
  signal,
  computed,
  inject,
  DestroyRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Firestore,
  collection,
  onSnapshot,
  Unsubscribe,
} from '@angular/fire/firestore';

interface Clause {
  id: string;
  title: string;
  category: string;
  positions: {
    standard: string;
    aggressive: string;
    fallback: string;
  };
}

@Component({
  selector: 'app-clause-inserter',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="border border-gray-200 rounded-lg shadow-lg bg-white">
      <div class="p-3 border-b border-gray-200">
        <input
          type="text"
          [ngModel]="searchTerm()"
          (ngModelChange)="searchTerm.set($event)"
          placeholder="Search clauses..."
          class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      <div class="max-h-[400px] overflow-y-auto">
        @for (clause of filteredClauses(); track clause.id) {
          <div class="p-3 border-b border-gray-100 hover:bg-gray-50">
            <div class="flex items-center justify-between">
              <span class="font-medium text-sm">{{ clause.title }}</span>
              <span
                class="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full"
                >{{ clause.category }}</span
              >
            </div>
            <div class="mt-2 flex gap-2">
              <button
                (click)="onInsert(clause.positions.standard)"
                class="text-xs px-2 py-1 bg-green-50 text-green-700 rounded hover:bg-green-100"
              >
                Standard
              </button>
              <button
                (click)="onInsert(clause.positions.aggressive)"
                class="text-xs px-2 py-1 bg-orange-50 text-orange-700 rounded hover:bg-orange-100"
              >
                Aggressive
              </button>
              <button
                (click)="onInsert(clause.positions.fallback)"
                class="text-xs px-2 py-1 bg-gray-50 text-gray-700 rounded hover:bg-gray-100"
              >
                Fallback
              </button>
            </div>
          </div>
        } @empty {
          <div class="p-4 text-center text-gray-500 text-sm">
            No clauses found
          </div>
        }
      </div>
    </div>
  `,
})
export class ClauseInserterComponent {
  readonly orgId = input.required<string>();
  readonly insertClause = output<string>();

  private readonly firestore = inject(Firestore);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchTerm = signal('');
  readonly clauses = signal<Clause[]>([]);

  readonly filteredClauses = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const all = this.clauses();
    if (!term) {
      return all;
    }
    return all.filter(
      (c) =>
        c.title.toLowerCase().includes(term) ||
        c.category.toLowerCase().includes(term),
    );
  });

  private unsubscribe: Unsubscribe | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.unsubscribe) {
        this.unsubscribe();
        this.unsubscribe = null;
      }
    });
  }

  ngOnInit(): void {
    const org = this.orgId();
    if (!org) return;

    const clausesRef = collection(
      this.firestore,
      'organizations',
      org,
      'clauses',
    );

    this.unsubscribe = onSnapshot(
      clausesRef,
      (snapshot) => {
        const items: Clause[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Clause, 'id'>),
        }));
        this.clauses.set(items);
      },
      (err) => console.error('[ClauseInserter] Snapshot listener error', err),
    );
  }

  onInsert(text: string): void {
    this.insertClause.emit(text);
  }
}
