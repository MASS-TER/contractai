import { Injectable, inject, signal, computed, OnDestroy } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  updateDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  writeBatch,
} from '@angular/fire/firestore';
import { AuthService } from '../auth/auth.service';

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  contractId?: string;
  projectId?: string;
  createdAt: any;
}

@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  notifications = signal<AppNotification[]>([]);
  unreadCount = computed(() => this.notifications().filter((n) => !n.read).length);

  private unsubscribe: (() => void) | null = null;

  startListening() {
    // Clean up any existing listener to prevent duplicates
    this.stopListening();

    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;

    const q = query(
      collection(this.firestore, 'organizations', orgId, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );

    this.unsubscribe = onSnapshot(q, (snap) => {
      const notifications = snap.docs.map(
        (d) => ({ id: d.id, ...d.data() }) as AppNotification,
      );
      this.notifications.set(notifications);
    });
  }

  stopListening() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }

  ngOnDestroy() {
    this.stopListening();
  }

  async markAsRead(notificationId: string) {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    await updateDoc(
      doc(this.firestore, 'organizations', orgId, 'notifications', notificationId),
      { read: true },
    );
  }

  async markAllAsRead() {
    const orgId = this.authService.currentUser()?.orgId;
    if (!orgId) return;
    const unread = this.notifications().filter((n) => !n.read);
    if (unread.length === 0) return;

    // Use batched write for performance (parallel instead of sequential)
    const batch = writeBatch(this.firestore);
    for (const n of unread) {
      batch.update(
        doc(this.firestore, 'organizations', orgId, 'notifications', n.id),
        { read: true },
      );
    }
    await batch.commit();
  }
}
