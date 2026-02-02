import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  Firestore,
  doc,
  getDoc,
  collection,
  getDocs,
} from '@angular/fire/firestore';
import { AuthService } from '../../../core/auth/auth.service';
import { Contract, ContractVersion } from '../../../shared/models/contract.model';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';
import { InviteDialogComponent } from './invite-dialog.component';
import { ActiveLinksComponent } from './active-links.component';

@Component({
  selector: 'app-contract-detail',
  standalone: true,
  imports: [StatusBadgeComponent, RelativeTimePipe, RouterLink, InviteDialogComponent, ActiveLinksComponent],
  template: `
    <div class="p-6">
      <a
        routerLink="/contracts"
        class="mb-4 inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
      >
        &larr; Back to Contracts
      </a>
      @if (contract()) {
        <div class="mt-4">
          <div class="flex items-center gap-3">
            <h1 class="text-2xl font-bold text-gray-900">
              {{ contract()!.title }}
            </h1>
            <app-status-badge [status]="contract()!.status" />
          </div>
          <div class="mt-6 flex gap-4 border-b border-gray-200">
            <button
              (click)="activeTab.set('overview')"
              class="px-4 py-2 text-sm font-medium"
              [class]="
                activeTab() === 'overview'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-500'
              "
            >
              Overview
            </button>
            <button
              (click)="activeTab.set('versions')"
              class="px-4 py-2 text-sm font-medium"
              [class]="
                activeTab() === 'versions'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-500'
              "
            >
              Versions
            </button>
            <button
              (click)="activeTab.set('timeline')"
              class="px-4 py-2 text-sm font-medium"
              [class]="
                activeTab() === 'timeline'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-500'
              "
            >
              Timeline
            </button>
          </div>
          @if (activeTab() === 'overview') {
            <div
              class="mt-6 grid grid-cols-2 gap-6 rounded-lg border border-gray-200 bg-white p-6"
            >
              <div>
                <span class="text-sm text-gray-500">Type</span>
                <p class="font-medium">{{ contract()!.type }}</p>
              </div>
              <div>
                <span class="text-sm text-gray-500">Risk Score</span>
                <p class="font-medium">{{ contract()!.riskScore }}/100</p>
              </div>
              <div>
                <span class="text-sm text-gray-500">Parties</span>
                @for (party of contract()!.parties; track party.email) {
                  <p class="text-sm">{{ party.name }} ({{ party.role }})</p>
                }
              </div>
            </div>
            @if (canInvite()) {
              <div class="mt-6">
                <button
                  (click)="showInviteDialog.set(true)"
                  class="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
                >
                  Invite to Negotiate
                </button>
              </div>
              <div class="mt-6">
                <h3 class="text-lg font-medium text-gray-900 mb-3">
                  Active Negotiation Links
                </h3>
                <app-active-links
                  [contractId]="contractId()"
                  [projectId]="projectId()"
                  [orgId]="orgId()"
                />
              </div>
            }
          }
          @if (activeTab() === 'versions') {
            <div class="mt-6 space-y-3">
              @for (v of versions(); track v.versionNumber) {
                <div
                  class="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4"
                >
                  <div>
                    <span class="font-medium"
                      >Version {{ v.versionNumber }}</span
                    >
                    <span class="ml-2 text-sm text-gray-500">{{
                      v.fileName
                    }}</span>
                  </div>
                  <span class="text-sm text-gray-400">{{
                    v.createdAt | relativeTime
                  }}</span>
                </div>
              } @empty {
                <p class="text-sm text-gray-500">No versions uploaded yet.</p>
              }
            </div>
          }
          @if (activeTab() === 'timeline') {
            <div class="mt-6 space-y-4">
              @for (entry of contract()!.statusHistory; track $index) {
                <div class="flex items-start gap-3">
                  <div class="mt-1 h-3 w-3 rounded-full bg-blue-600"></div>
                  <div>
                    <p class="text-sm font-medium text-gray-900">
                      Status changed to {{ entry.status }}
                    </p>
                    <p class="text-xs text-gray-500">
                      {{ entry.at | relativeTime }}
                    </p>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      }
      @if (showInviteDialog()) {
        <app-invite-dialog
          [contractId]="contractId()"
          [projectId]="projectId()"
          [orgId]="orgId()"
          (close)="showInviteDialog.set(false)"
        />
      }
    </div>
  `,
})
export class ContractDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);

  contract = signal<(Contract & { id: string }) | null>(null);
  versions = signal<ContractVersion[]>([]);
  activeTab = signal<'overview' | 'versions' | 'timeline'>('overview');
  showInviteDialog = signal(false);

  contractId = signal('');
  projectId = signal('');
  orgId = signal('');

  canInvite = computed(() =>
    ['legal', 'admin', 'owner'].includes(this.authService.currentUser()?.role ?? ''),
  );

  async ngOnInit() {
    const projectId = this.route.snapshot.paramMap.get('projectId');
    const contractId = this.route.snapshot.paramMap.get('id');
    const orgId = this.authService.currentUser()?.orgId;
    if (!projectId || !contractId || !orgId) return;

    this.contractId.set(contractId);
    this.projectId.set(projectId);
    this.orgId.set(orgId);

    const snap = await getDoc(
      doc(
        this.firestore,
        'organizations',
        orgId,
        'projects',
        projectId,
        'contracts',
        contractId,
      ),
    );
    if (snap.exists()) {
      this.contract.set({
        id: snap.id,
        ...snap.data(),
      } as Contract & { id: string });
    }

    const versionsSnap = await getDocs(
      collection(
        this.firestore,
        'organizations',
        orgId,
        'projects',
        projectId,
        'contracts',
        contractId,
        'versions',
      ),
    );
    this.versions.set(
      versionsSnap.docs
        .map((d) => d.data() as ContractVersion)
        .sort((a, b) => b.versionNumber - a.versionNumber),
    );
  }
}
