import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, JsonPipe } from '@angular/common';
import {
  Firestore,
  collection,
  getDocs,
  query,
  orderBy,
  where,
  limit,
} from '@angular/fire/firestore';
import { AuthService } from '../../core/auth/auth.service';

interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  userId: string;
  userEmail: string;
  details: Record<string, any>;
  createdAt: any;
}

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [FormsModule, DatePipe, JsonPipe],
  template: `
    <div class="space-y-6">
      <p class="text-sm text-gray-500">Immutable log of all significant platform actions.</p>

      <!-- Filters -->
      <div class="flex flex-wrap gap-3">
        <select [(ngModel)]="filterAction" (ngModelChange)="loadLogs()" class="rounded-md border border-gray-300 px-3 py-2 text-sm">
          <option value="">All Actions</option>
          @for (a of actionTypes; track a) {
            <option [value]="a">{{ a }}</option>
          }
        </select>
        <select [(ngModel)]="filterEntity" (ngModelChange)="loadLogs()" class="rounded-md border border-gray-300 px-3 py-2 text-sm">
          <option value="">All Entities</option>
          @for (e of entityTypes; track e) {
            <option [value]="e">{{ e }}</option>
          }
        </select>
        <input [(ngModel)]="filterUser" (input)="loadLogs()" placeholder="Filter by user..." class="rounded-md border border-gray-300 px-3 py-2 text-sm" />
      </div>

      @if (loading()) {
        <div class="flex justify-center py-8">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      } @else {
        <div class="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Action</th>
                <th class="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Entity</th>
                <th class="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">User</th>
                <th class="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Details</th>
                <th class="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Time</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              @for (entry of entries(); track entry.id) {
                <tr class="hover:bg-gray-50">
                  <td class="px-4 py-3">
                    <span class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">{{ entry.action }}</span>
                  </td>
                  <td class="px-4 py-3 text-xs text-gray-600">{{ entry.entityType }} / {{ entry.entityId }}</td>
                  <td class="px-4 py-3 text-xs text-gray-600">{{ entry.userId }}</td>
                  <td class="px-4 py-3">
                    @if (getDetailKeys(entry.details).length > 0) {
                      <button (click)="toggleDetails(entry.id)" class="text-xs text-indigo-600 hover:text-indigo-800">
                        {{ expandedIds().includes(entry.id) ? 'Hide' : 'Show' }} changes
                      </button>
                      @if (expandedIds().includes(entry.id)) {
                        <div class="mt-2 rounded-md bg-gray-50 p-2 text-[10px] font-mono max-h-32 overflow-y-auto">
                          @for (key of getDetailKeys(entry.details); track key) {
                            <p><span class="text-gray-500">{{ key }}:</span> {{ entry.details[key] | json }}</p>
                          }
                        </div>
                      }
                    } @else {
                      <span class="text-xs text-gray-400">-</span>
                    }
                  </td>
                  <td class="px-4 py-3 text-xs text-gray-500">{{ entry.createdAt | date:'medium' }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="px-4 py-12 text-center text-gray-400">No audit log entries found.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class AuditLogComponent implements OnInit {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  entries = signal<AuditEntry[]>([]);
  loading = signal(false);
  expandedIds = signal<string[]>([]);

  filterAction = '';
  filterEntity = '';
  filterUser = '';

  actionTypes = ['contract.created', 'contract.updated', 'contract.deleted', 'review.completed', 'template.created', 'member.invited', 'workflow.created'];
  entityTypes = ['contracts', 'reviews', 'templates', 'workflows', 'members'];

  ngOnInit() {
    this.loadLogs();
  }

  async loadLogs() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    this.loading.set(true);

    let q = query(
      collection(this.firestore, 'organizations', orgId, 'auditLog'),
      orderBy('createdAt', 'desc'),
      limit(200),
    );

    const snap = await getDocs(q);
    let entries = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AuditEntry);

    if (this.filterAction) {
      entries = entries.filter((e) => e.action === this.filterAction);
    }
    if (this.filterEntity) {
      entries = entries.filter((e) => e.entityType === this.filterEntity);
    }
    if (this.filterUser) {
      entries = entries.filter((e) => e.userId.includes(this.filterUser) || e.userEmail.includes(this.filterUser));
    }

    this.entries.set(entries);
    this.loading.set(false);
  }

  toggleDetails(id: string) {
    const current = this.expandedIds();
    if (current.includes(id)) {
      this.expandedIds.set(current.filter((i) => i !== id));
    } else {
      this.expandedIds.set([...current, id]);
    }
  }

  getDetailKeys(details: Record<string, any>): string[] {
    return Object.keys(details ?? {});
  }
}
