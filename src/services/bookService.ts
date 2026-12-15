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
  city: string;
  state: string;
  pincode: string;
  sharingType: SharingType;
  defaultBorrowDays: number;
  isDemo?: boolean;
}

export async function createBookListing(input: CreateBookInput): Promise<string> {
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
  const path = `books/${bookId}`;
  try {
    await deleteDoc(doc(db, 'books', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getBookById(bookId: string): Promise<Book | null> {
  const path = `books/${bookId}`;
  try {
    const snap = await getDoc(doc(db, 'books', bookId));
    if (!snap.exists()) return null;
    return snap.data() as Book;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listPublicBooks(maxItems = 120): Promise<Book[]> {
  const path = 'books';
  try {
    const q = query(collection(db, 'books'), where('isPublic', '==', true), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Book)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listBooksByOwner(ownerId: string): Promise<Book[]> {
  const path = 'books';
  try {
    const q = query(collection(db, 'books'), where('ownerId', '==', ownerId), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Book)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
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
