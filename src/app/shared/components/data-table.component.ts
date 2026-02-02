import { Component, input, output, signal, computed } from '@angular/core';

export interface ColumnDef {
  key: string;
  label: string;
  sortable?: boolean;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  template: `
    <div class="overflow-x-auto rounded-lg border border-gray-200">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            @for (col of columns(); track col.key) {
              <th
                class="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                [class.cursor-pointer]="col.sortable !== false"
                (click)="col.sortable !== false && toggleSort(col.key)"
              >
                <span class="flex items-center gap-1">
                  {{ col.label }}
                  @if (sortKey() === col.key) {
                    <span>{{ sortDir() === 'asc' ? '\u25B2' : '\u25BC' }}</span>
                  }
                </span>
              </th>
            }
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200 bg-white">
          @for (row of sortedRows(); track $index) {
            <tr class="hover:bg-gray-50 cursor-pointer" (click)="rowClicked.emit(row)">
              @for (col of columns(); track col.key) {
                <td class="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                  {{ row[col.key] }}
                </td>
              }
            </tr>
          } @empty {
            <tr>
              <td [attr.colspan]="columns().length" class="px-4 py-8 text-center text-sm text-gray-500">
                No data available
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class DataTableComponent {
  columns = input.required<ColumnDef[]>();
  rows = input.required<Record<string, any>[]>();
  rowClicked = output<Record<string, any>>();

  sortKey = signal<string>('');
  sortDir = signal<'asc' | 'desc'>('asc');

  sortedRows = computed(() => {
    const data = [...this.rows()];
    const key = this.sortKey();
    if (!key) return data;
    const dir = this.sortDir() === 'asc' ? 1 : -1;
    return data.sort((a, b) => {
      const va = a[key] ?? '';
      const vb = b[key] ?? '';
      return va < vb ? -dir : va > vb ? dir : 0;
    });
  });

  toggleSort(key: string) {
    if (this.sortKey() === key) {
      this.sortDir.update(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortKey.set(key);
      this.sortDir.set('asc');
    }
  }
}
