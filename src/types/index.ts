import { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'admin';

export type SupportedLanguage = 'en' | 'hi' | 'kn' | 'ta' | 'te' | 'ml' | 'mr' | 'bn';

export type ContactPreference = 'in_app' | 'email' | 'phone';

export type BookCategory =
  | 'Academic Books'
  | 'Computer Science & Technology'
  | 'Fiction'
  | 'Non-Fiction'
  | 'Competitive Examinations'
  | "Children's Books"
  | 'Literature'
  | 'Self-Development';

export type BookCondition = 'New' | 'Like New' | 'Good' | 'Acceptable';

export type SharingType =
  | 'Free Donation'
  | 'Borrowing'
  | 'Exchange'
  | 'Donation or Borrowing';

export type AvailabilityStatus =
  | 'Available'
  | 'Reserved'
  | 'Borrowed'
  | 'Exchanged'
  | 'Donated'
  | 'Removed';

export type BorrowRequestType = 'borrow' | 'donation';

export type BorrowRequestStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Active'
  | 'Returned'
  | 'Completed'
  | 'Cancelled'
  | 'Overdue';

export type ExchangeStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Completed'
  | 'Cancelled';

export type NotificationType =
  | 'borrow_request'
  | 'borrow_update'
  | 'donation_request'
  | 'donation_update'
  | 'exchange_request'
  | 'exchange_update'
  | 'system';

export type ReportStatus = 'Open' | 'Reviewed' | 'Resolved' | 'Dismissed';

export interface UserProfile {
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
  role: UserRole;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Book {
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
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface BorrowRequest {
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
  requestDate: Timestamp;
  expectedReturnDate: Timestamp | null;
  actualReturnDate: Timestamp | null;
  approvedAt: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ExchangeRequest {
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
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt: Timestamp | null;
}

export interface NotificationItem {
  notificationId: string;
  userId: string;
  actorId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedId: string;
  isRead: boolean;
  createdAt: Timestamp;
}

export interface BookReport {
  reportId: string;
  reportedBy: string;
  reporterName: string;
  bookId: string;
  bookTitle: string;
  reason: string;
  status: ReportStatus;
  adminNote: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CommunityStats {
  totalBooksShared: number;
  activeReaders: number;
  booksDonated: number;
  successfulExchanges: number;
}
