import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { NotificationItem, NotificationType } from '../types';
import { generateSafeId, sanitizeString } from '../utils/validation';
import {
  deleteDemoNotification,
  isDemoId,
  markDemoNotificationRead,
} from '../utils/demoStore';

export interface CreateNotificationInput {
  userId: string;
  actorId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedId?: string;
}

export async function createNotification(input: CreateNotificationInput): Promise<void> {
  const notificationId = generateSafeId('notif');
  const path = `notifications/${notificationId}`;
  try {
    await setDoc(doc(db, 'notifications', notificationId), {
      notificationId,
      userId: input.userId,
      actorId: input.actorId,
      title: sanitizeString(input.title, 150),
      message: sanitizeString(input.message, 500),
      type: input.type,
      relatedId: sanitizeString(input.relatedId || '', 128),
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeUserNotifications(
  userId: string,
  onData: (items: NotificationItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'notifications';
  const q = query(collection(db, 'notifications'), where('userId', '==', userId), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as NotificationItem)
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  if (isDemoId(notificationId)) {
    markDemoNotificationRead(notificationId);
    return;
  }
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      isRead: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNotification(notificationId: string): Promise<void> {
  if (isDemoId(notificationId)) {
    deleteDemoNotification(notificationId);
    return;
  }
  const path = `notifications/${notificationId}`;
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
