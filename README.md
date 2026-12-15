# Pustaka — Digital Public Library & Book Exchange System

> **One Book. Many Readers. Endless Possibilities.**  
> *“Don’t let a good book sit unused. Pass the knowledge forward.”*

Live Demo: https://pustaka-nu.vercel.app/

Pustaka is a responsive, Firebase-backed community library and book exchange web application built for readers, students, educators, and donors across India.

---

## Key Features

- **Editorial Public Library Catalogue**: Browse, search, filter (by category, Indian state/UT, city, condition, sharing mode, availability), and sort shared books.
- **Firebase Authentication**: Google Sign-In (`signInWithPopup`) plus Email & Password registration, login, verification, and password reset.
- **Book Listing & Donation**: List books for **Free Donation**, **Borrowing**, **Exchange**, or **Donation or Borrowing**, with Firebase Storage cover uploads and archival typographic cover presets.
- **Transactional Borrowing Workflow**: Request → Owner Approve & Reserve (prevents double-booking via Firestore `runTransaction`) → Confirm Handover (`Active` with return date) → Confirm Return (`Available`). Free donations follow a distinct handover workflow without return dates.
- **Book-for-Book Exchange**: Propose swaps strictly using your own available books, with acceptance, handover notes, and completion tracking.
- **Member Dashboard**: Manage listed books, borrowed books with return dates, incoming/outgoing requests, exchanges, real-time notifications, and profile preferences.
- **Administrator Dashboard**: Role-protected moderation dashboard (`/admin`) backed by Firestore Security Rules and the `/admins` registry for managing books, overdue returns, donations, exchanges, reported listings, and admin privileges.
- **Privacy & India-First Accessibility**: Supports all 28 Indian states + 8 union territories, Indian mobile numbers and 6-digit PIN codes, INR formatting, zero public exposure of private phone/email/street addresses, and an `i18n` structure prepared for Hindi, Kannada, Tamil, Telugu, Malayalam, Marathi, and Bengali.

---

## Project Architecture

```
├── firebase-blueprint.json   # Firestore schema & collection blueprint
├── firestore.rules           # Hardened Zero-Trust Firestore Security Rules
├── firestore.indexes.json    # Composite Firestore indexes
├── firestore.rules.test.ts   # Dirty Dozen security verification cases
├── storage.rules             # Firebase Storage Security Rules (2MB image validation)
├── .env.example              # Environment variable template
└── src/
    ├── components/           # Navbar, Footer, BookCover, BookCard, ConfirmDialog, ErrorBoundary
    ├── contexts/             # AuthContext, ToastContext
    ├── firebase/             # Firebase SDK config & structured error handler
    ├── layouts/              # MainLayout
    ├── pages/                # Home, Auth, Explore, BookDetail, Donate, Exchange, Dashboard, Admin, About
    ├── services/             # Modular Firestore & Storage CRUD / transaction services
    ├── types/                # TypeScript domain models synced with blueprint
    └── utils/                # Indian states/cities, i18n, validation, 14 demo book seeds
```

---

## Local Setup & Running Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure Firebase**:
   - In Google AI Studio, `firebase-applet-config.json` is automatically provisioned.
   - When running outside AI Studio, copy `.env.example` to `.env` and fill in your Firebase Web App credentials (`VITE_FIREBASE_*`).

3. **Enable Authentication Providers (Firebase Console)**:
   - Open **Firebase Console → Authentication → Sign-in method**.
   - **Google**: Enabled by default.
   - **Email/Password**: Enable **Email/Password** if you want readers to register with email and password in addition to Google Sign-In.

4. **Deploy Security Rules & Indexes**:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```

5. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

---

## Seeding Sample Demo Books

Pustaka never fabricates community statistics or mixes fake data with real impact totals. To populate 14 realistic Indian sample books (clearly labelled **Sample** and tagged `isDemo: true`) for testing:

1. Sign in to Pustaka with a verified account (e.g., Google Sign-In).
2. Open **Explore Books** (when empty) or **Dashboard → My Books** (or **Admin Dashboard**) and click **Seed 14 Sample Books**.
3. Remove them anytime with **Remove My Samples** or **Clear All Samples** (Admin).

---

## Provisioning Administrators

Administrator access is enforced strictly by Firestore Security Rules—users cannot self-promote.
- The primary application owner email configured in `firestore.rules` is recognized automatically once signed in with a verified email.
- Additional administrators can be granted or revoked safely from **Admin Dashboard → Users & Roles**, which writes to the protected `/admins/{uid}` collection.

---

## Building for Production

```bash
npm run lint
npm run build
```

Deploy the `dist/` bundle to Firebase Hosting, Cloud Run, Vercel, or Netlify, ensuring your production domain is added to **Firebase Console → Authentication → Settings → Authorized domains**.
