import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Firestore, doc, getDoc, updateDoc } from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-branding',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="space-y-6">
      <p class="text-sm text-gray-500">Customize the platform appearance with your brand.</p>

      <div class="bg-white rounded-lg border border-gray-200 p-6 space-y-5">
        <!-- Logo -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Company Logo</label>
          <div class="flex items-center gap-4">
            @if (logoUrl()) {
              <img [src]="logoUrl()" alt="Logo" class="h-12 w-12 rounded-lg object-contain border border-gray-200" />
            } @else {
              <div class="h-12 w-12 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 text-xs">Logo</div>
            }
            <label class="cursor-pointer rounded-md bg-gray-100 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-200">
              Upload Logo
              <input type="file" accept="image/*" (change)="onLogoUpload($event)" class="hidden" />
            </label>
          </div>
        </div>

        <!-- Company Name -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
          <input [(ngModel)]="companyName" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
        </div>

        <!-- Primary Color -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Primary Color</label>
          <div class="flex items-center gap-3">
            <input type="color" [(ngModel)]="primaryColor" class="h-10 w-10 cursor-pointer rounded border-0" />
            <input [(ngModel)]="primaryColor" class="w-32 rounded-md border border-gray-300 px-3 py-2 text-sm font-mono" />
          </div>
        </div>

        <!-- Preview -->
        <div class="rounded-lg border border-gray-200 p-4">
          <p class="text-xs font-medium text-gray-500 mb-2">Preview</p>
          <div class="flex items-center gap-3 rounded-lg bg-gray-900 p-3">
            @if (logoUrl()) {
              <img [src]="logoUrl()" alt="" class="h-8 w-8 rounded" />
            }
            <span class="text-sm font-bold text-white">{{ companyName || 'Your Company' }}</span>
          </div>
          <div class="mt-2 flex gap-2">
            <div [style.background-color]="primaryColor" class="h-8 w-24 rounded text-xs text-white flex items-center justify-center font-medium">Primary</div>
          </div>
        </div>

        <button
          (click)="save()"
          [disabled]="saving()"
          class="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >{{ saving() ? 'Saving...' : 'Save Branding' }}</button>
      </div>
    </div>
  `,
})
export class BrandingComponent implements OnInit {
  private firestore = inject(Firestore);
  private storage = inject(Storage);
  private authService = inject(AuthService);

  logoUrl = signal('');
  companyName = '';
  primaryColor = '#4F46E5';
  saving = signal(false);

  async ngOnInit() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    const orgDoc = await getDoc(doc(this.firestore, 'organizations', orgId));
    const branding = orgDoc.data()?.['settings']?.['branding'];
    if (branding) {
      this.logoUrl.set(branding.logo ?? '');
      this.companyName = branding.companyName ?? '';
      this.primaryColor = branding.primaryColor ?? '#4F46E5';
    }
  }

  async onLogoUpload(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;

    const storageRef = ref(this.storage, `organizations/${orgId}/branding/logo`);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    this.logoUrl.set(url);
  }

  async save() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    this.saving.set(true);
    await updateDoc(doc(this.firestore, 'organizations', orgId), {
      'settings.branding': {
        logo: this.logoUrl(),
        companyName: this.companyName,
        primaryColor: this.primaryColor,
      },
    });
    document.documentElement.style.setProperty('--brand-primary', this.primaryColor);
    this.saving.set(false);
  }
}
