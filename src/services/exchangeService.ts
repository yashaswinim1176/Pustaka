import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { Book, ExchangeRequest } from '../types';
import { generateSafeId, sanitizeString, SCHEMA_LIMITS } from '../utils/validation';
import {
  acceptDemoExchangeRequest,
  cancelDemoExchangeRequest,
  completeDemoExchangeRequest,
  createDemoExchangeRequest,
  isDemoId,
  listDemoIncomingExchanges,
  listDemoOutgoingExchanges,
  rejectDemoExchangeRequest,
} from '../utils/demoStore';
import { createNotification } from './notificationService';
import { incrementCommunityStat } from './statsService';

export interface CreateExchangeInput {
  requestedBook: Book;
  offeredBook: Book;
  requesterId: string;
  requesterName: string;
  note: string;
}

export async function createExchangeRequest(input: CreateExchangeInput): Promise<string> {
  if (input.requestedBook.ownerId === input.requesterId) {
    throw new Error('You cannot exchange with your own book.');
  }
  if (input.offeredBook.ownerId !== input.requesterId) {
    throw new Error('You can only offer a book that you own.');
  }
  if (input.requestedBook.sharingType !== 'Exchange') {
    throw new Error('This book is not listed for exchange.');
  }
  if (
    input.requestedBook.availabilityStatus !== 'Available' ||
    input.offeredBook.availabilityStatus !== 'Available'
  ) {
    throw new Error('Both books must be currently available to propose an exchange.');
  }

  if (
    isDemoId(input.requestedBook.bookId) ||
    isDemoId(input.offeredBook.bookId) ||
    isDemoId(input.requesterId) ||
    isDemoId(input.requestedBook.ownerId)
  ) {
    return createDemoExchangeRequest(input);
  }

  const exchangeId = generateSafeId('exc');
  const path = `exchangeRequests/${exchangeId}`;

  try {
    await setDoc(doc(db, 'exchangeRequests', exchangeId), {
      exchangeId,
      requestedBookId: input.requestedBook.bookId,
      requestedBookTitle: sanitizeString(input.requestedBook.title, SCHEMA_LIMITS.titleMax),
      offeredBookId: input.offeredBook.bookId,
      offeredBookTitle: sanitizeString(input.offeredBook.title, SCHEMA_LIMITS.titleMax),
      requesterId: input.requesterId,
      requesterName: sanitizeString(input.requesterName, SCHEMA_LIMITS.fullNameMax) || 'Community Reader',
      ownerId: input.requestedBook.ownerId,
      ownerName: sanitizeString(input.requestedBook.ownerName, SCHEMA_LIMITS.fullNameMax) || 'Book Owner',
      status: 'Pending',
      note: sanitizeString(input.note, SCHEMA_LIMITS.noteMax),
      handoverDetails: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      completedAt: null,
    });

    void createNotification({
      userId: input.requestedBook.ownerId,
      actorId: input.requesterId,
      title: `New book exchange proposal for "${input.requestedBook.title}"`,
      message: `${input.requesterName} offered "${input.offeredBook.title}" in exchange for "${input.requestedBook.title}".`,
      type: 'exchange_request',
      relatedId: exchangeId,
    });

    return exchangeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function isDemoExchangeRecord(
  ex: Pick<
    ExchangeRequest,
    'exchangeId' | 'requestedBookId' | 'offeredBookId' | 'requesterId' | 'ownerId'
  >
): boolean {
  return (
    isDemoId(ex.exchangeId) ||
    isDemoId(ex.requestedBookId) ||
    isDemoId(ex.offeredBookId) ||
    isDemoId(ex.requesterId) ||
    isDemoId(ex.ownerId)
  );
}

export async function acceptExchangeRequest(
  exchange: ExchangeRequest,
  actorId: string,
  handoverDetails: string
): Promise<void> {
  if (isDemoExchangeRecord(exchange)) {
    acceptDemoExchangeRequest(exchange.exchangeId, actorId, handoverDetails);
    return;
  }
  const exRef = doc(db, 'exchangeRequests', exchange.exchangeId);
  const requestedBookRef = doc(db, 'books', exchange.requestedBookId);

  try {
    await runTransaction(db, async (tx) => {
      const [exSnap, bookSnap] = await Promise.all([tx.get(exRef), tx.get(requestedBookRef)]);
      if (!exSnap.exists()) throw new Error('Exchange request not found.');
      if (!bookSnap.exists()) throw new Error('Requested book no longer exists.');
      const book = bookSnap.data() as Book;
      if (book.availabilityStatus !== 'Available') {
        throw new Error('This book is no longer available for exchange.');
      }

      tx.update(exRef, {
        status: 'Accepted',
        handoverDetails: sanitizeString(handoverDetails, SCHEMA_LIMITS.noteMax),
        updatedAt: serverTimestamp(),
      });
      tx.update(requestedBookRef, {
        availabilityStatus: 'Reserved',
        updatedAt: serverTimestamp(),
      });
    });

    void createNotification({
      userId: exchange.requesterId,
      actorId,
      title: `Exchange accepted: "${exchange.requestedBookTitle}"`,
      message: handoverDetails
        ? `${exchange.ownerName} accepted your exchange offer! Handover note: ${handoverDetails}`
        : `${exchange.ownerName} accepted your offer of "${exchange.offeredBookTitle}" for "${exchange.requestedBookTitle}".`,
      type: 'exchange_update',
      relatedId: exchange.exchangeId,
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `exchangeRequests/${exchange.exchangeId}`);
  }
}

export async function rejectExchangeRequest(
  exchange: ExchangeRequest,
  actorId: string,
  reason = ''
): Promise<void> {
  if (isDemoExchangeRecord(exchange)) {
    rejectDemoExchangeRequest(exchange.exchangeId, actorId, reason);
    return;
  }
  const path = `exchangeRequests/${exchange.exchangeId}`;
  try {
    await updateDoc(doc(db, 'exchangeRequests', exchange.exchangeId), {
      status: 'Rejected',
      handoverDetails: sanitizeString(reason, SCHEMA_LIMITS.noteMax),
      updatedAt: serverTimestamp(),
    });

    void createNotification({
      userId: exchange.requesterId,
      actorId,
      title: `Exchange declined: "${exchange.requestedBookTitle}"`,
      message: reason
        ? `Your exchange proposal was declined. Note: ${reason}`
        : `Your exchange proposal for "${exchange.requestedBookTitle}" was declined.`,
      type: 'exchange_update',
      relatedId: exchange.exchangeId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelExchangeRequest(
  exchange: ExchangeRequest,
  actorId: string
): Promise<void> {
  if (isDemoExchangeRecord(exchange)) {
    cancelDemoExchangeRequest(exchange.exchangeId, actorId);
    return;
  }
  const exRef = doc(db, 'exchangeRequests', exchange.exchangeId);
  try {
    if (exchange.status === 'Accepted' && actorId === exchange.ownerId) {
      await runTransaction(db, async (tx) => {
        tx.update(exRef, {
          status: 'Cancelled',
          updatedAt: serverTimestamp(),
        });
        tx.update(doc(db, 'books', exchange.requestedBookId), {
          availabilityStatus: 'Available',
          updatedAt: serverTimestamp(),
        });
      });
    } else {
      await updateDoc(exRef, {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
    }

    const recipient = actorId === exchange.requesterId ? exchange.ownerId : exchange.requesterId;
    void createNotification({
      userId: recipient,
      actorId,
      title: `Exchange cancelled: "${exchange.requestedBookTitle}"`,
      message: `The exchange between "${exchange.offeredBookTitle}" and "${exchange.requestedBookTitle}" was cancelled.`,
      type: 'exchange_update',
      relatedId: exchange.exchangeId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `exchangeRequests/${exchange.exchangeId}`);
  }
}

export async function completeExchangeRequest(
  exchange: ExchangeRequest,
  actorId: string
): Promise<void> {
  if (isDemoExchangeRecord(exchange)) {
    completeDemoExchangeRequest(exchange.exchangeId, actorId);
    return;
  }
  const exRef = doc(db, 'exchangeRequests', exchange.exchangeId);
  const ownedBookId =
    actorId === exchange.ownerId ? exchange.requestedBookId : exchange.offeredBookId;

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(exRef);
      if (!snap.exists()) throw new Error('Exchange request not found.');
      tx.update(exRef, {
        status: 'Completed',
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.update(doc(db, 'books', ownedBookId), {
        availabilityStatus: 'Exchanged',
        updatedAt: serverTimestamp(),
      });
    });

    void incrementCommunityStat('totalExchangesCompleted');

    const recipient = actorId === exchange.requesterId ? exchange.ownerId : exchange.requesterId;
    void createNotification({
      userId: recipient,
      actorId,
      title: `Exchange completed: "${exchange.requestedBookTitle}"`,
      message: `Book handover confirmed! Remember to update your own book status if needed. Happy reading!`,
      type: 'exchange_update',
      relatedId: exchange.exchangeId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `exchangeRequests/${exchange.exchangeId}`);
  }
}

export async function listOutgoingExchanges(requesterId: string): Promise<ExchangeRequest[]> {
  if (isDemoId(requesterId)) {
    return listDemoOutgoingExchanges(requesterId);
  }
  const demoExchanges = listDemoOutgoingExchanges(requesterId);
  const path = 'exchangeRequests';
  let remote: ExchangeRequest[] = [];
  if (db) {
    try {
      const q = query(
        collection(db, 'exchangeRequests'),
        where('requesterId', '==', requesterId),
        limit(100)
      );
      const snap = await getDocs(q);
      remote = snap.docs.map((d) => d.data() as ExchangeRequest);
    } catch (error) {
      if (demoExchanges.length > 0) return demoExchanges;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
  return [...remote, ...demoExchanges].sort(
    (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
  );
}

export async function listIncomingExchanges(ownerId: string): Promise<ExchangeRequest[]> {
  if (isDemoId(ownerId)) {
    return listDemoIncomingExchanges(ownerId);
  }
  const demoExchanges = listDemoIncomingExchanges(ownerId);
  const path = 'exchangeRequests';
  let remote: ExchangeRequest[] = [];
  if (db) {
    try {
      const q = query(collection(db, 'exchangeRequests'), where('ownerId', '==', ownerId), limit(100));
      const snap = await getDocs(q);
      remote = snap.docs.map((d) => d.data() as ExchangeRequest);
    } catch (error) {
      if (demoExchanges.length > 0) return demoExchanges;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
  return [...remote, ...demoExchanges].sort(
    (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
  );
}

export async function listAllExchangesForAdmin(): Promise<ExchangeRequest[]> {
  const path = 'exchangeRequests';
  try {
    const q = query(collection(db, 'exchangeRequests'), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ExchangeRequest)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
