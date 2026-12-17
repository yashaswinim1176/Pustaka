import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { BOOTSTRAPPED_ADMIN_EMAIL, db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { ContactPreference, SupportedLanguage, UserProfile } from '../types';
import { sanitizeString, SCHEMA_LIMITS } from '../utils/validation';
import {
  getDemoUserProfile,
  isDemoId,
  updateDemoUserProfile,
} from '../utils/demoStore';
import { incrementCommunityStat } from './statsService';

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (isDemoId(uid)) {
    return getDemoUserProfile(uid);
  }
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkIsAdmin(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (isDemoId(uid)) return false;
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface CreateUserProfileInput {
  uid: string;
  fullName: string;
  email: string;
  mobileNumber?: string;
  city?: string;
  state?: string;
  pincode?: string;
  profileImage?: string;
}

export async function ensureUserProfile(input: CreateUserProfileInput): Promise<UserProfile> {
  const path = `users/${input.uid}`;
  const userRef = doc(db, 'users', input.uid);

  try {
    let wasCreated = false;
    await runTransaction(db, async (tx) => {
      const existing = await tx.get(userRef);
      if (existing.exists()) {
        return;
      }

      tx.set(userRef, {
        uid: input.uid,
        fullName:
          sanitizeString(input.fullName || 'Community Reader', SCHEMA_LIMITS.fullNameMax) ||
          'Community Reader',
        email: sanitizeString(input.email, SCHEMA_LIMITS.emailMax),
        mobileNumber: sanitizeString(input.mobileNumber || '', SCHEMA_LIMITS.mobileMax),
        city: sanitizeString(input.city || '', SCHEMA_LIMITS.cityMax),
        state: sanitizeString(input.state || '', SCHEMA_LIMITS.stateMax),
        pincode: sanitizeString(input.pincode || '', SCHEMA_LIMITS.pincodeMax),
        profileImage: sanitizeString(input.profileImage || '', SCHEMA_LIMITS.urlMax),
        preferredLanguage: 'en' as SupportedLanguage,
        contactPreference: 'in_app' as ContactPreference,
        role: 'user' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      wasCreated = true;
    });

    if (wasCreated) {
      void incrementCommunityStat('totalReaders');
    }

    const latest = await getDoc(userRef);
    return latest.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface UpdateUserProfileInput {
  fullName: string;
  mobileNumber: string;
  city: string;
  state: string;
  pincode: string;
  profileImage: string;
  preferredLanguage: SupportedLanguage;
  contactPreference: ContactPreference;
}

export async function updateUserProfile(uid: string, input: UpdateUserProfileInput): Promise<void> {
  if (isDemoId(uid)) {
    updateDemoUserProfile(uid, input);
    return;
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: sanitizeString(input.fullName, SCHEMA_LIMITS.fullNameMax) || 'Community Reader',
      mobileNumber: sanitizeString(input.mobileNumber, SCHEMA_LIMITS.mobileMax),
      city: sanitizeString(input.city, SCHEMA_LIMITS.cityMax),
      state: sanitizeString(input.state, SCHEMA_LIMITS.stateMax),
      pincode: sanitizeString(input.pincode, SCHEMA_LIMITS.pincodeMax),
      profileImage: sanitizeString(input.profileImage, SCHEMA_LIMITS.urlMax),
      preferredLanguage: input.preferredLanguage,
      contactPreference: input.contactPreference,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAllUsersForAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAdminUids(): Promise<string[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(100)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function grantAdminAccess(targetUser: UserProfile, grantedByUid: string): Promise<void> {
  const adminPath = `admins/${targetUser.uid}`;
  try {
    await setDoc(doc(db, 'admins', targetUser.uid), {
      uid: targetUser.uid,
      email: targetUser.email,
      grantedBy: grantedByUid,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', targetUser.uid), {
      role: 'admin',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, adminPath);
  }
}

export async function revokeAdminAccess(targetUid: string): Promise<void> {
  const adminPath = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
    await updateDoc(doc(db, 'users', targetUid), {
      role: 'user',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, adminPath);
  }
}
