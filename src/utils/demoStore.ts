import { Timestamp } from 'firebase/firestore';
import {
  AvailabilityStatus,
  Book,
  BookCategory,
  BookCondition,
  BorrowRequest,
  BorrowRequestStatus,
  BorrowRequestType,
  ContactPreference,
  ExchangeRequest,
  ExchangeStatus,
  NotificationItem,
  NotificationType,
  SharingType,
  SupportedLanguage,
  UserProfile,
} from '../types';
import {
  DEMO_ACCOUNTS,
  DEMO_ACCOUNTS_BY_UID,
  DEMO_BOOKS_SEED,
  DEMO_READER_STARTER_BOOKS,
} from './demoBooks';
import { generateSafeId, sanitizeString, SCHEMA_LIMITS } from './validation';

const DEMO_STORE_KEY = 'pustaka_demo_store_v2';
const DEMO_SESSION_UID_KEY = 'pustaka_demo_session_uid';
export const DEMO_STORE_EVENT = 'pustaka-demo-updated';

export function isDemoId(id: string | null | undefined): boolean {
  return Boolean(id && id.startsWith('demo_'));
}

export function getBookOwnerEmail(book: Pick<Book, 'ownerId' | 'ownerEmail'>): string {
  if (book.ownerEmail && book.ownerEmail.trim()) {
    return book.ownerEmail.trim();
  }
  return DEMO_ACCOUNTS_BY_UID[book.ownerId]?.email || '';
}

interface SerializedBook {
  bookId: string;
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
  availabilityStatus: AvailabilityStatus;
  defaultBorrowDays: number;
  isPublic: boolean;
  isDemo: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

interface SerializedBorrowRequest {
  requestId: string;
  bookId: string;
  bookTitle: string;
  requestType: BorrowRequestType;
  borrowerId: string;
  borrowerName: string;
  borrowerPhone?: string;
  ownerId: string;
  ownerName: string;
  requestStatus: BorrowRequestStatus;
  note: string;
  handoverDetails: string;
  borrowDays: number;
  requestDateMs: number;
  expectedReturnDateMs: number | null;
  actualReturnDateMs: number | null;
  approvedAtMs: number | null;
  createdAtMs: number;
  updatedAtMs: number;
}

interface SerializedExchangeRequest {
  exchangeId: string;
  requestedBookId: string;
  requestedBookTitle: string;
  offeredBookId: string;
  offeredBookTitle: string;
  requesterId: string;
  requesterName: string;
  ownerId: string;
  ownerName: string;
  status: ExchangeStatus;
  note: string;
  handoverDetails: string;
  createdAtMs: number;
  updatedAtMs: number;
  completedAtMs: number | null;
}

interface SerializedNotification {
  notificationId: string;
  userId: string;
  actorId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedId: string;
  isRead: boolean;
  createdAtMs: number;
}

interface SerializedProfile {
  uid: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  city: string;
  state: string;
  pincode: string;
  profileImage: string;
  preferredLanguage: SupportedLanguage;
  contactPreference: ContactPreference;
  role: 'user' | 'admin';
  createdAtMs: number;
  updatedAtMs: number;
}

interface DemoReportRecord {
  reportId: string;
  reportedBy: string;
  reporterName: string;
  bookId: string;
  bookTitle: string;
  reason: string;
  createdAtMs: number;
}

interface DemoStoreState {
  seedVersion: number;
  books: SerializedBook[];
  borrowRequests: SerializedBorrowRequest[];
  exchangeRequests: SerializedExchangeRequest[];
  notifications: SerializedNotification[];
  profiles: Record<string, SerializedProfile>;
  reports: DemoReportRecord[];
}

const CURRENT_SEED_VERSION = 2;

function buildDefaultProfiles(): Record<string, SerializedProfile> {
  const now = Date.now();
  const map: Record<string, SerializedProfile> = {};
  for (const acc of DEMO_ACCOUNTS) {
    map[acc.uid] = {
      uid: acc.uid,
      fullName: acc.fullName,
      email: acc.email,
      mobileNumber: acc.mobileNumber,
      city: acc.city,
      state: acc.state,
      pincode: acc.pincode,
      profileImage: '',
      preferredLanguage: 'en',
      contactPreference: 'in_app',
      role: 'user',
      createdAtMs: now - 10 * 24 * 60 * 60 * 1000,
      updatedAtMs: now - 10 * 24 * 60 * 60 * 1000,
    };
  }
  return map;
}

function buildSeededBooks(): SerializedBook[] {
  const baseNow = Date.now();
  const combined = [...DEMO_BOOKS_SEED, ...DEMO_READER_STARTER_BOOKS];
  return combined.map((seed, index) => {
    // Stagger timestamps slightly so catalogue ordering stays consistent and natural
    const stamp = baseNow - (index + 1) * 3600 * 1000;
    return {
      bookId: seed.slug,
      title: seed.title,
      author: seed.author,
      description: seed.description,
      category: seed.category,
      condition: seed.condition,
      coverImageUrl: seed.coverImageUrl,
      isbn: seed.isbn,
      ownerId: seed.ownerUid,
      ownerName: seed.ownerName,
      ownerEmail: seed.ownerEmail,
      city: seed.city,
      state: seed.state,
      pincode: seed.pincode,
      sharingType: seed.sharingType,
      availabilityStatus: 'Available',
      defaultBorrowDays: seed.defaultBorrowDays,
      isPublic: true,
      isDemo: true,
      createdAtMs: stamp,
      updatedAtMs: stamp,
    };
  });
}

function buildInitialState(): DemoStoreState {
  return {
    seedVersion: CURRENT_SEED_VERSION,
    books: buildSeededBooks(),
    borrowRequests: [],
    exchangeRequests: [],
    notifications: [],
    profiles: buildDefaultProfiles(),
    reports: [],
  };
}

let inMemoryFallback: DemoStoreState | null = null;

function readState(): DemoStoreState {
  const seededBooks = buildSeededBooks();
  const defaultProfiles = buildDefaultProfiles();

  if (typeof window === 'undefined' || !window.localStorage) {
    if (!inMemoryFallback) {
      inMemoryFallback = buildInitialState();
    }
    return inMemoryFallback;
  }

  try {
    const raw = window.localStorage.getItem(DEMO_STORE_KEY);
    if (!raw) {
      const initial = buildInitialState();
      window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(initial));
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    const existingBooks = Array.isArray(parsed.books) ? parsed.books : [];
    const existingBookIds = new Set(existingBooks.map((b) => b.bookId));
    const missingSeedBooks = seededBooks.filter((b) => !existingBookIds.has(b.bookId));

    const mergedState: DemoStoreState = {
      seedVersion: CURRENT_SEED_VERSION,
      books: [...existingBooks, ...missingSeedBooks],
      borrowRequests: Array.isArray(parsed.borrowRequests) ? parsed.borrowRequests : [],
      exchangeRequests: Array.isArray(parsed.exchangeRequests) ? parsed.exchangeRequests : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      profiles: {
        ...defaultProfiles,
        ...(parsed.profiles || {}),
      },
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    };

    if (missingSeedBooks.length > 0 || parsed.seedVersion !== CURRENT_SEED_VERSION) {
      window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(mergedState));
    }

    return mergedState;
  } catch {
    const fallback = buildInitialState();
    inMemoryFallback = fallback;
    return fallback;
  }
}

