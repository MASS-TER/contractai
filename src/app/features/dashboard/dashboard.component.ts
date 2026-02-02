import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  template: `
    <div class="p-6">
      <h1 class="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p class="mt-2 text-gray-600">Welcome to Pactly CLM</p>
      <div class="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h3 class="text-sm font-medium text-gray-500">Total Contracts</h3>
          <p class="mt-2 text-3xl font-bold text-gray-900">0</p>
        </div>
        <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h3 class="text-sm font-medium text-gray-500">Pending Tasks</h3>
          <p class="mt-2 text-3xl font-bold text-gray-900">0</p>
        </div>
        <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <h3 class="text-sm font-medium text-gray-500">Upcoming Renewals</h3>
          <p class="mt-2 text-3xl font-bold text-gray-900">0</p>
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent {}
