import { Injectable, inject, computed } from '@angular/core';
import { TenantService } from './tenant.service';

@Injectable({ providedIn: 'root' })
export class PlanLimitService {
  private readonly tenantService = inject(TenantService);

  readonly limits = computed(() => this.tenantService.currentOrg()?.limits);
  readonly usage = computed(() => this.tenantService.currentOrg()?.usage);
  readonly plan = computed(() => this.tenantService.currentOrg()?.plan);

  canUseAiReview(): boolean {
    const l = this.limits();
    const u = this.usage();
    if (!l || !u) return false;
    if (l.aiReviewsPerMonth === -1) return true;
    return u.aiReviewsUsed < l.aiReviewsPerMonth;
  }

  canUseESign(): boolean {
    const l = this.limits();
    const u = this.usage();
    if (!l || !u) return false;
    if (l.eSignPerMonth === -1) return true;
    return u.eSignUsed < l.eSignPerMonth;
  }

  canUseResearch(): boolean {
    const l = this.limits();
    const u = this.usage();
    if (!l || !u) return false;
    if (l.researchCredits === -1) return true;
    return u.researchCreditsUsed < l.researchCredits;
  }

  canUseFeature(feature: string): boolean {
    const p = this.plan();
    if (!p) return false;
    const featureMap: Record<string, string[]> = {
      chat: ['growth', 'ultimate', 'enterprise'],
      playbooks: ['growth', 'ultimate', 'enterprise'],
      workflows: ['growth', 'ultimate', 'enterprise'],
      taskExtraction: ['growth', 'ultimate', 'enterprise'],
      crmSync: ['growth', 'ultimate', 'enterprise'],
      sso: ['ultimate', 'enterprise'],
      auditLog: ['growth', 'ultimate', 'enterprise'],
      apiAccess: ['ultimate', 'enterprise'],
      whiteLabel: ['enterprise'],
      dataResidency: ['ultimate', 'enterprise'],
    };
    return featureMap[feature]?.includes(p) ?? false;
  }
}
