import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import {
  AvailabilityStatus,
  Book,
  BookCategory,
  BookCondition,
  SharingType,
} from '../types';
import { DEMO_BOOKS_SEED } from '../utils/demoBooks';
import {
  createDemoBookListing,
  deleteDemoBookListing,
  getDemoBookById,
  isDemoId,
  listDemoBooksByOwner,
  listPublicDemoBooks,
  updateDemoBookListing,
} from '../utils/demoStore';
import { generateSafeId, sanitizeString, SCHEMA_LIMITS } from '../utils/validation';

export interface CreateBookInput {
  title: string;
  author: string;
  description: string;
  category: BookCategory;
  condition: BookCondition;
  coverImageUrl: string;
  isbn: string;
  ownerId: string;
  ownerName: string;
  ownerEmail?: string;
  city: string;
  state: string;
  pincode: string;
  sharingType: SharingType;
  defaultBorrowDays: number;
  isDemo?: boolean;
}

export async function createBookListing(input: CreateBookInput): Promise<string> {
  if (isDemoId(input.ownerId)) {
    return createDemoBookListing({
      title: input.title,
      author: input.author,
      description: input.description,
      category: input.category,
      condition: input.condition,
      coverImageUrl: input.coverImageUrl,
      isbn: input.isbn,
      ownerId: input.ownerId,
      ownerName: input.ownerName,
      ownerEmail: input.ownerEmail,
      city: input.city,
      state: input.state,
      pincode: input.pincode,
      sharingType: input.sharingType,
      defaultBorrowDays: input.defaultBorrowDays,
    });
  }

  const bookId = generateSafeId('book');
  const path = `books/${bookId}`;
  try {
    const borrowDays =
      input.sharingType === 'Free Donation'
        ? 0
        : Math.max(7, Math.min(90, Math.round(input.defaultBorrowDays || 14)));

    await setDoc(doc(db, 'books', bookId), {
      bookId,
      title: sanitizeString(input.title, SCHEMA_LIMITS.titleMax),
      author: sanitizeString(input.author, SCHEMA_LIMITS.authorMax),
      description: sanitizeString(input.description, SCHEMA_LIMITS.descriptionMax),
      category: input.category,
      condition: input.condition,
      coverImageUrl: sanitizeString(input.coverImageUrl, SCHEMA_LIMITS.urlMax),
      isbn: sanitizeString(input.isbn, SCHEMA_LIMITS.isbnMax),
      ownerId: input.ownerId,
      ownerName: sanitizeString(input.ownerName, SCHEMA_LIMITS.fullNameMax) || 'Community Member',
      city: sanitizeString(input.city, SCHEMA_LIMITS.cityMax),
      state: sanitizeString(input.state, SCHEMA_LIMITS.stateMax),
      pincode: sanitizeString(input.pincode, SCHEMA_LIMITS.pincodeMax),
      sharingType: input.sharingType,
      availabilityStatus: 'Available' as AvailabilityStatus,
      defaultBorrowDays: borrowDays,
      isPublic: true,
      isDemo: Boolean(input.isDemo),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return bookId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface UpdateBookInput {
  title: string;
  author: string;
  description: string;
  category: BookCategory;
  condition: BookCondition;
  coverImageUrl: string;
  isbn: string;
  city: string;
  state: string;
  pincode: string;
  sharingType: SharingType;
  availabilityStatus: AvailabilityStatus;
  defaultBorrowDays: number;
  isPublic?: boolean;
}

export async function updateBookListing(bookId: string, input: UpdateBookInput): Promise<void> {
  if (isDemoId(bookId)) {
    updateDemoBookListing(bookId, input);
    return;
  }
  const path = `books/${bookId}`;
  try {
    const borrowDays =
      input.sharingType === 'Free Donation'
        ? 0
        : Math.max(7, Math.min(90, Math.round(input.defaultBorrowDays || 14)));

    await updateDoc(doc(db, 'books', bookId), {
      title: sanitizeString(input.title, SCHEMA_LIMITS.titleMax),
      author: sanitizeString(input.author, SCHEMA_LIMITS.authorMax),
      description: sanitizeString(input.description, SCHEMA_LIMITS.descriptionMax),
      category: input.category,
      condition: input.condition,
      coverImageUrl: sanitizeString(input.coverImageUrl, SCHEMA_LIMITS.urlMax),
      isbn: sanitizeString(input.isbn, SCHEMA_LIMITS.isbnMax),
      city: sanitizeString(input.city, SCHEMA_LIMITS.cityMax),
      state: sanitizeString(input.state, SCHEMA_LIMITS.stateMax),
      pincode: sanitizeString(input.pincode, SCHEMA_LIMITS.pincodeMax),
      sharingType: input.sharingType,
      availabilityStatus: input.availabilityStatus,
      defaultBorrowDays: borrowDays,
      isPublic: input.isPublic ?? input.availabilityStatus !== 'Removed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBookStatus(
  bookId: string,
  availabilityStatus: AvailabilityStatus,
  isPublic?: boolean
): Promise<void> {
  if (isDemoId(bookId)) {
    const existing = getDemoBookById(bookId);
    if (existing) {
      updateDemoBookListing(bookId, {
        title: existing.title,
        author: existing.author,
        description: existing.description,
        category: existing.category,
        condition: existing.condition,
        coverImageUrl: existing.coverImageUrl,
        isbn: existing.isbn,
        city: existing.city,
        state: existing.state,
        pincode: existing.pincode,
        sharingType: existing.sharingType,
        availabilityStatus,
        defaultBorrowDays: existing.defaultBorrowDays,
        isPublic: isPublic ?? availabilityStatus !== 'Removed',
      });
    }
    return;
  }
  const path = `books/${bookId}`;
  try {
    await updateDoc(doc(db, 'books', bookId), {
      availabilityStatus,
      isPublic: isPublic ?? availabilityStatus !== 'Removed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookListing(bookId: string): Promise<void> {
  if (isDemoId(bookId)) {
    deleteDemoBookListing(bookId);
    return;
  }
  const path = `books/${bookId}`;
  try {
    await deleteDoc(doc(db, 'books', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getBookById(bookId: string): Promise<Book | null> {
  if (isDemoId(bookId)) {
    return getDemoBookById(bookId);
  }
  const path = `books/${bookId}`;
  try {
    const snap = await getDoc(doc(db, 'books', bookId));
    if (snap.exists()) {
      return snap.data() as Book;
    }
    return getDemoBookById(bookId);
  } catch (error) {
    const demoFallback = getDemoBookById(bookId);
    if (demoFallback) return demoFallback;
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listPublicBooks(maxItems = 150): Promise<Book[]> {
  let remoteBooks: Book[] = [];
  if (db) {
    try {
      const q = query(collection(db, 'books'), where('isPublic', '==', true), limit(maxItems));
      const snap = await getDocs(q);
      remoteBooks = snap.docs.map((d) => d.data() as Book);
    } catch (error) {
      // If Firestore is offline or unreachable due to network issues, continue with demo books
      console.warn('Firestore public book query unavailable, including India demo catalogue:', error);
    }
  }

  const remoteKeys = new Set(
    remoteBooks
      .filter((b) => b.isDemo)
      .map((b) => `${b.title.trim().toLowerCase()}::${b.city.trim().toLowerCase()}`)
  );
  const remoteIds = new Set(remoteBooks.map((b) => b.bookId));

  const demoBooks = listPublicDemoBooks().filter((d) => {
    if (remoteIds.has(d.bookId)) return false;
    const key = `${d.title.trim().toLowerCase()}::${d.city.trim().toLowerCase()}`;
    return !remoteKeys.has(key);
  });

  return [...remoteBooks, ...demoBooks]
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))
    .slice(0, maxItems);
}

export async function listBooksByOwner(ownerId: string): Promise<Book[]> {
  if (isDemoId(ownerId)) {
    return listDemoBooksByOwner(ownerId);
  }
  const path = 'books';
  let remoteBooks: Book[] = [];
  if (db) {
    try {
      const q = query(collection(db, 'books'), where('ownerId', '==', ownerId), limit(100));
      const snap = await getDocs(q);
      remoteBooks = snap.docs.map((d) => d.data() as Book);
    } catch (error) {
      const localOwn = listDemoBooksByOwner(ownerId);
      if (localOwn.length > 0) return localOwn;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
  const localOwn = listDemoBooksByOwner(ownerId);
  const remoteIds = new Set(remoteBooks.map((b) => b.bookId));
  return [...remoteBooks, ...localOwn.filter((b) => !remoteIds.has(b.bookId))].sort(
    (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
  );
}

export async function listAllBooksForAdmin(): Promise<Book[]> {
  const path = 'books';
  try {
    const q = query(collection(db, 'books'), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Book)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Explicit developer/tester action to seed the 14 sample books into Firestore.
 * Clearly marks every seeded record with `isDemo: true` and uses deterministic IDs
 * scoped to the seeder so duplicate clicks are idempotent and easily removable.
 */
export async function seedDemoBooks(ownerId: string, ownerName: string): Promise<number> {
  if (isDemoId(ownerId)) {
    return 0;
  }
  const path = 'books';
  try {
    const existingSnap = await getDocs(
      query(collection(db, 'books'), where('ownerId', '==', ownerId), where('isDemo', '==', true), limit(20))
    );
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);
    let createdCount = 0;

    for (const seed of DEMO_BOOKS_SEED) {
      const bookId = `${seed.slug}_${ownerId.slice(0, 8)}`;
      if (existingIds.has(bookId)) continue;

      batch.set(doc(db, 'books', bookId), {
        bookId,
        title: seed.title,
        author: seed.author,
        description: seed.description,
        category: seed.category,
        condition: seed.condition,
        coverImageUrl: seed.coverImageUrl,
        isbn: seed.isbn,
        ownerId,
        ownerName: sanitizeString(ownerName || 'Pustaka Demo Shelf', SCHEMA_LIMITS.fullNameMax),
        city: seed.city,
        state: seed.state,
        pincode: seed.pincode,
        sharingType: seed.sharingType,
        availabilityStatus: 'Available' as AvailabilityStatus,
        defaultBorrowDays: seed.defaultBorrowDays,
        isPublic: true,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdCount++;
    }

    if (createdCount > 0) {
      await batch.commit();
    }
    return createdCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeDemoBooks(ownerId: string, isAdmin: boolean): Promise<number> {
  const path = 'books';
  try {
    const q = isAdmin
      ? query(collection(db, 'books'), where('isDemo', '==', true), limit(100))
      : query(collection(db, 'books'), where('ownerId', '==', ownerId), where('isDemo', '==', true), limit(100));

    const snap = await getDocs(q);
    if (snap.empty) return 0;

    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
