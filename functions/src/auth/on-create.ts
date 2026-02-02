import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import * as admin from 'firebase-admin';

export const onMemberCreated = onDocumentCreated(
  'organizations/{orgId}/members/{userId}',
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;

    const data = snapshot.data();
    const { orgId, userId } = event.params;

    try {
      await admin.auth().setCustomUserClaims(userId, {
        orgId,
        role: data.role ?? 'viewer',
      });
    } catch (error) {
      console.error(`Failed to set claims for user ${userId}:`, error);
    }
  }
);
