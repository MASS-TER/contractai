import {
  Component,
  inject,
  input,
  signal,
  effect,
  OnDestroy,
} from '@angular/core';
import {
  Firestore,
  collection,
  query,
  where,
  onSnapshot,
  Unsubscribe,
} from '@angular/fire/firestore';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { DatePipe } from '@angular/common';
import { ToastService } from '../../../shared/components/toast.service';
import {
  NegotiationToken,
  NegotiationPermission,
} from '../../../shared/models/negotiation.model';

interface ActiveLink extends NegotiationToken {
  id: string;
}

@Component({
  selector: 'app-active-links',
  standalone: true,
  imports: [DatePipe],
  template: `
    @if (links().length === 0) {
      <p class="text-sm text-gray-500">No active negotiation links.</p>
    } @else {
      <div class="space-y-3">
        @for (link of links(); track link.id) {
          <div
            class="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4"
          >
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium text-gray-900">
                {{ link.guestEmail }}
              </p>
              <div class="mt-1 flex flex-wrap gap-1.5">
                @for (perm of link.permissions; track perm) {
                  <span
                    class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
                    [class]="permissionColor(perm)"
                  >
                    {{ perm }}
                  </span>
                }
              </div>
              <p class="mt-1 text-xs text-gray-400">
                Expires: {{ link.expiry | date: 'MMM d, y h:mm a' }}
              </p>
            </div>
            <button
              (click)="revokeLink(link.id)"
              [disabled]="revokingId() === link.id"
              class="ml-4 shrink-0 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              @if (revokingId() === link.id) {
                Revoking...
              } @else {
                Revoke
              }
            </button>
          </div>
        }
      </div>
    }
  `,
})
export class ActiveLinksComponent implements OnDestroy {
  private readonly firestore = inject(Firestore);
  private readonly functions = inject(Functions);
  private readonly toast = inject(ToastService);

  contractId = input.required<string>();
  projectId = input.required<string>();
  orgId = input.required<string>();

  links = signal<ActiveLink[]>([]);
  revokingId = signal<string | null>(null);

  private unsubscribe: Unsubscribe | null = null;

  constructor() {
    effect(() => {
      const cId = this.contractId();
      const pId = this.projectId();
      const oId = this.orgId();
      if (!cId || !pId || !oId) return;

      this.cleanupSnapshot();

      const tokensRef = collection(
        this.firestore,
        'organizations',
        oId,
        'projects',
        pId,
        'negotiation_tokens',
      );
      const q = query(
        tokensRef,
        where('contractId', '==', cId),
        where('revoked', '==', false),
      );

      this.unsubscribe = onSnapshot(q, (snapshot) => {
        const results: ActiveLink[] = snapshot.docs.map((d) => {
          const data = d.data() as NegotiationToken;
          return {
            ...data,
            id: d.id,
            expiry: (data.expiry as unknown as { toDate: () => Date }).toDate
              ? (data.expiry as unknown as { toDate: () => Date }).toDate()
              : new Date(data.expiry),
            createdAt: (data.createdAt as unknown as { toDate: () => Date }).toDate
              ? (data.createdAt as unknown as { toDate: () => Date }).toDate()
              : new Date(data.createdAt),
          };
        });
        this.links.set(results);
      });
    });
  }

  ngOnDestroy() {
    this.cleanupSnapshot();
  }

  permissionColor(perm: NegotiationPermission): string {
    const map: Record<NegotiationPermission, string> = {
      view: 'bg-gray-100 text-gray-700',
      comment: 'bg-blue-100 text-blue-700',
      suggest: 'bg-amber-100 text-amber-700',
    };
    return map[perm] ?? 'bg-gray-100 text-gray-700';
  }

  async revokeLink(tokenId: string) {
    this.revokingId.set(tokenId);
    try {
      const revoke = httpsCallable(this.functions, 'revokeNegotiationLink');
      await revoke({ tokenId, orgId: this.orgId(), projectId: this.projectId() });
      this.toast.success('Negotiation link revoked');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to revoke link';
      this.toast.error(message);
    } finally {
      this.revokingId.set(null);
    }
  }

  private cleanupSnapshot() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }
}
