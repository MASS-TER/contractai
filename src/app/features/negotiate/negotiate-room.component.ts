import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Firestore, doc, getDoc, updateDoc } from '@angular/fire/firestore';
import { AuthService } from '../../core/auth/auth.service';
import { PresenceService } from '../../core/realtime/presence.service';
import { ContractEditorComponent } from '../contracts/contract-editor/contract-editor.component';
import { NegotiateToolbarComponent } from './negotiate-toolbar.component';
import { NegotiateSidebarComponent } from './negotiate-sidebar.component';
import { Contract, LockStatus } from '../../shared/models/contract.model';

@Component({
  selector: 'app-negotiate-room',
  standalone: true,
  imports: [ContractEditorComponent, NegotiateToolbarComponent, NegotiateSidebarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex h-screen flex-col">
      <app-negotiate-toolbar
        [contractTitle]="contractTitle()"
        [contractStatus]="contractStatus()"
        [users]="presenceUsers()"
        (onDownload)="handleDownload()"
        (onLock)="handleLock()"
        (onSendForSigning)="handleSendForSigning()"
      />
      <div class="flex flex-1 overflow-hidden flex-col lg:flex-row">
        @if (loading()) {
          <div class="flex flex-1 items-center justify-center">
            <div class="flex flex-col items-center gap-4">
              <div
                class="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"
              ></div>
              <p class="text-sm text-gray-600">Loading contract...</p>
            </div>
          </div>
        } @else {
          <div class="flex-1 overflow-y-auto p-4">
            <app-contract-editor
              [collaborativeMode]="true"
              [contractId]="contractId()"
              [editable]="isEditable()"
            />
          </div>
          <div
            class="w-full border-t border-gray-200 bg-white lg:block lg:w-80 lg:border-l lg:border-t-0 overflow-y-auto hidden"
          >
            <app-negotiate-sidebar
              [contractId]="contractId()"
              [orgId]="orgId()"
              [projectId]="projectIdSignal()"
            />
          </div>
        }
      </div>
    </div>
  `,
})
export class NegotiateRoomComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);
  private readonly presenceService = inject(PresenceService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly contract = signal<(Contract & { id: string }) | null>(null);

  readonly contractId = computed(() => this.contract()?.id ?? '');
  readonly contractTitle = computed(() => this.contract()?.title ?? 'Untitled Contract');
  readonly contractStatus = computed(() => this.contract()?.status ?? 'draft');
  readonly orgId = computed(() => this.authService.currentUser()?.orgId ?? '');
  readonly projectIdSignal = signal('');

  readonly isEditable = computed(() => {
    const c = this.contract();
    if (!c) return false;
    // Locked contracts are not editable unless the current user holds the lock
    if (c.lockStatus !== 'unlocked') {
      return c.lockedBy === this.authService.currentUser()?.uid;
    }
    return true;
  });

  /** Presence users for the current contract session. */
  readonly presenceUsers = signal<ReturnType<PresenceService['getPresence']> extends infer S ? (S extends () => infer R ? R : never) : never>([]);

  private presenceSignalRef: ReturnType<PresenceService['getPresence']> | null = null;
  private presenceIntervalId: ReturnType<typeof setInterval> | null = null;
  private activeContractId = '';

  async ngOnInit(): Promise<void> {
    const paramContractId = this.route.snapshot.paramMap.get('contractId');
    if (!paramContractId) {
      this.loading.set(false);
      return;
    }

    this.activeContractId = paramContractId;

    // Start presence tracking
    this.presenceService.join(paramContractId);
    this.presenceSignalRef = this.presenceService.getPresence(paramContractId);

    // Poll presence signal to update our local writable signal
    this.presenceIntervalId = setInterval(() => {
      if (this.presenceSignalRef) {
        this.presenceUsers.set(this.presenceSignalRef());
      }
    }, 1000);

    // Cleanup on destroy
    this.destroyRef.onDestroy(() => {
      if (this.activeContractId) {
        this.presenceService.leave(this.activeContractId);
      }
      if (this.presenceIntervalId !== null) {
        clearInterval(this.presenceIntervalId);
      }
    });

    // Load the contract from Firestore
    await this.loadContract(paramContractId);
  }

  handleDownload(): void {
    // Placeholder: will be implemented in a follow-up story
    console.log('[NegotiateRoom] Download requested for contract:', this.contractId());
  }

  handleLock(): void {
    const c = this.contract();
    if (!c) return;

    const user = this.authService.currentUser();
    if (!user) return;

    const newLockStatus: LockStatus =
      c.lockStatus === 'unlocked'
        ? user.role === 'guest'
          ? 'locked_by_guest'
          : 'locked_by_internal'
        : 'unlocked';

    const newLockedBy = newLockStatus === 'unlocked' ? null : user.uid;

    // Optimistically update local state
    this.contract.set({ ...c, lockStatus: newLockStatus, lockedBy: newLockedBy });

    // Persist to Firestore (fire-and-forget; best-effort)
    const orgId = user.orgId;
    if (orgId && this.projectId) {
      const contractRef = doc(
        this.firestore,
        'organizations',
        orgId,
        'projects',
        this.projectId,
        'contracts',
        c.id,
      );
      updateDoc(contractRef, {
        lockStatus: newLockStatus,
        lockedBy: newLockedBy,
      }).catch((err) => console.error('[NegotiateRoom] Failed to update lock status', err));
    }
  }

  handleSendForSigning(): void {
    // Placeholder: will be implemented in a follow-up story
    console.log('[NegotiateRoom] Send for signing requested for contract:', this.contractId());
  }

  /**
   * Loads the contract document from Firestore.
   *
   * For internal users the path is: organizations/{orgId}/projects/{projectId}/contracts/{contractId}
   * For guest users the orgId and projectId come from their custom claims.
   */
  private projectId = '';

  private async loadContract(contractId: string): Promise<void> {
    try {
      const user = this.authService.currentUser();
      const orgId = user?.orgId;

      if (!orgId) {
        this.loading.set(false);
        return;
      }

      // Try to locate the contract by scanning projects (same approach as ContractsStore)
      const { collection, getDocs } = await import('@angular/fire/firestore');
      const projectsSnap = await getDocs(
        collection(this.firestore, 'organizations', orgId, 'projects'),
      );

      for (const projDoc of projectsSnap.docs) {
        const contractSnap = await getDoc(
          doc(
            this.firestore,
            'organizations',
            orgId,
            'projects',
            projDoc.id,
            'contracts',
            contractId,
          ),
        );

        if (contractSnap.exists()) {
          this.projectId = projDoc.id;
          this.projectIdSignal.set(projDoc.id);
          this.contract.set({
            id: contractSnap.id,
            ...contractSnap.data(),
          } as Contract & { id: string });
          this.loading.set(false);
          return;
        }
      }

      // Contract not found in any project
      this.loading.set(false);
    } catch (err) {
      console.error('[NegotiateRoom] Failed to load contract', err);
      this.loading.set(false);
    }
  }
}
