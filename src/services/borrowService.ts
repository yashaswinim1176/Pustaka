import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { Book, BorrowRequest, BorrowRequestType } from '../types';
import { generateSafeId, sanitizeString, SCHEMA_LIMITS } from '../utils/validation';
import { createNotification } from './notificationService';
import { incrementCommunityStat } from './statsService';

export interface CreateBorrowRequestInput {
  book: Book;
  requestType: BorrowRequestType;
  borrowerId: string;
  borrowerName: string;
  borrowDays: number;
  note: string;
}

export async function createBorrowRequest(input: CreateBorrowRequestInput): Promise<string> {
  if (input.book.ownerId === input.borrowerId) {
    throw new Error('You cannot request your own book.');
  }
  if (input.book.availabilityStatus !== 'Available') {
    throw new Error('This book is currently unavailable.');
  }

  const requestId = generateSafeId(input.requestType === 'donation' ? 'don' : 'brw');
  const path = `borrowRequests/${requestId}`;

  try {
    const days =
      input.requestType === 'donation'
        ? 0
        : Math.max(7, Math.min(90, Math.round(input.borrowDays || input.book.defaultBorrowDays || 14)));

    await setDoc(doc(db, 'borrowRequests', requestId), {
      requestId,
      bookId: input.book.bookId,
      bookTitle: sanitizeString(input.book.title, SCHEMA_LIMITS.titleMax),
      requestType: input.requestType,
      borrowerId: input.borrowerId,
      borrowerName: sanitizeString(input.borrowerName, SCHEMA_LIMITS.fullNameMax) || 'Community Reader',
      ownerId: input.book.ownerId,
      ownerName: sanitizeString(input.book.ownerName, SCHEMA_LIMITS.fullNameMax) || 'Book Owner',
      requestStatus: 'Pending',
      note: sanitizeString(input.note, SCHEMA_LIMITS.noteMax),
      handoverDetails: '',
      borrowDays: days,
      requestDate: serverTimestamp(),
      expectedReturnDate: null,
      actualReturnDate: null,
      approvedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    void createNotification({
      userId: input.book.ownerId,
      actorId: input.borrowerId,
      title:
        input.requestType === 'donation'
          ? `New donation request for "${input.book.title}"`
          : `New borrow request for "${input.book.title}"`,
      message: `${input.borrowerName} requested "${input.book.title}". Review and respond from your dashboard.`,
      type: input.requestType === 'donation' ? 'donation_request' : 'borrow_request',
      relatedId: requestId,
    });

    return requestId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Atomic transaction: Approves a borrow/donation request and reserves the physical copy
 * so no two borrowers can be simultaneously approved for the same book.
 */
export async function approveBorrowRequest(
  req: BorrowRequest,
  actorId: string,
  borrowDays: number,
  handoverDetails: string
): Promise<void> {
  const reqRef = doc(db, 'borrowRequests', req.requestId);
  const bookRef = doc(db, 'books', req.bookId);

  try {
    await runTransaction(db, async (tx) => {
      const [reqSnap, bookSnap] = await Promise.all([tx.get(reqRef), tx.get(bookRef)]);
      if (!reqSnap.exists()) throw new Error('Request no longer exists.');
      if (!bookSnap.exists()) throw new Error('Book listing no longer exists.');

      const currentReq = reqSnap.data() as BorrowRequest;
      const currentBook = bookSnap.data() as Book;

      if (currentReq.requestStatus !== 'Pending') {
        throw new Error(`Request is already ${currentReq.requestStatus}.`);
      }
      if (currentBook.availabilityStatus !== 'Available') {
        throw new Error('This book is already reserved or checked out to another reader.');
      }

      const finalDays =
        currentReq.requestType === 'donation'
          ? 0
          : Math.max(7, Math.min(90, Math.round(borrowDays || currentReq.borrowDays || 14)));

      const expectedReturn =
        currentReq.requestType === 'borrow'
          ? Timestamp.fromDate(new Date(Date.now() + finalDays * 24 * 60 * 60 * 1000))
          : null;

      tx.update(reqRef, {
        requestStatus: 'Approved',
        approvedAt: serverTimestamp(),
        expectedReturnDate: expectedReturn,
        borrowDays: finalDays,
        handoverDetails: sanitizeString(handoverDetails, SCHEMA_LIMITS.noteMax),
        updatedAt: serverTimestamp(),
      });

      tx.update(bookRef, {
        availabilityStatus: 'Reserved',
        updatedAt: serverTimestamp(),
      });
    });

    void createNotification({
      userId: req.borrowerId,
      actorId,
      title:
        req.requestType === 'donation'
          ? `Donation approved: "${req.bookTitle}"`
          : `Borrow request approved: "${req.bookTitle}"`,
      message: handoverDetails
        ? `Your request was approved. Handover note: ${handoverDetails}`
        : `Your request for "${req.bookTitle}" was approved. Coordinate a safe public handover with the owner.`,
      type: req.requestType === 'donation' ? 'donation_update' : 'borrow_update',
      relatedId: req.requestId,
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `borrowRequests/${req.requestId}`);
  }
}

export async function rejectBorrowRequest(
  req: BorrowRequest,
  actorId: string,
  reason = ''
): Promise<void> {
  const path = `borrowRequests/${req.requestId}`;
  try {
    await updateDoc(doc(db, 'borrowRequests', req.requestId), {
      requestStatus: 'Rejected',
      handoverDetails: sanitizeString(reason, SCHEMA_LIMITS.noteMax),
      updatedAt: serverTimestamp(),
    });

    void createNotification({
      userId: req.borrowerId,
      actorId,
      title: `Request declined: "${req.bookTitle}"`,
      message: reason
        ? `The owner declined your request for "${req.bookTitle}". Note: ${reason}`
        : `The owner could not fulfill your request for "${req.bookTitle}" right now.`,
      type: req.requestType === 'donation' ? 'donation_update' : 'borrow_update',
      relatedId: req.requestId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelBorrowRequest(req: BorrowRequest, actorId: string): Promise<void> {
  const reqRef = doc(db, 'borrowRequests', req.requestId);
  const bookRef = doc(db, 'books', req.bookId);

  try {
    if (req.requestStatus === 'Approved') {
      await runTransaction(db, async (tx) => {
        const reqSnap = await tx.get(reqRef);
        if (!reqSnap.exists()) throw new Error('Request not found.');
        tx.update(reqRef, {
          requestStatus: 'Cancelled',
          updatedAt: serverTimestamp(),
        });
        tx.update(bookRef, {
          availabilityStatus: 'Available',
          updatedAt: serverTimestamp(),
        });
      });
    } else {
      await updateDoc(reqRef, {
        requestStatus: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
    }

    const recipient = actorId === req.borrowerId ? req.ownerId : req.borrowerId;
    void createNotification({
      userId: recipient,
      actorId,
      title: `Request cancelled: "${req.bookTitle}"`,
      message: `The request for "${req.bookTitle}" has been cancelled.`,
      type: req.requestType === 'donation' ? 'donation_update' : 'borrow_update',
      relatedId: req.requestId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `borrowRequests/${req.requestId}`);
  }
}

/**
 * Atomic handover confirmation:
 * - For 'borrow': Request -> Active, Book -> Borrowed, sets fresh expectedReturnDate.
 * - For 'donation': Request -> Completed, Book -> Donated, increments totalDonationsCompleted.
 */
export async function confirmBorrowHandover(req: BorrowRequest, actorId: string): Promise<void> {
  const reqRef = doc(db, 'borrowRequests', req.requestId);
  const bookRef = doc(db, 'books', req.bookId);

  try {
    await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) throw new Error('Request not found.');
      const currentReq = reqSnap.data() as BorrowRequest;
      if (currentReq.requestStatus !== 'Approved') {
        throw new Error('Only approved requests can be handed over.');
      }

      if (currentReq.requestType === 'donation') {
        tx.update(reqRef, {
          requestStatus: 'Completed',
          updatedAt: serverTimestamp(),
        });
        tx.update(bookRef, {
          availabilityStatus: 'Donated',
          updatedAt: serverTimestamp(),
        });
      } else {
        const days = currentReq.borrowDays || 14;
        const due = Timestamp.fromDate(new Date(Date.now() + days * 24 * 60 * 60 * 1000));
        tx.update(reqRef, {
          requestStatus: 'Active',
          expectedReturnDate: due,
          updatedAt: serverTimestamp(),
        });
        tx.update(bookRef, {
          availabilityStatus: 'Borrowed',
          updatedAt: serverTimestamp(),
        });
      }
    });

    if (req.requestType === 'donation') {
      void incrementCommunityStat('totalDonationsCompleted');
    }

    void createNotification({
      userId: req.borrowerId,
      actorId,
      title:
        req.requestType === 'donation'
          ? `Donation completed: "${req.bookTitle}"`
          : `Book checked out: "${req.bookTitle}"`,
      message:
        req.requestType === 'donation'
          ? `Handover confirmed for "${req.bookTitle}". Happy reading!`
          : `Handover confirmed for "${req.bookTitle}". Enjoy your read and return by the due date.`,
      type: req.requestType === 'donation' ? 'donation_update' : 'borrow_update',
      relatedId: req.requestId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `borrowRequests/${req.requestId}`);
  }
}

/**
 * Atomic return confirmation: Request -> Returned, Book -> Available.
 */
export async function confirmBookReturn(req: BorrowRequest, actorId: string): Promise<void> {
  const reqRef = doc(db, 'borrowRequests', req.requestId);
  const bookRef = doc(db, 'books', req.bookId);

  try {
    await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) throw new Error('Request not found.');
      tx.update(reqRef, {
        requestStatus: 'Returned',
        actualReturnDate: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.update(bookRef, {
        availabilityStatus: 'Available',
        updatedAt: serverTimestamp(),
      });
    });

    void incrementCommunityStat('totalBorrowsCompleted');

    void createNotification({
      userId: req.borrowerId,
      actorId,
      title: `Return confirmed: "${req.bookTitle}"`,
      message: `Thank you for returning "${req.bookTitle}". The book is now available for the next reader.`,
      type: 'borrow_update',
      relatedId: req.requestId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `borrowRequests/${req.requestId}`);
  }
}

export async function markBorrowOverdue(req: BorrowRequest, actorId: string): Promise<void> {
  const path = `borrowRequests/${req.requestId}`;
  try {
    await updateDoc(doc(db, 'borrowRequests', req.requestId), {
      requestStatus: 'Overdue',
      updatedAt: serverTimestamp(),
    });

    void createNotification({
      userId: req.borrowerId,
      actorId,
      title: `Return reminder: "${req.bookTitle}" is overdue`,
      message: `Please coordinate with ${req.ownerName} to return "${req.bookTitle}" soon.`,
      type: 'borrow_update',
      relatedId: req.requestId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listBorrowerRequests(borrowerId: string): Promise<BorrowRequest[]> {
  const path = 'borrowRequests';
  try {
    const q = query(collection(db, 'borrowRequests'), where('borrowerId', '==', borrowerId), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as BorrowRequest)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listOwnerBorrowRequests(ownerId: string): Promise<BorrowRequest[]> {
  const path = 'borrowRequests';
  try {
    const q = query(collection(db, 'borrowRequests'), where('ownerId', '==', ownerId), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as BorrowRequest)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllBorrowRequestsForAdmin(): Promise<BorrowRequest[]> {
  const path = 'borrowRequests';
  try {
    const q = query(collection(db, 'borrowRequests'), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as BorrowRequest)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
