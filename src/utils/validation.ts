/**
 * Validation constants and helpers synced verbatim with firebase-blueprint.json & firestore.rules.
 */

export const SCHEMA_LIMITS = {
  idMax: 128,
  fullNameMax: 120,
  emailMax: 200,
  mobileMax: 20,
  cityMax: 100,
  stateMax: 100,
  pincodeMax: 6,
  urlMax: 1000,
  titleMax: 200,
  authorMax: 150,
  descriptionMax: 2000,
  isbnMax: 32,
  noteMax: 500,
  reportReasonMin: 5,
  reportReasonMax: 500,
} as const;

export const PATTERNS = {
  docId: /^[a-zA-Z0-9_\-]+$/,
  indianMobile: /^$|^(\+91[\s-]?)?[6-9][0-9]{9}$/,
  indianPincode: /^$|^[1-9][0-9]{5}$/,
} as const;

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateIndianMobile(value: string): string | null {
  const cleaned = value.trim();
  if (!cleaned) return null;
  if (!PATTERNS.indianMobile.test(cleaned)) {
    return 'Enter a valid 10-digit Indian mobile number (optionally prefixed with +91).';
  }
  return null;
}

export function validateIndianPincode(value: string): string | null {
  const cleaned = value.trim();
  if (!cleaned) return null;
  if (!PATTERNS.indianPincode.test(cleaned)) {
    return 'Enter a valid 6-digit Indian PIN code (e.g., 560001).';
  }
  return null;
}

export function generateSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}
