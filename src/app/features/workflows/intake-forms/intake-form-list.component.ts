import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WorkflowsStore } from '../stores/workflows.store';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-intake-form-list',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Intake Forms</h1>
          <p class="text-sm text-gray-500 mt-1">Self-service contract request forms</p>
        </div>
        <div class="flex gap-3">
          <a routerLink="/workflows" class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Back</a>
          <a routerLink="new" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">+ New Form</a>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (form of store.intakeForms(); track form.id) {
          <div class="rounded-lg border border-gray-200 bg-white p-5 hover:shadow-md transition-shadow">
            <div class="flex items-start justify-between">
              <h3 class="text-sm font-semibold text-gray-900">{{ form.name }}</h3>
              <span [class]="'rounded-full px-2 py-0.5 text-xs font-medium ' + (form.isPublic ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500')">
                {{ form.isPublic ? 'Public' : 'Internal' }}
              </span>
            </div>
            <p class="mt-2 text-xs text-gray-500">{{ form.fields.length }} fields</p>
            <p class="text-xs text-gray-400">{{ form.createdAt | date:'mediumDate' }}</p>
            <div class="mt-3 flex gap-2">
              <a [routerLink]="[form.id, 'edit']" class="flex-1 rounded-md bg-gray-100 px-3 py-1.5 text-center text-xs font-medium text-gray-700 hover:bg-gray-200">Edit</a>
              @if (form.isPublic) {
                <button (click)="copyLink(form.id)" class="rounded-md bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100">Copy Link</button>
              }
              <button (click)="deleteForm(form.id)" class="rounded-md px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">Delete</button>
            </div>
          </div>
        } @empty {
          <div class="col-span-full text-center py-12 text-gray-400">No intake forms yet.</div>
        }
      </div>
    </div>
  `,
})
export class IntakeFormListComponent implements OnInit {
  readonly store = inject(WorkflowsStore);

  ngOnInit() {
    this.store.loadIntakeForms();
  }

  copyLink(formId: string) {
    const url = `${window.location.origin}/intake/${formId}`;
    navigator.clipboard.writeText(url);
  }

  deleteForm(id: string) {
    if (confirm('Delete this intake form?')) {
      this.store.deleteIntakeForm(id);
    }
  }
}
