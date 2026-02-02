import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Firestore,
  doc,
  getDoc,
  setDoc,
} from '@angular/fire/firestore';
import { AuthService } from '../../core/auth/auth.service';

interface IntegrationConfig {
  status: 'active' | 'inactive';
  config: Record<string, any>;
}

@Component({
  selector: 'app-integrations',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="space-y-6">
      <p class="text-sm text-gray-500">Connect third-party services to extend your workflow.</p>

      <!-- Slack -->
      <div class="rounded-lg border border-gray-200 bg-white p-5 space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-lg">S</div>
            <div>
              <h3 class="text-sm font-semibold text-gray-900">Slack</h3>
              <p class="text-xs text-gray-500">Send contract notifications to Slack channels</p>
            </div>
          </div>
          <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-medium ' + (slackStatus() === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500')">
            {{ slackStatus() }}
          </span>
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Webhook URL</label>
          <input [(ngModel)]="slackWebhookUrl" placeholder="https://hooks.slack.com/services/..." class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <button (click)="saveIntegration('slack', { webhookUrl: slackWebhookUrl })" class="rounded-md bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
          {{ slackStatus() === 'active' ? 'Update' : 'Connect' }}
        </button>
      </div>

      <!-- Teams -->
      <div class="rounded-lg border border-gray-200 bg-white p-5 space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-lg">T</div>
            <div>
              <h3 class="text-sm font-semibold text-gray-900">Microsoft Teams</h3>
              <p class="text-xs text-gray-500">Send contract notifications to Teams channels</p>
            </div>
          </div>
          <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-medium ' + (teamsStatus() === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500')">
            {{ teamsStatus() }}
          </span>
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Webhook URL</label>
          <input [(ngModel)]="teamsWebhookUrl" placeholder="https://outlook.office.com/webhook/..." class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <button (click)="saveIntegration('teams', { webhookUrl: teamsWebhookUrl })" class="rounded-md bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
          {{ teamsStatus() === 'active' ? 'Update' : 'Connect' }}
        </button>
      </div>

      <!-- Salesforce -->
      <div class="rounded-lg border border-gray-200 bg-white p-5 space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-100 text-lg">SF</div>
            <div>
              <h3 class="text-sm font-semibold text-gray-900">Salesforce</h3>
              <p class="text-xs text-gray-500">Sync contracts with Salesforce opportunities</p>
            </div>
          </div>
          <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-medium ' + (salesforceStatus() === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500')">
            {{ salesforceStatus() }}
          </span>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Instance URL</label>
            <input [(ngModel)]="sfInstanceUrl" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Access Token</label>
            <input [(ngModel)]="sfAccessToken" type="password" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
          </div>
        </div>
        <button (click)="saveIntegration('salesforce', { instanceUrl: sfInstanceUrl, accessToken: sfAccessToken })" class="rounded-md bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
          {{ salesforceStatus() === 'active' ? 'Update' : 'Connect' }}
        </button>
      </div>

      <!-- HubSpot -->
      <div class="rounded-lg border border-gray-200 bg-white p-5 space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-lg">HS</div>
            <div>
              <h3 class="text-sm font-semibold text-gray-900">HubSpot</h3>
              <p class="text-xs text-gray-500">Sync contracts with HubSpot deals</p>
            </div>
          </div>
          <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-medium ' + (hubspotStatus() === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500')">
            {{ hubspotStatus() }}
          </span>
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Access Token</label>
          <input [(ngModel)]="hsAccessToken" type="password" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <button (click)="saveIntegration('hubspot', { accessToken: hsAccessToken })" class="rounded-md bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-700">
          {{ hubspotStatus() === 'active' ? 'Update' : 'Connect' }}
        </button>
      </div>
    </div>
  `,
})
export class IntegrationsComponent implements OnInit {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  slackStatus = signal<string>('inactive');
  teamsStatus = signal<string>('inactive');
  salesforceStatus = signal<string>('inactive');
  hubspotStatus = signal<string>('inactive');

  slackWebhookUrl = '';
  teamsWebhookUrl = '';
  sfInstanceUrl = '';
  sfAccessToken = '';
  hsAccessToken = '';

  ngOnInit() {
    this.loadIntegrations();
  }

  async loadIntegrations() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;

    const integrations = ['slack', 'teams', 'salesforce', 'hubspot'];
    for (const name of integrations) {
      const snap = await getDoc(doc(this.firestore, 'organizations', orgId, 'integrations', name));
      if (snap.exists()) {
        const data = snap.data() as IntegrationConfig;
        switch (name) {
          case 'slack':
            this.slackStatus.set(data.status);
            this.slackWebhookUrl = data.config?.['webhookUrl'] ?? '';
            break;
          case 'teams':
            this.teamsStatus.set(data.status);
            this.teamsWebhookUrl = data.config?.['webhookUrl'] ?? '';
            break;
          case 'salesforce':
            this.salesforceStatus.set(data.status);
            this.sfInstanceUrl = data.config?.['instanceUrl'] ?? '';
            this.sfAccessToken = data.config?.['accessToken'] ?? '';
            break;
          case 'hubspot':
            this.hubspotStatus.set(data.status);
            this.hsAccessToken = data.config?.['accessToken'] ?? '';
            break;
        }
      }
    }
  }

  async saveIntegration(name: string, config: Record<string, any>) {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    await setDoc(doc(this.firestore, 'organizations', orgId, 'integrations', name), {
      status: 'active',
      config,
      updatedAt: new Date(),
    }, { merge: true });

    switch (name) {
      case 'slack': this.slackStatus.set('active'); break;
      case 'teams': this.teamsStatus.set('active'); break;
      case 'salesforce': this.salesforceStatus.set('active'); break;
      case 'hubspot': this.hubspotStatus.set('active'); break;
    }
  }
}
