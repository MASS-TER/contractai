import { Routes } from '@angular/router';

export const templatesRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./template-list.component').then((m) => m.TemplateListComponent),
  },
  {
    path: 'new',
    loadComponent: () => import('./template-builder/template-builder.component').then((m) => m.TemplateBuilderComponent),
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./template-builder/template-builder.component').then((m) => m.TemplateBuilderComponent),
  },
  {
    path: 'clauses',
    loadComponent: () => import('./clause-library/clause-library.component').then((m) => m.ClauseLibraryComponent),
  },
  {
    path: 'clauses/:id',
    loadComponent: () => import('./clause-library/clause-editor.component').then((m) => m.ClauseEditorComponent),
  },
];
