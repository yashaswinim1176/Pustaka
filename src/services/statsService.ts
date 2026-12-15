import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { CommunityStats } from '../types';

const STATS_DOC_PATH = 'communityStats/summary';

export async function getCommunityStats(): Promise<CommunityStats> {
  if (!isFirebaseConfigured || !db) {
    return {
      totalBooksShared: 0,
      activeReaders: 0,
      booksDonated: 0,
      successfulExchanges: 0,
    };
  }

  try {
    const [booksCountSnap, donatedCountSnap, summarySnap] = await Promise.all([
      getCountFromServer(
        query(collection(db, 'books'), where('isPublic', '==', true), where('isDemo', '==', false))
      ).catch(() => null),
      getCountFromServer(
        query(
          collection(db, 'books'),
          where('isPublic', '==', true),
          where('isDemo', '==', false),
          where('sharingType', '==', 'Free Donation')
        )
      ).catch(() => null),
      getDoc(doc(db, 'communityStats', 'summary')).catch(() => null),
    ]);

    const summaryData = summarySnap?.exists() ? summarySnap.data() : null;

    return {
      totalBooksShared: booksCountSnap?.data().count ?? 0,
      activeReaders: typeof summaryData?.totalReaders === 'number' ? summaryData.totalReaders : 0,
      booksDonated:
        (donatedCountSnap?.data().count ?? 0) +
        (typeof summaryData?.totalDonationsCompleted === 'number'
          ? summaryData.totalDonationsCompleted
          : 0),
      successfulExchanges:
        typeof summaryData?.totalExchangesCompleted === 'number'
          ? summaryData.totalExchangesCompleted
          : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, STATS_DOC_PATH);
  }
}

export type StatField =
  | 'totalReaders'
  | 'totalExchangesCompleted'
  | 'totalBorrowsCompleted'
  | 'totalDonationsCompleted';

export async function incrementCommunityStat(field: StatField): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const ref = doc(db, 'communityStats', 'summary');
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          totalReaders: field === 'totalReaders' ? 1 : 0,
          totalExchangesCompleted: field === 'totalExchangesCompleted' ? 1 : 0,
          totalBorrowsCompleted: field === 'totalBorrowsCompleted' ? 1 : 0,
          totalDonationsCompleted: field === 'totalDonationsCompleted' ? 1 : 0,
          updatedAt: serverTimestamp(),
        });
      } else {
        const current = snap.data();
        const nextVal = (typeof current[field] === 'number' ? current[field] : 0) + 1;
        tx.update(ref, {
          [field]: nextVal,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch {
    // Non-blocking stat increment; primary workflow already succeeded
  }
}
