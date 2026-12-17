/**
 * Pustaka Firestore Security Rules — Dirty Dozen Verification Suite
 *
 * Run against the Firebase Emulator Suite (`firebase emulators:start --only firestore`)
 * using @firebase/rules-unit-testing to assert all 12 adversarial payloads return PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: { uid: string; email: string; email_verified: boolean };
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  mitigation: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Assigned Admin on Signup',
    operation: 'create',
    path: '/users/userA',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { uid: 'userA', email: 'a@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
    mitigation: "create rule enforces incoming().role == 'user'",
  },
  {
    id: 2,
    name: 'Privilege Escalation via Profile Update',
    operation: 'update',
    path: '/users/userA',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
    mitigation: 'update rule locks role == existing().role and restricts affectedKeys',
  },
  {
    id: 3,
    name: 'Cross-User PII Snooping',
    operation: 'get',
    path: '/users/userB',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
    mitigation: 'get on /users/{uid} strictly requires isOwner(uid) || isAdmin()',
  },
  {
    id: 4,
    name: 'Shadow Ghost Field Injection',
    operation: 'create',
    path: '/books/book_1',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { bookId: 'book_1', ownerId: 'userA', isFeatured: true },
    expected: 'PERMISSION_DENIED',
    mitigation: 'isValidBook enforces data.keys().hasOnly([...])',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Book Listing',
    operation: 'create',
    path: '/books/book_2',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { bookId: 'book_2', ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
    mitigation: 'create rule enforces incoming().ownerId == request.auth.uid',
  },
  {
    id: 6,
    name: 'Self-Borrowing Violation',
    operation: 'create',
    path: '/borrowRequests/req_1',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { requestId: 'req_1', borrowerId: 'userA', ownerId: 'userA' },
    expected: 'PERMISSION_DENIED',
    mitigation: 'isValidBorrowRequest enforces data.borrowerId != data.ownerId',
  },
  {
    id: 7,
    name: 'Borrowing a Free-Donation-Only Book',
    operation: 'create',
    path: '/borrowRequests/req_2',
    actor: { uid: 'userB', email: 'b@example.com', email_verified: true },
    payload: { requestId: 'req_2', requestType: 'borrow', bookId: 'donation_only_book' },
    expected: 'PERMISSION_DENIED',
    mitigation: "isBookEligibleForBorrowOrDonation requires sharingType in ['Borrowing', 'Donation or Borrowing']",
  },
  {
    id: 8,
    name: 'Exchanging an Unowned Book',
    operation: 'create',
    path: '/exchangeRequests/ex_1',
    actor: { uid: 'userB', email: 'b@example.com', email_verified: true },
    payload: { exchangeId: 'ex_1', offeredBookId: 'book_owned_by_userC', requestedBookId: 'book_owned_by_userA' },
    expected: 'PERMISSION_DENIED',
    mitigation: 'areBooksEligibleForExchange verifies offeredBook.ownerId == request.auth.uid',
  },
  {
    id: 9,
    name: 'Borrower Self-Approving Borrow Request',
    operation: 'update',
    path: '/borrowRequests/req_1',
    actor: { uid: 'userB', email: 'b@example.com', email_verified: true },
    payload: { requestStatus: 'Approved' },
    expected: 'PERMISSION_DENIED',
    mitigation: 'Action 2 strictly requires existing().ownerId == request.auth.uid',
  },
  {
    id: 10,
    name: 'Terminal State Mutation',
    operation: 'update',
    path: '/borrowRequests/req_returned',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { requestStatus: 'Active' },
    expected: 'PERMISSION_DENIED',
    mitigation: 'isBorrowTerminal(existing().requestStatus) locks Returned/Completed/Rejected/Cancelled states',
  },
  {
    id: 11,
    name: 'ID Poisoning & Payload Bloat',
    operation: 'create',
    path: '/books/' + 'x'.repeat(200),
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { title: 'A'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
    mitigation: 'isValidId enforces size <= 128 and regex; title enforces size <= 200',
  },
  {
    id: 12,
    name: 'Unverified Admin Email Spoof',
    operation: 'get',
    path: '/users/userB',
    actor: { uid: 'spoofUid', email: 'yashaswinim1176@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
    mitigation: 'isBootstrappedAdmin requires isVerified() (email_verified == true)',
  },
];
