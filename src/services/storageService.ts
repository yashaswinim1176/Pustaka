import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { isFirebaseConfigured, storage } from '../firebase/config';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export function validateCoverImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Please choose a JPG, PNG, or WebP image.';
  }
  if (file.size > MAX_SIZE_BYTES) {
    return 'Image size must be 2 MB or smaller.';
  }
  return null;
}

export async function uploadBookCover(userId: string, file: File): Promise<string> {
  const validationError = validateCoverImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  if (!isFirebaseConfigured || !storage) {
    throw new Error('Firebase Storage is not configured.');
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const safeFileName = `cover_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const storageRef = ref(storage, `book-covers/${userId}/${safeFileName}`);

  try {
    const result = await uploadBytes(storageRef, file, {
      contentType: file.type,
      cacheControl: 'public, max-age=31536000',
    });
    return await getDownloadURL(result.ref);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('storage/unauthorized') || msg.includes('storage/unknown') || msg.includes('404')) {
      throw new Error(
        'Firebase Storage bucket is not initialized or storage.rules are not deployed yet. You can enable Firebase Storage in the Firebase Console or choose one of our archival cover designs below.'
      );
    }
    throw new Error(`Cover upload failed: ${msg}`);
  }
}
