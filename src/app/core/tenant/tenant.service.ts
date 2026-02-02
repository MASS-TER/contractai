import { Injectable, inject, signal, computed } from '@angular/core';
import { Firestore, doc, getDoc, setDoc, collection, getDocs, addDoc } from '@angular/fire/firestore';
import { AuthService } from '../auth/auth.service';
import { Organization, OrgLimits, OrgUsage } from '../../shared/models/organization.model';
import { OrgMember } from '../../shared/models/user.model';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);

  readonly currentOrg = signal<(Organization & { id: string }) | null>(null);
  readonly orgId = computed(() => this.authService.currentUser()?.orgId ?? '');

  async loadOrganization() {
    const id = this.orgId();
    if (!id) return;
    const snap = await getDoc(doc(this.firestore, 'organizations', id));
    if (snap.exists()) {
      this.currentOrg.set({ id: snap.id, ...snap.data() } as Organization & { id: string });
    }
  }

  async createOrganization(name: string, billingEmail: string): Promise<string> {
    const user = this.authService.currentUser();
    if (!user) throw new Error('Not authenticated');

    const orgRef = doc(collection(this.firestore, 'organizations'));
    const defaultLimits: OrgLimits = {
      smartTemplates: 3,
      aiReviewsPerMonth: 10,
      eSignPerMonth: 10,
      researchCredits: 0,
    };
    const defaultUsage: OrgUsage = {
      aiReviewsUsed: 0,
      eSignUsed: 0,
      researchCreditsUsed: 0,
      currentPeriodStart: new Date(),
    };
    const org: Organization = {
      name,
      plan: 'essentials',
      billingEmail,
      stripeCustomerId: '',
      stripeSubscriptionId: '',
      settings: {
        branding: { logo: '', primaryColor: '#2563eb', companyName: name },
        sso: { enabled: false, provider: 'saml', entityId: '', cert: '' },
        dataRegion: 'us-central1',
        defaultAiModel: 'gemini-2.5-pro',
      },
      limits: defaultLimits,
      usage: defaultUsage,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await setDoc(orgRef, org);

    const memberRef = doc(this.firestore, 'organizations', orgRef.id, 'members', user.uid);
    const member: OrgMember = {
      email: user.email ?? '',
      displayName: user.displayName ?? '',
      photoURL: user.photoURL ?? '',
      role: 'owner',
      department: '',
      status: 'active',
      lastLogin: new Date(),
      joinedAt: new Date(),
    };
    await setDoc(memberRef, member);

    return orgRef.id;
  }

  async inviteMember(email: string, role: OrgMember['role'] = 'viewer') {
    const id = this.orgId();
    if (!id) throw new Error('No organization');
    const membersCol = collection(this.firestore, 'organizations', id, 'members');
    const member: OrgMember = {
      email,
      displayName: '',
      photoURL: '',
      role,
      department: '',
      status: 'invited',
      lastLogin: new Date(),
      joinedAt: new Date(),
    };
    await addDoc(membersCol, member);
  }

  async getMembers(): Promise<(OrgMember & { id: string })[]> {
    const id = this.orgId();
    if (!id) return [];
    const snap = await getDocs(collection(this.firestore, 'organizations', id, 'members'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }) as OrgMember & { id: string });
  }
}
