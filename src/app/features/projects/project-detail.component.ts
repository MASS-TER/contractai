import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { AuthService } from '../../core/auth/auth.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { Project } from '../../shared/models/project.model';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [StatusBadgeComponent, RouterLink, DecimalPipe],
  template: `
    <div class="p-6">
      <a routerLink="/projects" class="mb-4 inline-flex items-center text-sm text-blue-600 hover:text-blue-800">&larr; Back to Projects</a>
      @if (project()) {
        <div class="mt-4">
          <div class="flex items-center gap-3">
            <h1 class="text-2xl font-bold text-gray-900">{{ project()!.name }}</h1>
            <app-status-badge [status]="project()!.status" />
          </div>
          <div class="mt-6 grid grid-cols-2 gap-6 rounded-lg border border-gray-200 bg-white p-6">
            <div><span class="text-sm text-gray-500">Counterparty</span><p class="font-medium">{{ project()!.counterpartyName || 'N/A' }}</p></div>
            <div><span class="text-sm text-gray-500">Type</span><p class="font-medium">{{ project()!.type }}</p></div>
            <div><span class="text-sm text-gray-500">Deal Value</span><p class="font-medium">{{ project()!.dealValue.currency }} {{ project()!.dealValue.amount | number }}</p></div>
            <div><span class="text-sm text-gray-500">Status</span><p class="font-medium">{{ project()!.status }}</p></div>
          </div>
        </div>
      } @else {
        <p class="mt-4 text-gray-500">Loading project...</p>
      }
    </div>
  `,
})
export class ProjectDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);
  project = signal<(Project & { id: string }) | null>(null);

  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    const orgId = this.authService.currentUser()?.orgId;
    if (!id || !orgId) return;
    const snap = await getDoc(doc(this.firestore, 'organizations', orgId, 'projects', id));
    if (snap.exists()) {
      this.project.set({ id: snap.id, ...snap.data() } as Project & { id: string });
    }
  }
}