function writeState(state: DemoStoreState): void {
  inMemoryFallback = state;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(DEMO_STORE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(DEMO_STORE_EVENT));
  }
}

function hydrateBook(b: SerializedBook): Book {
  return {
    bookId: b.bookId,
    title: b.title,
    author: b.author,
    description: b.description,
    category: b.category,
    condition: b.condition,
    coverImageUrl: b.coverImageUrl,
    isbn: b.isbn,
    ownerId: b.ownerId,
    ownerName: b.ownerName,
    ownerEmail: b.ownerEmail || DEMO_ACCOUNTS_BY_UID[b.ownerId]?.email,
    city: b.city,
    state: b.state,
    pincode: b.pincode,
    sharingType: b.sharingType,
    availabilityStatus: b.availabilityStatus,
    defaultBorrowDays: b.defaultBorrowDays,
    isPublic: b.isPublic,
    isDemo: b.isDemo,
    createdAt: Timestamp.fromMillis(b.createdAtMs),
    updatedAt: Timestamp.fromMillis(b.updatedAtMs),
  };
}

function hydrateBorrow(r: SerializedBorrowRequest): BorrowRequest {
  return {
    requestId: r.requestId,
    bookId: r.bookId,
    bookTitle: r.bookTitle,
    requestType: r.requestType,
    borrowerId: r.borrowerId,
    borrowerName: r.borrowerName,
    borrowerPhone: r.borrowerPhone,
    ownerId: r.ownerId,
    ownerName: r.ownerName,
    requestStatus: r.requestStatus,
    note: r.note,
    handoverDetails: r.handoverDetails,
    borrowDays: r.borrowDays,
    requestDate: Timestamp.fromMillis(r.requestDateMs),
    expectedReturnDate: r.expectedReturnDateMs ? Timestamp.fromMillis(r.expectedReturnDateMs) : null,
    actualReturnDate: r.actualReturnDateMs ? Timestamp.fromMillis(r.actualReturnDateMs) : null,
    approvedAt: r.approvedAtMs ? Timestamp.fromMillis(r.approvedAtMs) : null,
    createdAt: Timestamp.fromMillis(r.createdAtMs),
    updatedAt: Timestamp.fromMillis(r.updatedAtMs),
  };
}

