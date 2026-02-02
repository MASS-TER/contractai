import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import {
  Firestore,
  collection,
  getDocs,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
} from '@angular/fire/firestore';
import { AuthService } from '../../core/auth/auth.service';

interface Webhook {
  id: string;
  url: string;
  secret: string;
  events: string[];
  isActive: boolean;
  lastDelivery: { status: string; statusCode: number; timestamp: any } | null;
  createdAt: any;
}

@Component({
  selector: 'app-webhooks',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <div class="space-y-6">
      <div class="flex items-center justify-between">
        <p class="text-sm text-gray-500">Configure webhooks to receive real-time notifications of contract events.</p>
        <button (click)="showCreate.set(true)" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          + Add Webhook
        </button>
      </div>

      @if (showCreate()) {
        <div class="rounded-lg border border-indigo-200 bg-indigo-50 p-5 space-y-4">
          <h3 class="text-sm font-semibold text-gray-900">New Webhook</h3>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Endpoint URL</label>
            <input [(ngModel)]="newUrl" placeholder="https://example.com/webhook" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Events</label>
            <div class="flex flex-wrap gap-2">
              @for (evt of availableEvents; track evt) {
                <label class="flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs cursor-pointer hover:bg-gray-50">
                  <input type="checkbox" [checked]="selectedEvents().includes(evt)" (change)="toggleEvent(evt)" class="rounded border-gray-300" />
                  {{ evt }}
                </label>
              }
            </div>
          </div>
          <div class="flex gap-2">
            <button (click)="createWebhook()" [disabled]="!newUrl" class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">Create</button>
            <button (click)="showCreate.set(false)" class="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
          </div>
        </div>
      }

      <div class="space-y-3">
        @for (wh of webhooks(); track wh.id) {
          <div class="rounded-lg border border-gray-200 bg-white p-5">
            <div class="flex items-start justify-between">
              <div>
                <p class="text-sm font-mono text-gray-900">{{ wh.url }}</p>
                <div class="mt-1 flex flex-wrap gap-1">
                  @for (evt of wh.events; track evt) {
                    <span class="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">{{ evt }}</span>
                  }
                </div>
              </div>
              <div class="flex items-center gap-3">
                <span [class]="'h-2.5 w-2.5 rounded-full ' + (wh.isActive ? 'bg-green-400' : 'bg-gray-300')"></span>
                <button (click)="toggleActive(wh)" class="text-xs text-gray-600 hover:text-gray-800">
                  {{ wh.isActive ? 'Disable' : 'Enable' }}
                </button>
                <button (click)="deleteWebhook(wh.id)" class="text-xs text-red-600 hover:text-red-800">Delete</button>
              </div>
            </div>
            @if (wh.lastDelivery) {
              <div class="mt-3 flex items-center gap-2 text-xs text-gray-500">
                <span [class]="wh.lastDelivery.status === 'success' ? 'text-green-600' : 'text-red-600'">
                  {{ wh.lastDelivery.status }}
                </span>
                <span>HTTP {{ wh.lastDelivery.statusCode }}</span>
                <span>{{ wh.lastDelivery.timestamp | date:'medium' }}</span>
              </div>
            }
          </div>
        } @empty {
          <div class="text-center py-12 text-gray-400">No webhooks configured.</div>
        }
      </div>
    </div>
  `,
})
export class WebhooksComponent implements OnInit {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  webhooks = signal<Webhook[]>([]);
  showCreate = signal(false);
  newUrl = '';
  selectedEvents = signal<string[]>([]);

  availableEvents = [
    'contract.created',
    'contract.updated',
    'contract.status_changed',
    'contract.signed',
    'signature.completed',
    '*',
  ];

  ngOnInit() {
    this.loadWebhooks();
  }

  toggleEvent(evt: string) {
    const current = this.selectedEvents();
    if (current.includes(evt)) {
      this.selectedEvents.set(current.filter((e) => e !== evt));
    } else {
      this.selectedEvents.set([...current, evt]);
    }
  }

  async loadWebhooks() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    const snap = await getDocs(
      query(collection(this.firestore, 'organizations', orgId, 'webhooks'), orderBy('createdAt', 'desc')),
    );
    this.webhooks.set(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Webhook));
  }

  async createWebhook() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId || !this.newUrl) return;
    const secret = crypto.randomUUID();
    await addDoc(collection(this.firestore, 'organizations', orgId, 'webhooks'), {
      url: this.newUrl,
      secret,
      events: this.selectedEvents(),
      isActive: true,
      lastDelivery: null,
      createdAt: new Date(),
    });
    this.newUrl = '';
    this.selectedEvents.set([]);
    this.showCreate.set(false);
    this.loadWebhooks();
  }

  async toggleActive(wh: Webhook) {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    await updateDoc(doc(this.firestore, 'organizations', orgId, 'webhooks', wh.id), { isActive: !wh.isActive });
    this.webhooks.set(this.webhooks().map((w) => w.id === wh.id ? { ...w, isActive: !w.isActive } : w));
  }

  async deleteWebhook(id: string) {
    if (!confirm('Delete this webhook?')) return;
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    await deleteDoc(doc(this.firestore, 'organizations', orgId, 'webhooks', id));
    this.webhooks.set(this.webhooks().filter((w) => w.id !== id));
  }
}
