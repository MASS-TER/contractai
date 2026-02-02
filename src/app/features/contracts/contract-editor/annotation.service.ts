import { Injectable, inject, signal, computed, NgZone } from '@angular/core';
import {
  Firestore,
  collection,
  addDoc,
  doc,
  updateDoc,
  onSnapshot,
  type Unsubscribe,
} from '@angular/fire/firestore';
import {
  Annotation,
  AnnotationStatus,
  AnnotationType,
} from '../../../shared/models/contract.model';

export interface AnnotationEntity extends Annotation {
  id: string;
}

@Injectable({ providedIn: 'root' })
export class AnnotationService {
  private readonly firestore = inject(Firestore);
  private readonly ngZone = inject(NgZone);

  /** Internal writable signal for all annotations. */
  private readonly annotationsSignal = signal<AnnotationEntity[]>([]);

  /** Active Firestore snapshot listener unsubscribe callback. */
  private unsubscribe: Unsubscribe | null = null;

  /** Read-only signal of all annotations. */
  readonly annotations = this.annotationsSignal.asReadonly();

  /** Filtered signals by annotation type. */
  readonly comments = computed(() =>
    this.annotationsSignal().filter((a) => a.type === 'comment'),
  );

  readonly suggestions = computed(() =>
    this.annotationsSignal().filter((a) => a.type === 'suggestion'),
  );

  readonly highlights = computed(() =>
    this.annotationsSignal().filter((a) => a.type === 'highlight'),
  );

  readonly redlines = computed(() =>
    this.annotationsSignal().filter((a) => a.type === 'redline'),
  );

  /**
   * Start listening to annotations for a specific contract in real-time.
   * Replaces any existing listener.
   */
  loadAnnotations(orgId: string, projectId: string, contractId: string): void {
    // Tear down any existing listener
    this.stopListening();

    const colRef = collection(
      this.firestore,
      'organizations',
      orgId,
      'projects',
      projectId,
      'contracts',
      contractId,
      'annotations',
    );

    // Run listener outside Angular zone to avoid excessive change detection.
    this.ngZone.runOutsideAngular(() => {
      this.unsubscribe = onSnapshot(
        colRef,
        (snapshot) => {
          const annotations: AnnotationEntity[] = snapshot.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          })) as AnnotationEntity[];

          // Sort by createdAt descending (newest first)
          annotations.sort((a, b) => {
            const aTime = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
            const bTime = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
            return bTime - aTime;
          });

          this.annotationsSignal.set(annotations);
        },
        (error) => {
          console.error('[AnnotationService] Snapshot listener error:', error);
        },
      );
    });
  }

  /**
   * Create a new annotation in Firestore.
   * Returns the generated document ID.
   */
  async createAnnotation(
    orgId: string,
    projectId: string,
    contractId: string,
    annotation: Partial<Annotation>,
  ): Promise<string> {
    const colRef = collection(
      this.firestore,
      'organizations',
      orgId,
      'projects',
      projectId,
      'contracts',
      contractId,
      'annotations',
    );

    const data: Record<string, unknown> = {
      type: annotation.type ?? ('comment' as AnnotationType),
      content: annotation.content ?? '',
      authorId: annotation.authorId ?? '',
      authorEmail: annotation.authorEmail ?? '',
      authorRole: annotation.authorRole ?? 'internal',
      status: annotation.status ?? 'open',
      pageNumber: annotation.pageNumber ?? null,
      coordinates: annotation.coordinates ?? null,
      textRange: annotation.textRange ?? null,
      createdAt: annotation.createdAt ?? new Date(),
    };

    const docRef = await addDoc(colRef, data);
    return docRef.id;
  }

  /**
   * Update the status of an existing annotation.
   */
  async updateAnnotationStatus(
    orgId: string,
    projectId: string,
    contractId: string,
    annotationId: string,
    status: AnnotationStatus,
  ): Promise<void> {
    const docRef = doc(
      this.firestore,
      'organizations',
      orgId,
      'projects',
      projectId,
      'contracts',
      contractId,
      'annotations',
      annotationId,
    );

    await updateDoc(docRef, { status });
  }

  /**
   * Stop listening to Firestore snapshot updates and clear state.
   */
  stopListening(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    this.annotationsSignal.set([]);
  }
}
