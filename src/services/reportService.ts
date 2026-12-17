import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { BookReport, ReportStatus } from '../types';
import { generateSafeId, sanitizeString, SCHEMA_LIMITS } from '../utils/validation';
import { createDemoBookReport, isDemoId } from '../utils/demoStore';

export interface CreateReportInput {
  reportedBy: string;
  reporterName: string;
  bookId: string;
  bookTitle: string;
  reason: string;
}

export async function createBookReport(input: CreateReportInput): Promise<string> {
  const cleanedReason = sanitizeString(input.reason, SCHEMA_LIMITS.reportReasonMax);
  if (cleanedReason.length < SCHEMA_LIMITS.reportReasonMin) {
    throw new Error('Please provide a brief reason (at least 5 characters).');
  }

  if (isDemoId(input.reportedBy) || isDemoId(input.bookId)) {
    return createDemoBookReport({
      reportedBy: input.reportedBy,
      reporterName: input.reporterName,
      bookId: input.bookId,
      bookTitle: input.bookTitle,
      reason: cleanedReason,
    });
  }

  const reportId = generateSafeId('rep');
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      reportId,
      reportedBy: input.reportedBy,
      reporterName: sanitizeString(input.reporterName, SCHEMA_LIMITS.fullNameMax) || 'Community Member',
      bookId: input.bookId,
      bookTitle: sanitizeString(input.bookTitle, SCHEMA_LIMITS.titleMax),
      reason: cleanedReason,
      status: 'Open' as ReportStatus,
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAllReportsForAdmin(): Promise<BookReport[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, 'reports'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as BookReport)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateReportStatus(
  reportId: string,
  status: ReportStatus,
  adminNote: string
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNote: sanitizeString(adminNote, SCHEMA_LIMITS.noteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
