import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import {
  Firestore,
  collection,
  getDocs,
  doc,
  deleteDoc,
  query,
  orderBy,
} from '@angular/fire/firestore';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { AuthService } from '../../core/auth/auth.service';

interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  permissions: string[];
  createdAt: any;
  lastUsedAt: any;
  expiresAt: any;
}

@Component({
  selector: 'app-api-keys',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <div class="space-y-6">
      <div class="flex items-center justify-between">
        <p class="text-sm text-gray-500">Manage API keys for programmatic access to your contracts.</p>
        <button (click)="showCreate.set(true)" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          + Create API Key
        </button>
      </div>

      <!-- Create form -->
      @if (showCreate()) {
        <div class="rounded-lg border border-indigo-200 bg-indigo-50 p-5 space-y-4">
          <h3 class="text-sm font-semibold text-gray-900">Create New API Key</h3>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input [(ngModel)]="newKeyName" placeholder="e.g. CI/CD Pipeline" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Permissions</label>
            <div class="flex flex-wrap gap-2">
              @for (perm of availablePermissions; track perm) {
                <label class="flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs cursor-pointer hover:bg-gray-50">
                  <input type="checkbox" [checked]="selectedPermissions().includes(perm)" (change)="togglePermission(perm)" class="rounded border-gray-300" />
                  {{ perm }}
                </label>
              }
            </div>
          </div>
          @if (generatedKey()) {
            <div class="rounded-md bg-green-50 border border-green-200 p-4">
              <p class="text-xs font-medium text-green-800 mb-1">Copy this key now. It won't be shown again.</p>
              <code class="block bg-white rounded-md px-3 py-2 text-sm font-mono text-green-900 break-all">{{ generatedKey() }}</code>
            </div>
          }
          <div class="flex gap-2">
            @if (!generatedKey()) {
              <button (click)="createKey()" [disabled]="!newKeyName" class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">Create</button>
            }
            <button (click)="showCreate.set(false); generatedKey.set('')" class="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              {{ generatedKey() ? 'Done' : 'Cancel' }}
            </button>
          </div>
        </div>
      }

      <!-- Keys list -->
      @if (loading()) {
        <div class="flex justify-center py-8">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      } @else {
        <div class="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Name</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Key Prefix</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Permissions</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Last Used</th>
                <th class="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Created</th>
                <th class="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              @for (key of apiKeys(); track key.id) {
                <tr class="hover:bg-gray-50">
                  <td class="px-6 py-4 text-sm font-medium text-gray-900">{{ key.name }}</td>
                  <td class="px-6 py-4 text-sm text-gray-500 font-mono">{{ key.prefix }}...</td>
                  <td class="px-6 py-4">
                    <div class="flex flex-wrap gap-1">
                      @for (p of key.permissions; track p) {
                        <span class="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{{ p }}</span>
                      }
                    </div>
                  </td>
                  <td class="px-6 py-4 text-xs text-gray-500">{{ key.lastUsedAt ? (key.lastUsedAt | date:'medium') : 'Never' }}</td>
                  <td class="px-6 py-4 text-xs text-gray-500">{{ key.createdAt | date:'mediumDate' }}</td>
                  <td class="px-6 py-4 text-right">
                    <button (click)="revokeKey(key.id)" class="text-xs text-red-600 hover:text-red-800">Revoke</button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-6 py-12 text-center text-gray-400">No API keys created yet.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class ApiKeysComponent implements OnInit {
  private firestore = inject(Firestore);
  private functions = inject(Functions);
  private authService = inject(AuthService);

  apiKeys = signal<ApiKey[]>([]);
  loading = signal(false);
  showCreate = signal(false);
  generatedKey = signal('');
  newKeyName = '';
  selectedPermissions = signal<string[]>([]);

  availablePermissions = [
    'read_contracts',
    'write_contracts',
    'read_templates',
    'write_templates',
    'read_projects',
    'write_projects',
  ];

  ngOnInit() {
    this.loadKeys();
  }

  togglePermission(perm: string) {
    const current = this.selectedPermissions();
    if (current.includes(perm)) {
      this.selectedPermissions.set(current.filter((p) => p !== perm));
    } else {
      this.selectedPermissions.set([...current, perm]);
    }
  }

  async loadKeys() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    this.loading.set(true);
    const snap = await getDocs(
      query(collection(this.firestore, 'organizations', orgId, 'apiKeys'), orderBy('createdAt', 'desc')),
    );
    this.apiKeys.set(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ApiKey));
    this.loading.set(false);
  }

  async createKey() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId || !this.newKeyName) return;

    const callable = httpsCallable<
      { orgId: string; name: string; permissions: string[] },
      { key: string; prefix: string }
    >(this.functions, 'generateApiKey');

    const result = await callable({
      orgId,
      name: this.newKeyName,
      permissions: this.selectedPermissions(),
    });

    this.generatedKey.set(result.data.key);
    this.newKeyName = '';
    this.selectedPermissions.set([]);
    this.loadKeys();
  }

  async revokeKey(keyId: string) {
    if (!confirm('Revoke this API key? This cannot be undone.')) return;
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    await deleteDoc(doc(this.firestore, 'organizations', orgId, 'apiKeys', keyId));
    this.apiKeys.set(this.apiKeys().filter((k) => k.id !== keyId));
  }
}
