import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs';
import type { App, ServiceAccount } from 'firebase-admin/app';
import type { Auth, DecodedIdToken, UserRecord } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';
import type { Storage } from 'firebase-admin/storage';

export const DEFAULT_FIREBASE_PROJECT_ID = 'vaagai-audio-books-36a4e';
export const DEFAULT_FIREBASE_STORAGE_BUCKET = 'vaagai-audio-books-36a4e.appspot.com';

function getFirebaseAdminModules(): {
  appPkg: typeof import('firebase-admin/app');
  authPkg: typeof import('firebase-admin/auth');
  firestorePkg: typeof import('firebase-admin/firestore');
  storagePkg: typeof import('firebase-admin/storage');
} | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const appPkg = require('firebase-admin/app');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const authPkg = require('firebase-admin/auth');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const firestorePkg = require('firebase-admin/firestore');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const storagePkg = require('firebase-admin/storage');
    return { appPkg, authPkg, firestorePkg, storagePkg };
  } catch (error: any) {
    return null;
  }
}

@Injectable()
export class FirebaseAdminService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseAdminService.name);
  private app: App | null = null;
  private auth: Auth | null = null;
  private firestore: Firestore | null = null;
  private storage: Storage | null = null;
  private configured = false;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    this.initializeFirebaseAdmin();
  }

  private initializeFirebaseAdmin(): void {
    const modules = getFirebaseAdminModules();
    if (!modules) {
      this.logger.warn(
        '[FirebaseAdminService] Optional firebase-admin modules are not currently available in this serverless runtime environment. Core authentication and Neon database operations remain fully functional.',
      );
      this.clearAppServices();
      return;
    }

    const { appPkg } = modules;
    const projectId =
      this.configService.get<string>('FIREBASE_PROJECT_ID') ||
      process.env.FIREBASE_PROJECT_ID ||
      DEFAULT_FIREBASE_PROJECT_ID;
    const rawBucket =
      this.configService.get<string>('FIREBASE_STORAGE_BUCKET') ||
      process.env.FIREBASE_STORAGE_BUCKET ||
      this.configService.get<string>('VITE_FIREBASE_STORAGE_BUCKET') ||
      process.env.VITE_FIREBASE_STORAGE_BUCKET ||
      DEFAULT_FIREBASE_STORAGE_BUCKET;
    const storageBucket = rawBucket.replace(/^gs:\/\//, '').trim() || DEFAULT_FIREBASE_STORAGE_BUCKET;
    const rawServiceAccount =
      this.configService.get<string>('FIREBASE_SERVICE_ACCOUNT_JSON') ||
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    const credentialsPath =
      this.configService.get<string>('GOOGLE_APPLICATION_CREDENTIALS') ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS;
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production' ||
      process.env.NODE_ENV === 'production';

    if (projectId !== DEFAULT_FIREBASE_PROJECT_ID) {
      this.failInitialization(
        `Firebase Admin is configured for an unexpected project. Set FIREBASE_PROJECT_ID to ${DEFAULT_FIREBASE_PROJECT_ID}.`,
        isProduction,
      );
      return;
    }

    const existingApps = appPkg.getApps();
    if (existingApps.length === 0 && !rawServiceAccount?.trim() && !credentialsPath?.trim()) {
      this.failInitialization(
        'Firebase Admin credentials are missing. Configure FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS.',
        isProduction,
      );
      return;
    }

    if (existingApps.length === 0 && !rawServiceAccount?.trim() && credentialsPath?.trim()) {
      if (!fs.existsSync(credentialsPath.trim())) {
        this.failInitialization(
          'GOOGLE_APPLICATION_CREDENTIALS points to a file that does not exist.',
          isProduction,
        );
        return;
      }
    }

    try {
      if (existingApps.length > 0) {
        const existingApp = existingApps.find(
          (candidate) =>
            candidate.options.projectId === projectId &&
            candidate.options.storageBucket === storageBucket &&
            Boolean(candidate.options.credential),
        );

        if (!existingApp) {
          throw new Error('An existing Firebase Admin app has incompatible configuration.');
        }

        this.setAppServices(existingApp, modules);
        this.logger.log('Reusing the existing Firebase Admin app.');
        return;
      }

      const credential = rawServiceAccount?.trim()
        ? appPkg.cert(this.parseServiceAccount(rawServiceAccount))
        : appPkg.applicationDefault();

      const app = appPkg.initializeApp({
        credential,
        projectId,
        storageBucket,
      });

      this.setAppServices(app, modules);
      this.logger.log(`Firebase Admin SDK initialized for project ${projectId}.`);
    } catch {
      this.clearAppServices();
      const message =
        'Firebase Admin initialization failed. Verify the server-side credentials, project ID, and Storage bucket configuration.';
      this.logger.error(message);
      if (isProduction) {
        throw new Error(message);
      }
    }
  }

  private parseServiceAccount(raw: string): ServiceAccount {
    const trimmed = raw.trim();
    let json = trimmed;

    if (!trimmed.startsWith('{')) {
      const base64 = trimmed.replace(/\s+/g, '');
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 === 1) {
        throw new Error('Service account must be JSON or valid base64-encoded JSON.');
      }

      const decoded = Buffer.from(base64, 'base64');
      if (decoded.toString('base64').replace(/=+$/, '') !== base64.replace(/=+$/, '')) {
        throw new Error('Service account must be JSON or valid base64-encoded JSON.');
      }
      json = decoded.toString('utf8');
    }

    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('Service account JSON must be an object.');
    }

    const account = parsed as Record<string, unknown>;
    const projectId = account.project_id;
    const clientEmail = account.client_email;
    const privateKey = account.private_key;
    if (
      typeof projectId !== 'string' ||
      typeof clientEmail !== 'string' ||
      typeof privateKey !== 'string'
    ) {
      throw new Error('Service account JSON is missing required fields.');
    }
    if (projectId !== DEFAULT_FIREBASE_PROJECT_ID) {
      throw new Error('Service account project does not match the configured Firebase project.');
    }

    return { projectId, clientEmail, privateKey };
  }

  private setAppServices(
    app: App,
    modules?: {
      authPkg: typeof import('firebase-admin/auth');
      firestorePkg: typeof import('firebase-admin/firestore');
      storagePkg: typeof import('firebase-admin/storage');
    },
  ): void {
    const mods = modules || getFirebaseAdminModules();
    if (!mods) return;
    this.app = app;
    this.auth = mods.authPkg.getAuth(app);
    this.firestore = mods.firestorePkg.getFirestore(app);
    this.storage = mods.storagePkg.getStorage(app);
    this.configured = true;
  }

  private clearAppServices(): void {
    this.configured = false;
    this.app = null;
    this.auth = null;
    this.firestore = null;
    this.storage = null;
  }

  private failInitialization(message: string, isProduction: boolean): void {
    this.clearAppServices();
    if (isProduction) {
      throw new Error(message);
    }
    this.logger.warn(message);
  }

  public isConfigured(): boolean {
    return this.configured;
  }

  public getApp(): App {
    if (!this.app || !this.configured) {
      throw new Error(
        '[FirebaseAdminService] Firebase Admin App is not configured. Configure server-side Firebase credentials.',
      );
    }
    return this.app;
  }

  public getAuth(): Auth {
    if (!this.auth || !this.configured) {
      throw new Error(
        '[FirebaseAdminService] Firebase Auth is not configured. Configure server-side Firebase credentials.',
      );
    }
    return this.auth;
  }

  public getFirestore(): Firestore {
    if (!this.firestore || !this.configured) {
      throw new Error(
        '[FirebaseAdminService] Cloud Firestore is not configured. Configure server-side Firebase credentials.',
      );
    }
    return this.firestore;
  }

  public getStorage(): Storage {
    if (!this.storage || !this.configured) {
      throw new Error(
        '[FirebaseAdminService] Firebase Storage is not configured. Configure server-side Firebase credentials.',
      );
    }
    return this.storage;
  }

  /**
   * Verifies a Firebase ID token sent in the Authorization header.
   * Throws an error if the token is invalid, expired, or revoked.
   */
  public async verifyIdToken(
    idToken: string,
    checkRevoked = false,
  ): Promise<DecodedIdToken> {
    const auth = this.getAuth();
    return auth.verifyIdToken(idToken, checkRevoked);
  }

  /**
   * Retrieves a Firebase Auth user record by UID.
   */
  public async getUser(uid: string): Promise<UserRecord> {
    const auth = this.getAuth();
    return auth.getUser(uid);
  }

  /**
   * Retrieves a Firebase Auth user record by email address.
   */
  public async getUserByEmail(email: string): Promise<UserRecord | null> {
    const auth = this.getAuth();
    try {
      return await auth.getUserByEmail(email);
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'auth/user-not-found'
      ) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Sets custom claims for RBAC (e.g. role: 'ADMIN', 'CREATOR', 'LISTENER').
   */
  public async setCustomUserClaims(
    uid: string,
    claims: Record<string, unknown>,
  ): Promise<void> {
    const auth = this.getAuth();
    await auth.setCustomUserClaims(uid, claims);
    this.logger.log('Updated Firebase custom user claims.');
  }

  /**
   * Mints a short-lived Firebase Custom Token with RBAC claims so authenticated
   * admins/creators can upload directly to Firebase Storage under Security Rules.
   */
  public async createCustomToken(
    uid: string,
    developerClaims?: Record<string, unknown>,
  ): Promise<string> {
    const auth = this.getAuth();
    return auth.createCustomToken(uid, developerClaims);
  }

  /**
   * Returns the configured Storage bucket name.
   */
  public getStorageBucketName(): string {
    return (
      this.app?.options.storageBucket ||
      process.env.FIREBASE_STORAGE_BUCKET ||
      process.env.VITE_FIREBASE_STORAGE_BUCKET ||
      DEFAULT_FIREBASE_STORAGE_BUCKET
    ).replace(/^gs:\/\//, '');
  }

  /**
   * Uploads a Buffer directly to Firebase Storage via Admin SDK.
   */
  public async uploadBuffer(
    storagePath: string,
    buffer: Buffer,
    contentType: string,
    metadata?: Record<string, string>,
  ): Promise<{ storagePath: string; publicUrl: string }> {
    const storage = this.getStorage();
    const bucketName = this.getStorageBucketName();
    const bucket = storage.bucket(bucketName);
    const file = bucket.file(storagePath);

    await file.save(buffer, {
      resumable: false,
      metadata: {
        contentType,
        cacheControl: 'public, max-age=31536000',
        ...(metadata ? { metadata } : {}),
      },
    });

    const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(storagePath)}?alt=media`;
    return { storagePath, publicUrl };
  }

  /**
   * Deletes an object from Firebase Storage if it exists and Admin SDK is configured.
   * Returns true if deleted, false if skipped or not found.
   */
  public async deleteFileIfExists(storagePath?: string | null): Promise<boolean> {
    if (!storagePath || !this.configured || !this.storage) {
      return false;
    }
    const cleanPath = this.extractStoragePath(storagePath);
    if (!cleanPath) return false;

    try {
      const bucket = this.storage.bucket(this.getStorageBucketName());
      await bucket.file(cleanPath).delete({ ignoreNotFound: true });
      return true;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Failed to delete Firebase Storage object "${cleanPath}": ${message}`);
      return false;
    }
  }

  /**
   * Extracts a bucket-relative object path from either a raw path or a Firebase download URL.
   */
  public extractStoragePath(pathOrUrl: string): string | null {
    const trimmed = pathOrUrl.trim();
    if (!trimmed) return null;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return trimmed.replace(/^\/+/, '');
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname === 'firebasestorage.googleapis.com') {
        const match = /\/o\/([^?]+)/.exec(parsed.pathname);
        if (match?.[1]) {
          return decodeURIComponent(match[1]);
        }
      }
    } catch {
      return null;
    }
    return null;
  }
}