function hydrateExchange(e: SerializedExchangeRequest): ExchangeRequest {
  return {
    exchangeId: e.exchangeId,
    requestedBookId: e.requestedBookId,
    requestedBookTitle: e.requestedBookTitle,
    offeredBookId: e.offeredBookId,
    offeredBookTitle: e.offeredBookTitle,
    requesterId: e.requesterId,
    requesterName: e.requesterName,
    ownerId: e.ownerId,
    ownerName: e.ownerName,
    status: e.status,
    note: e.note,
    handoverDetails: e.handoverDetails,
    createdAt: Timestamp.fromMillis(e.createdAtMs),
    updatedAt: Timestamp.fromMillis(e.updatedAtMs),
    completedAt: e.completedAtMs ? Timestamp.fromMillis(e.completedAtMs) : null,
  };
}

function hydrateNotification(n: SerializedNotification): NotificationItem {
  return {
    notificationId: n.notificationId,
    userId: n.userId,
    actorId: n.actorId,
    title: n.title,
    message: n.message,
    type: n.type,
    relatedId: n.relatedId,
    isRead: n.isRead,
    createdAt: Timestamp.fromMillis(n.createdAtMs),
  };
}

function hydrateProfile(p: SerializedProfile): UserProfile {
  return {
    uid: p.uid,
    fullName: p.fullName,
    email: p.email,
    mobileNumber: p.mobileNumber,
    city: p.city,
    state: p.state,
    pincode: p.pincode,
    profileImage: p.profileImage,
    preferredLanguage: p.preferredLanguage,
    contactPreference: p.contactPreference,
    role: p.role,
    createdAt: Timestamp.fromMillis(p.createdAtMs),
    updatedAt: Timestamp.fromMillis(p.updatedAtMs),
  };
}

function pushDemoNotification(
  state: DemoStoreState,
  input: {
    userId: string;
    actorId: string;
    title: string;
    message: string;
    type: NotificationType;
    relatedId: string;
  }
): void {
  state.notifications.unshift({
    notificationId: generateSafeId('demo_notif'),
    userId: input.userId,
    actorId: input.actorId,
    title: sanitizeString(input.title, 150),
    message: sanitizeString(input.message, 500),
    type: input.type,
    relatedId: input.relatedId,
    isRead: false,
    createdAtMs: Date.now(),
  });
}

// =============================================================================
// SESSION & PROFILE HELPERS
// =============================================================================

export function getStoredDemoSessionUid(): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  const uid = window.localStorage.getItem(DEMO_SESSION_UID_KEY);
  return uid && DEMO_ACCOUNTS_BY_UID[uid] ? uid : null;
}

export function setStoredDemoSessionUid(uid: string | null): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (uid && DEMO_ACCOUNTS_BY_UID[uid]) {
    window.localStorage.setItem(DEMO_SESSION_UID_KEY, uid);
  } else {
    window.localStorage.removeItem(DEMO_SESSION_UID_KEY);
  }
  window.dispatchEvent(new CustomEvent(DEMO_STORE_EVENT));
}

export function getDemoUserProfile(uid: string): UserProfile | null {
  const state = readState();
  const profile = state.profiles[uid];
  return profile ? hydrateProfile(profile) : null;
}

export function updateDemoUserProfile(
  uid: string,
  input: {
    fullName: string;
    mobileNumber: string;
    city: string;
    state: string;
    pincode: string;
    profileImage: string;
    preferredLanguage: SupportedLanguage;
    contactPreference: ContactPreference;
  }
): void {
  const state = readState();
  const existing = state.profiles[uid];
  if (!existing) return;
  state.profiles[uid] = {
    ...existing,
    fullName: sanitizeString(input.fullName, SCHEMA_LIMITS.fullNameMax) || existing.fullName,
    mobileNumber: sanitizeString(input.mobileNumber, SCHEMA_LIMITS.mobileMax),
    city: sanitizeString(input.city, SCHEMA_LIMITS.cityMax),
    state: sanitizeString(input.state, SCHEMA_LIMITS.stateMax),
    pincode: sanitizeString(input.pincode, SCHEMA_LIMITS.pincodeMax),
    profileImage: sanitizeString(input.profileImage, SCHEMA_LIMITS.urlMax),
    preferredLanguage: input.preferredLanguage,
    contactPreference: input.contactPreference,
    updatedAtMs: Date.now(),
  };
  writeState(state);
}

