import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TemplatesStore } from './stores/templates.store';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-template-list',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Templates</h1>
          <p class="text-sm text-gray-500 mt-1">Manage contract templates and clause library</p>
        </div>
        <div class="flex gap-3">
          <a routerLink="clauses" class="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Clause Library
          </a>
          <a routerLink="new" class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            + New Template
          </a>
        </div>
      </div>

      @if (store.loading()) {
        <div class="flex justify-center py-12">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      } @else {
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (tpl of store.activeTemplates(); track tpl.id) {
            <div class="rounded-lg border border-gray-200 bg-white p-5 hover:shadow-md transition-shadow">
              <div class="flex items-start justify-between">
                <div>
                  <h3 class="text-sm font-semibold text-gray-900">{{ tpl.name }}</h3>
                  <p class="mt-1 text-xs text-gray-500 line-clamp-2">{{ tpl.description }}</p>
                </div>
                <span class="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                  {{ tpl.category }}
                </span>
              </div>
              <div class="mt-4 flex items-center justify-between text-xs text-gray-400">
                <span>{{ tpl.variables.length }} variables</span>
                <span>{{ tpl.createdAt | date:'mediumDate' }}</span>
              </div>
              <div class="mt-3 flex gap-2">
                <a [routerLink]="[tpl.id, 'edit']" class="flex-1 rounded-md bg-gray-100 px-3 py-1.5 text-center text-xs font-medium text-gray-700 hover:bg-gray-200">
                  Edit
                </a>
                <button (click)="deleteTemplate(tpl.id)" class="rounded-md px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </div>
          } @empty {
            <div class="col-span-full text-center py-12 text-gray-400">
              No templates yet. Create your first template to get started.
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class TemplateListComponent implements OnInit {
  readonly store = inject(TemplatesStore);

  ngOnInit() {
    this.store.loadTemplates();
  }

  deleteTemplate(id: string) {
    if (confirm('Delete this template?')) {
      this.store.deleteTemplate(id);
    }
  }
}
