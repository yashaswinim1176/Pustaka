import { auth } from './config';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function extractFriendlyErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed.error) {
      if (parsed.error.includes('Missing or insufficient permissions')) {
        if (parsed.authInfo && parsed.authInfo.userId && parsed.authInfo.emailVerified === false) {
          return 'Please verify your email address before performing this action.';
        }
        return 'You do not have permission to perform this action.';
      }
      if (parsed.error.includes('Quota exceeded')) {
        return 'Daily Firestore free-tier quota exceeded. Quota resets at midnight Pacific time.';
      }
      return parsed.error;
    }
  } catch {
    // Non-JSON error message
  }
  if (raw.includes('Missing or insufficient permissions')) {
    return 'You do not have permission to perform this action.';
  }
  if (raw.includes('Quota exceeded')) {
    return 'Daily Firestore free-tier quota exceeded. Quota resets at midnight Pacific time.';
  }
  return raw || 'Something went wrong. Please try again.';
}
