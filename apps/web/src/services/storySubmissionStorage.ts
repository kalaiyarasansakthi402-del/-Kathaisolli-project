import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getStorage,
  ref,
  uploadBytesResumable,
  type FirebaseStorage,
  type UploadTaskSnapshot,
  type StorageError,
} from 'firebase/storage';

const hasViteEnv = typeof import.meta !== 'undefined' && Boolean(import.meta.env);
const defaultBucket = 'vaagai-audio-books-36a4e.appspot.com';
const rawApiKey = hasViteEnv ? String(import.meta.env.VITE_FIREBASE_API_KEY || '').trim() : '';

const firebaseConfig = {
  apiKey: rawApiKey && rawApiKey !== 'your-firebase-api-key' ? rawApiKey : undefined,
  authDomain:
    (hasViteEnv ? import.meta.env.VITE_FIREBASE_AUTH_DOMAIN : undefined) ||
    'vaagai-audio-books-36a4e.firebaseapp.com',
  projectId:
    (hasViteEnv ? import.meta.env.VITE_FIREBASE_PROJECT_ID : undefined) ||
    'vaagai-audio-books-36a4e',
  storageBucket:
    (hasViteEnv ? import.meta.env.VITE_FIREBASE_STORAGE_BUCKET : undefined) ||
    defaultBucket,
  messagingSenderId: hasViteEnv ? import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID : undefined,
  appId: hasViteEnv ? import.meta.env.VITE_FIREBASE_APP_ID : undefined,
};

let app: FirebaseApp | null = null;
let storage: FirebaseStorage | null = null;

try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  storage = getStorage(app, `gs://${firebaseConfig.storageBucket.replace(/^gs:\/\//, '')}`);
} catch (err) {
  console.warn('[StorySubmissionStorage] Firebase Storage init notice:', err);
}

export const MAX_STORY_SUBMISSION_BYTES = 500 * 1024 * 1024; // 500 MB
export const ALLOWED_ZIP_MIMES = [
  'application/zip',
  'application/x-zip-compressed',
  'application/x-zip',
  'application/octet-stream',
] as const;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function validateZipArchiveFile(
  file: File,
): Promise<{ contentType: string; safeFileName: string }> {
  const name = file.name.trim();
  if (!name.toLowerCase().endsWith('.zip')) {
    throw new Error('Only .zip archive files are allowed (e.g. audiobook-package.zip).');
  }

  if (file.size <= 0) {
    throw new Error('The selected ZIP file is empty.');
  }

  if (file.size > MAX_STORY_SUBMISSION_BYTES) {
    throw new Error('ZIP archive must be 500 MB or smaller.');
  }

  const rawMime = (file.type || '').split(';')[0].trim().toLowerCase();
  if (rawMime && !ALLOWED_ZIP_MIMES.includes(rawMime as any)) {
    throw new Error(`Unsupported file type "${file.type}". Please upload a valid .zip archive.`);
  }

  // Verify ZIP magic bytes (PK\x03\x04 local header, PK\x05\x06 empty archive, PK\x07\x08 spanned)
  const headerBuf = await file.slice(0, 4).arrayBuffer();
  const bytes = new Uint8Array(headerBuf);
  const isZipMagic =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08));

  if (!isZipMagic) {
    throw new Error(
      'Invalid ZIP archive signature. Please select a genuine .zip file containing your audio files and cover image.',
    );
  }

  const safeBase = name
    .replace(/\.zip$/i, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
  const safeFileName = `${safeBase || 'submission'}.zip`;
  const contentType = rawMime || 'application/zip';

  return { contentType, safeFileName };
}

export async function uploadStorySubmissionZip(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<{
  storagePath: string;
  fileName: string;
  fileSizeBytes: number;
  contentType: string;
}> {
  const { contentType, safeFileName } = await validateZipArchiveFile(file);

  if (!storage) {
    throw new Error(
      'Cloud storage is currently unavailable. Please check your connection and try again.',
    );
  }

  const submissionFolderId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `sub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  const storagePath = `submissions/${submissionFolderId}/${safeFileName}`;
  const storageRef = ref(storage, storagePath);

  await new Promise<void>((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType,
      customMetadata: {
        originalFileName: file.name,
        submissionId: submissionFolderId,
      },
    });

    uploadTask.on(
      'state_changed',
      (snapshot: UploadTaskSnapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (err: StorageError) => {
        reject(
          new Error(
            err?.message ||
              'Failed to upload ZIP archive due to a network or storage permission error.',
          ),
        );
      },
      () => {
        if (onProgress) onProgress(100);
        resolve();
      },
    );
  });

  return {
    storagePath,
    fileName: safeFileName,
    fileSizeBytes: file.size,
    contentType,
  };
}
