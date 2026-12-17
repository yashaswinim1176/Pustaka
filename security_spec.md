# Pustaka Security Specification (Phase 0 — Payload-First Security TDD)

## 1. Data Invariants

1. **Zero Self-Promotion**: A user can never register with `role: "admin"`, modify their own `role` field on `/users/{uid}`, or write to `/admins/{uid}`.
2. **Strict PII Isolation**: `/users/{uid}` contains email, mobile number, and PIN code; reads (`get`) are strictly restricted to `uid == request.auth.uid` or verified admins. `list` on `/users` is admin-only.
3. **No Self-Borrowing or Self-Exchanging**: A user can never create a `borrowRequest` or `exchangeRequest` where `ownerId == request.auth.uid`.
4. **Availability & Sharing-Type Enforcement**: A `borrowRequest` (`requestType: "borrow"`) can only be created against an existing book whose `availabilityStatus == "Available"` and `sharingType` is `"Borrowing"` or `"Donation or Borrowing"`. A `donation` request requires `sharingType` in `["Free Donation", "Donation or Borrowing"]`. An `exchangeRequest` requires both books to exist, both to be `"Available"`, the requested book's `sharingType == "Exchange"`, and the offered book's `ownerId == request.auth.uid`.
5. **Owner-Only Listing Control**: Only the book's `ownerId` (or an admin) can edit or remove a `/books/{bookId}` listing. Immutable fields (`bookId`, `ownerId`, `createdAt`) can never change after creation.
6. **Terminal State Locking**: Once a `borrowRequest` reaches `Returned`, `Completed`, `Rejected`, or `Cancelled`, or an `exchangeRequest` reaches `Completed`, `Rejected`, or `Cancelled`, no non-admin user may mutate it.
7. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`.
8. **Verified Identity & Anti-Spoofing**: All standard writes require `request.auth != null && request.auth.token.email_verified == true`. Admin email bootstrap strictly requires `request.auth.token.email_verified == true`.
9. **Path Variable Hardening & Volumetric Caps**: All document IDs must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`. Every string field has strict `.size()` bounds.

---

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Self-Assigned Admin on Signup** (`CREATE /users/userA`): `{ uid: "userA", role: "admin", ... }`
2. **Privilege Escalation via Profile Update** (`UPDATE /users/userA`): `{ role: "admin", updatedAt: serverTimestamp() }`
3. **Cross-User PII Snooping** (`GET /users/userB` as `userA`): Reading another user's private profile.
4. **Shadow Ghost Field Injection** (`CREATE /books/book1` as `userA`): Valid book payload plus `{ isFeatured: true }`.
5. **Identity Spoofing on Book Creation** (`CREATE /books/book2` as `userA`): `{ ownerId: "userB", ... }`.
6. **Self-Borrowing Violation** (`CREATE /borrowRequests/req1` as `userA` for book owned by `userA`): `{ borrowerId: "userA", ownerId: "userA", ... }`.
7. **Borrowing a Free-Donation-Only Book** (`CREATE /borrowRequests/req2` as `userB`): `{ requestType: "borrow", bookId: "donationOnlyBook" }`.
8. **Exchanging Unowned Book** (`CREATE /exchangeRequests/ex1` as `userB`): `{ offeredBookId: "bookOwnedByUserC", requestedBookId: "bookOwnedByUserA" }`.
9. **Borrower Self-Approving Borrow Request** (`UPDATE /borrowRequests/req1` as `borrower`): `{ requestStatus: "Approved", updatedAt: serverTimestamp() }`.
10. **Terminal State Mutation** (`UPDATE /borrowRequests/returnedReq` as `owner`): Changing `Returned` back to `Active`.
11. **Resource / ID Poisoning** (`CREATE /books/<200-char-invalid-id>` or `title` with 5000 chars).
12. **Unverified Admin Email Spoof** (`GET /users/userB` as `email: "yashaswinim1176@gmail.com"`, `email_verified: false`).
