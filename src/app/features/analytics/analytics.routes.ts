import { Routes } from '@angular/router';

export const analyticsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./analytics-dashboard.component').then((m) => m.AnalyticsDashboardComponent),
  },
  {
    path: 'risk',
    loadComponent: () => import('./risk-heatmap-full.component').then((m) => m.RiskHeatmapFullComponent),
  },
  {
    path: 'reports',
    loadComponent: () => import('./report-builder.component').then((m) => m.ReportBuilderComponent),
  },
];