// =============================================================================
// BOOKS CRUD
// =============================================================================

export function listPublicDemoBooks(): Book[] {
  const state = readState();
  return state.books
    .filter((b) => b.isPublic && b.availabilityStatus !== 'Removed')
    .map(hydrateBook)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export function listDemoBooksByOwner(ownerId: string): Book[] {
  const state = readState();
  return state.books
    .filter((b) => b.ownerId === ownerId)
    .map(hydrateBook)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export function getDemoBookById(bookId: string): Book | null {
  const state = readState();
  const found = state.books.find((b) => b.bookId === bookId);
  return found ? hydrateBook(found) : null;
}

export function createDemoBookListing(input: {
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
}): string {
  const state = readState();
  const bookId = generateSafeId('demo_book');
  const now = Date.now();
  const borrowDays =
    input.sharingType === 'Free Donation'
      ? 0
      : Math.max(7, Math.min(90, Math.round(input.defaultBorrowDays || 14)));

  const ownerAcc = DEMO_ACCOUNTS_BY_UID[input.ownerId];
  const record: SerializedBook = {
    bookId,
    title: sanitizeString(input.title, SCHEMA_LIMITS.titleMax),
    author: sanitizeString(input.author, SCHEMA_LIMITS.authorMax),
    description: sanitizeString(input.description, SCHEMA_LIMITS.descriptionMax),
    category: input.category,
    condition: input.condition,
    coverImageUrl: sanitizeString(input.coverImageUrl, SCHEMA_LIMITS.urlMax),
    isbn: sanitizeString(input.isbn, SCHEMA_LIMITS.isbnMax),
    ownerId: input.ownerId,
    ownerName:
      sanitizeString(input.ownerName || ownerAcc?.fullName || 'Demo Author', SCHEMA_LIMITS.fullNameMax),
    ownerEmail: input.ownerEmail || ownerAcc?.email,
    city: sanitizeString(input.city, SCHEMA_LIMITS.cityMax),
    state: sanitizeString(input.state, SCHEMA_LIMITS.stateMax),
    pincode: sanitizeString(input.pincode, SCHEMA_LIMITS.pincodeMax),
    sharingType: input.sharingType,
    availabilityStatus: 'Available',
    defaultBorrowDays: borrowDays,
    isPublic: true,
    isDemo: true,
    createdAtMs: now,
    updatedAtMs: now,
  };

  state.books.unshift(record);
  writeState(state);
  return bookId;
}

export function updateDemoBookListing(
  bookId: string,
  input: {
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
): void {
  const state = readState();
  const idx = state.books.findIndex((b) => b.bookId === bookId);
  if (idx === -1) throw new Error('Book listing not found.');

  const borrowDays =
    input.sharingType === 'Free Donation'
      ? 0
      : Math.max(7, Math.min(90, Math.round(input.defaultBorrowDays || 14)));

  state.books[idx] = {
    ...state.books[idx],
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
    updatedAtMs: Date.now(),
  };
  writeState(state);
}

export function deleteDemoBookListing(bookId: string): void {
  const state = readState();
  state.books = state.books.filter((b) => b.bookId !== bookId);
  writeState(state);
}

// =============================================================================
// BORROW & DONATION WORKFLOW
// =============================================================================

export function createDemoBorrowRequest(input: {
  book: Book;
  requestType: BorrowRequestType;
  borrowerId: string;
  borrowerName: string;
  borrowerPhone?: string;
  borrowDays: number;
  note: string;
}): string {
  const state = readState();
  const targetBook = state.books.find((b) => b.bookId === input.book.bookId);
  if (targetBook && targetBook.availabilityStatus !== 'Available') {
    throw new Error('This book is currently unavailable.');
  }

  const now = Date.now();
  const requestId = generateSafeId(input.requestType === 'donation' ? 'demo_don' : 'demo_brw');
  const days =
    input.requestType === 'donation'
      ? 0
      : Math.max(7, Math.min(90, Math.round(input.borrowDays || input.book.defaultBorrowDays || 14)));

  const cleanPhone =
    input.requestType === 'borrow'
      ? sanitizeString(input.borrowerPhone || '', SCHEMA_LIMITS.mobileMax)
      : '';

  state.borrowRequests.unshift({
    requestId,
    bookId: input.book.bookId,
    bookTitle: sanitizeString(input.book.title, SCHEMA_LIMITS.titleMax),
    requestType: input.requestType,
    borrowerId: input.borrowerId,
    borrowerName: sanitizeString(input.borrowerName, SCHEMA_LIMITS.fullNameMax) || 'Community Reader',
    borrowerPhone: cleanPhone,
    ownerId: input.book.ownerId,
    ownerName: sanitizeString(input.book.ownerName, SCHEMA_LIMITS.fullNameMax) || 'Book Owner',
    requestStatus: 'Pending',
    note: sanitizeString(input.note, SCHEMA_LIMITS.noteMax),
    handoverDetails: '',
    borrowDays: days,
    requestDateMs: now,
    expectedReturnDateMs: null,
    actualReturnDateMs: null,
    approvedAtMs: null,
    createdAtMs: now,
    updatedAtMs: now,
  });

  pushDemoNotification(state, {
    userId: input.book.ownerId,
    actorId: input.borrowerId,
    title:
      input.requestType === 'donation'
        ? `New donation request for "${input.book.title}"`
        : `New borrow request for "${input.book.title}"`,
    message: `${input.borrowerName} requested "${input.book.title}". Switch to this author dashboard to approve.`,
    type: input.requestType === 'donation' ? 'donation_request' : 'borrow_request',
    relatedId: requestId,
  });

  pushDemoNotification(state, {
    userId: input.borrowerId,
    actorId: input.borrowerId,
    title:
      input.requestType === 'donation'
        ? `Donation request sent for "${input.book.title}"`
        : `Borrow request sent for "${input.book.title}"`,
    message: `Sent to ${input.book.ownerName}${getBookOwnerEmail(input.book) ? ` (${getBookOwnerEmail(input.book)})` : ''}.`,
    type: input.requestType === 'donation' ? 'donation_update' : 'borrow_update',
    relatedId: requestId,
  });

  writeState(state);
  return requestId;
}

export function listDemoBorrowerRequests(borrowerId: string): BorrowRequest[] {
  const state = readState();
  return state.borrowRequests
    .filter((r) => r.borrowerId === borrowerId)
    .map(hydrateBorrow)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export function listDemoOwnerBorrowRequests(ownerId: string): BorrowRequest[] {
  const state = readState();
  return state.borrowRequests
    .filter((r) => r.ownerId === ownerId)
    .map(hydrateBorrow)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export function approveDemoBorrowRequest(
  requestId: string,
  actorId: string,
  borrowDays: number,
  handoverDetails: string
): void {
  const state = readState();
  const reqIdx = state.borrowRequests.findIndex((r) => r.requestId === requestId);
  if (reqIdx === -1) throw new Error('Request not found.');
  const req = state.borrowRequests[reqIdx];
  if (req.requestStatus !== 'Pending') throw new Error(`Request is already ${req.requestStatus}.`);

  const bookIdx = state.books.findIndex((b) => b.bookId === req.bookId);
  if (bookIdx !== -1 && state.books[bookIdx].availabilityStatus !== 'Available') {
    throw new Error('This book is already reserved or checked out.');
  }

  const now = Date.now();
  const finalDays =
    req.requestType === 'donation'
      ? 0
      : Math.max(7, Math.min(90, Math.round(borrowDays || req.borrowDays || 14)));

  state.borrowRequests[reqIdx] = {
    ...req,
    requestStatus: 'Approved',
    approvedAtMs: now,
    expectedReturnDateMs: req.requestType === 'borrow' ? now + finalDays * 24 * 60 * 60 * 1000 : null,
    borrowDays: finalDays,
    handoverDetails: sanitizeString(handoverDetails, SCHEMA_LIMITS.noteMax),
    updatedAtMs: now,
  };

  if (bookIdx !== -1) {
    state.books[bookIdx] = {
      ...state.books[bookIdx],
      availabilityStatus: 'Reserved',
      updatedAtMs: now,
    };
  }

  pushDemoNotification(state, {
    userId: req.borrowerId,
    actorId,
    title:
      req.requestType === 'donation'
        ? `Donation approved: "${req.bookTitle}"`
        : `Borrow request approved: "${req.bookTitle}"`,
    message: handoverDetails
      ? `Approved by ${req.ownerName}. Handover note: ${handoverDetails}`
      : `Approved by ${req.ownerName}. Ready for handover.`,
    type: req.requestType === 'donation' ? 'donation_update' : 'borrow_update',
    relatedId: req.requestId,
  });

  writeState(state);
}

export function rejectDemoBorrowRequest(requestId: string, actorId: string, reason = ''): void {
  const state = readState();
  const reqIdx = state.borrowRequests.findIndex((r) => r.requestId === requestId);
  if (reqIdx === -1) throw new Error('Request not found.');
  const req = state.borrowRequests[reqIdx];

  state.borrowRequests[reqIdx] = {
    ...req,
    requestStatus: 'Rejected',
    handoverDetails: sanitizeString(reason, SCHEMA_LIMITS.noteMax),
    updatedAtMs: Date.now(),
  };

  pushDemoNotification(state, {
    userId: req.borrowerId,
    actorId,
    title: `Request declined: "${req.bookTitle}"`,
    message: reason || `${req.ownerName} declined your request for "${req.bookTitle}".`,
    type: req.requestType === 'donation' ? 'donation_update' : 'borrow_update',
    relatedId: req.requestId,
  });

  writeState(state);
}

export function cancelDemoBorrowRequest(requestId: string, actorId: string): void {
  const state = readState();
  const reqIdx = state.borrowRequests.findIndex((r) => r.requestId === requestId);
  if (reqIdx === -1) throw new Error('Request not found.');
  const req = state.borrowRequests[reqIdx];
  const wasApproved = req.requestStatus === 'Approved';
  const now = Date.now();

  state.borrowRequests[reqIdx] = {
    ...req,
    requestStatus: 'Cancelled',
    updatedAtMs: now,
  };

  if (wasApproved) {
    const bookIdx = state.books.findIndex((b) => b.bookId === req.bookId);
    if (bookIdx !== -1) {
      state.books[bookIdx] = {
        ...state.books[bookIdx],
        availabilityStatus: 'Available',
        updatedAtMs: now,
      };
    }
  }

  const recipient = actorId === req.borrowerId ? req.ownerId : req.borrowerId;
  pushDemoNotification(state, {
    userId: recipient,
    actorId,
    title: `Request cancelled: "${req.bookTitle}"`,
    message: `The request for "${req.bookTitle}" was cancelled.`,
    type: req.requestType === 'donation' ? 'donation_update' : 'borrow_update',
    relatedId: req.requestId,
  });

  writeState(state);
}

export function confirmDemoBorrowHandover(requestId: string, actorId: string): void {
  const state = readState();
  const reqIdx = state.borrowRequests.findIndex((r) => r.requestId === requestId);
  if (reqIdx === -1) throw new Error('Request not found.');
  const req = state.borrowRequests[reqIdx];
  if (req.requestStatus !== 'Approved') {
    throw new Error('Only approved requests can be handed over.');
  }

  const now = Date.now();
  const bookIdx = state.books.findIndex((b) => b.bookId === req.bookId);

  if (req.requestType === 'donation') {
    state.borrowRequests[reqIdx] = { ...req, requestStatus: 'Completed', updatedAtMs: now };
    if (bookIdx !== -1) {
      state.books[bookIdx] = {
        ...state.books[bookIdx],
        availabilityStatus: 'Donated',
        updatedAtMs: now,
      };
    }
  } else {
    const due = now + (req.borrowDays || 14) * 24 * 60 * 60 * 1000;
    state.borrowRequests[reqIdx] = {
      ...req,
      requestStatus: 'Active',
      expectedReturnDateMs: due,
      updatedAtMs: now,
    };
    if (bookIdx !== -1) {
      state.books[bookIdx] = {
        ...state.books[bookIdx],
        availabilityStatus: 'Borrowed',
        updatedAtMs: now,
      };
    }
  }

  pushDemoNotification(state, {
    userId: req.borrowerId,
    actorId,
    title:
      req.requestType === 'donation'
        ? `Donation completed: "${req.bookTitle}"`
        : `Book checked out: "${req.bookTitle}"`,
    message:
      req.requestType === 'donation'
        ? `Handover confirmed for "${req.bookTitle}". Enjoy reading!`
        : `Handover confirmed for "${req.bookTitle}". Remember to return by the due date.`,
    type: req.requestType === 'donation' ? 'donation_update' : 'borrow_update',
    relatedId: req.requestId,
  });

  writeState(state);
}

export function confirmDemoBookReturn(requestId: string, actorId: string): void {
  const state = readState();
  const reqIdx = state.borrowRequests.findIndex((r) => r.requestId === requestId);
  if (reqIdx === -1) throw new Error('Request not found.');
  const req = state.borrowRequests[reqIdx];
  const now = Date.now();

  state.borrowRequests[reqIdx] = {
    ...req,
    requestStatus: 'Returned',
    actualReturnDateMs: now,
    updatedAtMs: now,
  };

  const bookIdx = state.books.findIndex((b) => b.bookId === req.bookId);
  if (bookIdx !== -1) {
    state.books[bookIdx] = {
      ...state.books[bookIdx],
      availabilityStatus: 'Available',
      updatedAtMs: now,
    };
  }

  pushDemoNotification(state, {
    userId: req.borrowerId,
    actorId,
    title: `Return confirmed: "${req.bookTitle}"`,
    message: `Thank you for returning "${req.bookTitle}".`,
    type: 'borrow_update',
    relatedId: req.requestId,
  });

  writeState(state);
}

export function markDemoBorrowOverdue(requestId: string, actorId: string): void {
  const state = readState();
  const reqIdx = state.borrowRequests.findIndex((r) => r.requestId === requestId);
  if (reqIdx === -1) throw new Error('Request not found.');
  const req = state.borrowRequests[reqIdx];

  state.borrowRequests[reqIdx] = {
    ...req,
    requestStatus: 'Overdue',
    updatedAtMs: Date.now(),
  };

  pushDemoNotification(state, {
    userId: req.borrowerId,
    actorId,
    title: `Return reminder: "${req.bookTitle}" is overdue`,
    message: `Please coordinate with ${req.ownerName} to return "${req.bookTitle}" soon.`,
    type: 'borrow_update',
    relatedId: req.requestId,
  });

  writeState(state);
}

export function syncDemoBorrowerPhoneToOpenRequests(borrowerId: string, mobileNumber: string): void {
  const cleanPhone = sanitizeString(mobileNumber, SCHEMA_LIMITS.mobileMax);
  if (!cleanPhone) return;
  const state = readState();
  let changed = false;
  state.borrowRequests = state.borrowRequests.map((r) => {
    if (
      r.borrowerId === borrowerId &&
      r.requestType === 'borrow' &&
      ['Pending', 'Approved', 'Active', 'Overdue'].includes(r.requestStatus) &&
      r.borrowerPhone !== cleanPhone
    ) {
      changed = true;
      return { ...r, borrowerPhone: cleanPhone, updatedAtMs: Date.now() };
    }
    return r;
  });
  if (changed) writeState(state);
}

// =============================================================================
// EXCHANGE WORKFLOW
// =============================================================================

export function createDemoExchangeRequest(input: {
  requestedBook: Book;
  offeredBook: Book;
  requesterId: string;
  requesterName: string;
  note: string;
}): string {
  const state = readState();
  const now = Date.now();
  const exchangeId = generateSafeId('demo_exc');

  state.exchangeRequests.unshift({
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
    createdAtMs: now,
    updatedAtMs: now,
    completedAtMs: null,
  });

  pushDemoNotification(state, {
    userId: input.requestedBook.ownerId,
    actorId: input.requesterId,
    title: `New book exchange proposal for "${input.requestedBook.title}"`,
    message: `${input.requesterName} offered "${input.offeredBook.title}" in exchange for "${input.requestedBook.title}".`,
    type: 'exchange_request',
    relatedId: exchangeId,
  });

  writeState(state);
  return exchangeId;
}

export function listDemoOutgoingExchanges(requesterId: string): ExchangeRequest[] {
  const state = readState();
  return state.exchangeRequests
    .filter((e) => e.requesterId === requesterId)
    .map(hydrateExchange)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export function listDemoIncomingExchanges(ownerId: string): ExchangeRequest[] {
  const state = readState();
  return state.exchangeRequests
    .filter((e) => e.ownerId === ownerId)
    .map(hydrateExchange)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export function acceptDemoExchangeRequest(
  exchangeId: string,
  actorId: string,
  handoverDetails: string
): void {
  const state = readState();
  const idx = state.exchangeRequests.findIndex((e) => e.exchangeId === exchangeId);
  if (idx === -1) throw new Error('Exchange request not found.');
  const ex = state.exchangeRequests[idx];
  const now = Date.now();

  state.exchangeRequests[idx] = {
    ...ex,
    status: 'Accepted',
    handoverDetails: sanitizeString(handoverDetails, SCHEMA_LIMITS.noteMax),
    updatedAtMs: now,
  };
  const bIdx = state.books.findIndex((b) => b.bookId === ex.requestedBookId);
  if (bIdx !== -1) {
    state.books[bIdx] = { ...state.books[bIdx], availabilityStatus: 'Reserved', updatedAtMs: now };
  }

  pushDemoNotification(state, {
    userId: ex.requesterId,
    actorId,
    title: `Exchange accepted: "${ex.requestedBookTitle}"`,
    message: `${ex.ownerName} accepted your exchange proposal.`,
    type: 'exchange_update',
    relatedId: ex.exchangeId,
  });
  writeState(state);
}

export function rejectDemoExchangeRequest(exchangeId: string, actorId: string, reason = ''): void {
  const state = readState();
  const idx = state.exchangeRequests.findIndex((e) => e.exchangeId === exchangeId);
  if (idx === -1) throw new Error('Exchange request not found.');
  const ex = state.exchangeRequests[idx];

  state.exchangeRequests[idx] = {
    ...ex,
    status: 'Rejected',
    handoverDetails: sanitizeString(reason, SCHEMA_LIMITS.noteMax),
    updatedAtMs: Date.now(),
  };
  pushDemoNotification(state, {
    userId: ex.requesterId,
    actorId,
    title: `Exchange declined: "${ex.requestedBookTitle}"`,
    message: reason || `Your exchange proposal for "${ex.requestedBookTitle}" was declined.`,
    type: 'exchange_update',
    relatedId: ex.exchangeId,
  });
  writeState(state);
}

export function cancelDemoExchangeRequest(exchangeId: string, actorId: string): void {
  const state = readState();
  const idx = state.exchangeRequests.findIndex((e) => e.exchangeId === exchangeId);
  if (idx === -1) throw new Error('Exchange request not found.');
  const ex = state.exchangeRequests[idx];
  const now = Date.now();

  if (ex.status === 'Accepted' && actorId === ex.ownerId) {
    const bIdx = state.books.findIndex((b) => b.bookId === ex.requestedBookId);
    if (bIdx !== -1) {
      state.books[bIdx] = { ...state.books[bIdx], availabilityStatus: 'Available', updatedAtMs: now };
    }
  }
  state.exchangeRequests[idx] = { ...ex, status: 'Cancelled', updatedAtMs: now };
  writeState(state);
}

export function completeDemoExchangeRequest(exchangeId: string, actorId: string): void {
  const state = readState();
  const idx = state.exchangeRequests.findIndex((e) => e.exchangeId === exchangeId);
  if (idx === -1) throw new Error('Exchange request not found.');
  const ex = state.exchangeRequests[idx];
  const now = Date.now();
  const ownedBookId = actorId === ex.ownerId ? ex.requestedBookId : ex.offeredBookId;

  state.exchangeRequests[idx] = {
    ...ex,
    status: 'Completed',
    completedAtMs: now,
    updatedAtMs: now,
  };
  const bIdx = state.books.findIndex((b) => b.bookId === ownedBookId);
  if (bIdx !== -1) {
    state.books[bIdx] = { ...state.books[bIdx], availabilityStatus: 'Exchanged', updatedAtMs: now };
  }

  const recipient = actorId === ex.requesterId ? ex.ownerId : ex.requesterId;
  pushDemoNotification(state, {
    userId: recipient,
    actorId,
    title: `Exchange completed: "${ex.requestedBookTitle}"`,
    message: 'Exchange handover confirmed!',
    type: 'exchange_update',
    relatedId: ex.exchangeId,
  });
  writeState(state);
}

// =============================================================================
// NOTIFICATIONS & REPORTS
// =============================================================================

export function listDemoNotifications(userId: string): NotificationItem[] {
  const state = readState();
  return state.notifications
    .filter((n) => n.userId === userId)
    .map(hydrateNotification)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export function markDemoNotificationRead(notificationId: string): void {
  const state = readState();
  state.notifications = state.notifications.map((n) =>
    n.notificationId === notificationId ? { ...n, isRead: true } : n
  );
  writeState(state);
}

export function deleteDemoNotification(notificationId: string): void {
  const state = readState();
  state.notifications = state.notifications.filter((n) => n.notificationId !== notificationId);
  writeState(state);
}

export function createDemoBookReport(input: {
  reportedBy: string;
  reporterName: string;
  bookId: string;
  bookTitle: string;
  reason: string;
}): string {
  const state = readState();
  const reportId = generateSafeId('demo_rep');
  state.reports.unshift({
    reportId,
    reportedBy: input.reportedBy,
    reporterName: input.reporterName,
    bookId: input.bookId,
    bookTitle: input.bookTitle,
    reason: sanitizeString(input.reason, SCHEMA_LIMITS.reportReasonMax),
    createdAtMs: Date.now(),
  });
  writeState(state);
  return reportId;
}
