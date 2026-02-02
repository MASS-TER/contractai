import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  Firestore,
  doc,
  getDoc,
  addDoc,
  collection,
  collectionGroup,
  getDocs,
  query,
  where,
} from '@angular/fire/firestore';
import { IntakeFormField } from '../../shared/models/workflow.model';

@Component({
  selector: 'app-intake-form-public',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="min-h-screen bg-gray-50 py-12">
      <div class="mx-auto max-w-2xl px-4">
        @if (loading()) {
          <div class="flex justify-center py-12">
            <div class="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          </div>
        } @else if (notFound()) {
          <div class="text-center py-12">
            <h1 class="text-2xl font-bold text-gray-900">Form Not Found</h1>
            <p class="mt-2 text-sm text-gray-500">This intake form is not available.</p>
          </div>
        } @else if (submitted()) {
          <div class="rounded-lg bg-white border border-gray-200 p-8 text-center">
            <div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <svg class="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
            </div>
            <h2 class="text-xl font-bold text-gray-900">Submitted Successfully</h2>
            <p class="mt-2 text-sm text-gray-500">Your request has been submitted and is being reviewed.</p>
          </div>
        } @else {
          <div class="rounded-lg bg-white border border-gray-200 p-8 space-y-6">
            <div>
              <h1 class="text-2xl font-bold text-gray-900">{{ formName() }}</h1>
              <p class="mt-1 text-sm text-gray-500">Please fill out the form below to submit your request.</p>
            </div>

            @for (field of fields(); track field.key) {
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  {{ field.label }}
                  @if (field.required) { <span class="text-red-500">*</span> }
                </label>
                @if (field.type === 'textarea') {
                  <textarea [(ngModel)]="formData[field.key]" rows="3" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"></textarea>
                } @else if (field.type === 'select') {
                  <select [(ngModel)]="formData[field.key]" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                    <option value="">Select...</option>
                    @for (opt of field.options; track opt) {
                      <option [value]="opt">{{ opt }}</option>
                    }
                  </select>
                } @else {
                  <input [(ngModel)]="formData[field.key]" [type]="field.type" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
                }
              </div>
            }

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Your Email <span class="text-red-500">*</span></label>
              <input [(ngModel)]="submitterEmail" type="email" class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>

            <button
              (click)="submit()"
              [disabled]="submitting()"
              class="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {{ submitting() ? 'Submitting...' : 'Submit Request' }}
            </button>
          </div>
          <p class="mt-4 text-center text-xs text-gray-400">Powered by Pactly CLM</p>
        }
      </div>
    </div>
  `,
})
export class IntakeFormPublicComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private firestore = inject(Firestore);

  loading = signal(true);
  notFound = signal(false);
  submitted = signal(false);
  submitting = signal(false);

  formName = signal('');
  fields = signal<IntakeFormField[]>([]);
  formData: Record<string, any> = {};
  submitterEmail = '';

  private orgId = '';
  private formId = '';

  async ngOnInit() {
    this.formId = this.route.snapshot.paramMap.get('formId') ?? '';
    if (!this.formId) {
      this.loading.set(false);
      this.notFound.set(true);
      return;
    }

    // Find the form across orgs (public forms)
    const formsQuery = query(
      collectionGroup(this.firestore, 'intakeForms'),
      where('isPublic', '==', true),
    );
    const snap = await getDocs(formsQuery);
    const formDoc = snap.docs.find((d) => d.id === this.formId);

    if (!formDoc) {
      this.loading.set(false);
      this.notFound.set(true);
      return;
    }

    const data = formDoc.data();
    this.formName.set(data['name'] ?? 'Intake Form');
    this.fields.set((data['fields'] ?? []) as IntakeFormField[]);

    // Extract orgId from path: organizations/{orgId}/intakeForms/{formId}
    const pathParts = formDoc.ref.path.split('/');
    this.orgId = pathParts[1];

    this.loading.set(false);
  }

  async submit() {
    if (!this.submitterEmail || this.submitting()) return;
    this.submitting.set(true);

    await addDoc(
      collection(this.firestore, 'organizations', this.orgId, 'intakeSubmissions'),
      {
        formId: this.formId,
        data: this.formData,
        submittedBy: this.submitterEmail,
        status: 'pending',
        contractId: null,
        createdAt: new Date(),
      },
    );

    this.submitting.set(false);
    this.submitted.set(true);
  }
}
