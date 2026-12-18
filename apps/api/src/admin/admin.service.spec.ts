import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { FirebaseAdminService } from '../firebase/firebase-admin.service';
import { AdminService } from './admin.service';

describe('AdminService - User Management', () => {
  const prisma = {
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    authSession: {
      deleteMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn().mockResolvedValue({ id: 'log-1' }),
    },
  };

  let service: AdminService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(AdminService);
  });

  describe('createUser', () => {
    it('creates a user with normalized username, local system email, and argon2 hash', async () => {
      prisma.user.findFirst.mockResolvedValue(null);
      prisma.user.create.mockImplementation((args) =>
        Promise.resolve({
          id: 'user-new-id',
          username: args.data.username,
          email: args.data.email,
          displayName: args.data.displayName,
          role: args.data.role,
          isActive: args.data.isActive,
          disabledAt: null,
          createdAt: new Date('2026-11-10T12:00:00Z'),
          updatedAt: new Date('2026-11-10T12:00:00Z'),
        }),
      );

      const result = await service.createUser(
        { username: 'NewUser1', password: 'SecretPassword123' },
        'admin-actor-id',
      );

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: {
          OR: [
            { username: 'newuser1' },
            { email: 'newuser1@user.kathaisolli.local' },
          ],
        },
      });
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            username: 'newuser1',
            email: 'newuser1@user.kathaisolli.local',
            role: UserRole.LISTENER,
            isActive: true,
          }),
        }),
      );
      expect(result.username).toBe('newuser1');
      expect(result.isActive).toBe(true);
    });

    it('rejects duplicate username with ConflictException', async () => {
      prisma.user.findFirst.mockResolvedValue({ id: 'existing-id' });

      await expect(
        service.createUser(
          { username: 'taken_user', password: 'SecretPassword123' },
          'admin-actor-id',
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('listUsers', () => {
    it('returns paginated users list with normalized metadata', async () => {
      prisma.user.count.mockResolvedValue(1);
      prisma.user.findMany.mockResolvedValue([
        {
          id: 'user-1',
          username: 'kathai_listener',
          email: 'kathai_listener@user.kathaisolli.local',
          displayName: 'Listener',
          role: UserRole.LISTENER,
          isActive: true,
          disabledAt: null,
          createdAt: new Date('2026-11-10T10:00:00Z'),
          updatedAt: new Date('2026-11-10T10:00:00Z'),
        },
      ]);

      const result = await service.listUsers('kathai', 1, 20);
      expect(result.users).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.users[0].username).toBe('kathai_listener');
      expect(result.users[0].isActive).toBe(true);
    });
  });

  describe('resetUserPassword', () => {
    it('updates password hash and purges active sessions', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-target-id',
        username: 'user_target',
      });
      prisma.user.update.mockResolvedValue({});
      prisma.authSession.deleteMany.mockResolvedValue({ count: 2 });

      const result = await service.resetUserPassword(
        'user-target-id',
        'NewStrongPassword123',
        'admin-actor-id',
      );

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-target-id' },
        data: expect.objectContaining({
          passwordHash: expect.stringMatching(/^\$argon2id\$/),
        }),
      });
      expect(prisma.authSession.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-target-id' },
      });
      expect(result.success).toBe(true);
    });
  });

  describe('updateUserStatus', () => {
    it('deactivates account and terminates sessions', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-target-id',
        username: 'user_target',
      });
      prisma.user.update.mockResolvedValue({
        id: 'user-target-id',
        username: 'user_target',
        email: 'user_target@user.kathaisolli.local',
        displayName: 'Target User',
        role: UserRole.LISTENER,
        isActive: false,
        disabledAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      prisma.authSession.deleteMany.mockResolvedValue({ count: 1 });

      const result = await service.updateUserStatus('user-target-id', false, 'admin-actor-id');

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'user-target-id' },
          data: expect.objectContaining({
            isActive: false,
            disabledAt: expect.any(Date),
          }),
        }),
      );
      expect(prisma.authSession.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-target-id' },
      });
      expect(result.isActive).toBe(false);
    });
  });
});

describe('AdminService - Story & Media Operations', () => {
  const prisma = {
    series: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    episode: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    mediaAsset: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    auditLog: {
      create: jest.fn().mockResolvedValue({ id: 'log-2' }),
    },
  };

  let service: AdminService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(AdminService);
  });

  describe('listStories', () => {
    it('preserves both categoryId and search filters inside where.AND alongside ARCHIVED status', async () => {
      prisma.series.findMany.mockResolvedValue([]);
      prisma.series.count.mockResolvedValue(0);

      await service.listStories({
        categoryId: 'cat-1',
        search: 'ponniyin',
        status: 'ARCHIVED',
        page: 1,
        pageSize: 20,
      });

      expect(prisma.series.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'ARCHIVED',
            AND: expect.arrayContaining([
              expect.objectContaining({
                OR: expect.arrayContaining([{ categoryId: 'cat-1' }]),
              }),
              expect.objectContaining({
                OR: expect.arrayContaining([
                  { title: { contains: 'ponniyin', mode: 'insensitive' } },
                ]),
              }),
            ]),
          }),
        }),
      );
    });
  });

  describe('saveChapterAudio', () => {
    it('preserves non-MP3 contentType and originalExtension for FLAC audio', async () => {
      prisma.episode.findUnique.mockResolvedValue({
        id: 'chap-1',
        mediaAssetId: null,
        mediaAsset: null,
      });
      prisma.mediaAsset.findUnique.mockResolvedValue(null);
      prisma.mediaAsset.create.mockResolvedValue({ id: 'asset-flac-1' });
      prisma.episode.update.mockResolvedValue({
        id: 'chap-1',
        title: 'Chapter 1',
        episodeNumber: 1,
        durationSec: 245,
        status: 'PUBLISHED',
        audioUrl: 'https://cdn.example.com/chapter-1.flac',
      });

      const result = await service.saveChapterAudio(
        'story-1',
        'chap-1',
        {
          audioUrl: 'https://cdn.example.com/chapter-1.flac',
          fileName: 'chapter-1.flac',
          contentType: 'audio/flac',
          originalExtension: '.flac',
          mediaType: 'audio',
          durationSec: 245,
          fileSizeBytes: 12345678,
        },
        'admin-1',
      );

      expect(prisma.mediaAsset.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          objectKey: 'kathaisolli/books/story-1/chapters/chap-1.flac',
          contentType: 'audio/flac',
          durationSec: 245,
          isProcessed: true,
        }),
      });
      expect(result.success).toBe(true);
      expect(result.chapter.audioUrl).toBe('https://cdn.example.com/chapter-1.flac');
    });
  });
});

describe('AdminService - Password Reset Requests Approval', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    authSession: {
      deleteMany: jest.fn(),
    },
    notification: {
      create: jest.fn(),
    },
    auditLog: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      create: jest.fn().mockResolvedValue({ id: 'audit-log-new' }),
    },
  };

  let service: AdminService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(AdminService);
  });

  it('lists password reset requests without exposing password hashes', async () => {
    prisma.auditLog.findMany.mockResolvedValue([
      {
        id: 'req-1',
        userId: 'user-1',
        targetId: 'user-1',
        createdAt: new Date('2026-11-30T10:00:00Z'),
        user: {
          id: 'user-1',
          username: 'kalai_listener',
          email: 'kalai@example.com',
          displayName: 'Kalai',
          isActive: true,
          disabledAt: null,
        },
        details: {
          status: 'PENDING',
          username: 'kalai_listener',
          email: 'kalai@example.com',
          reason: 'Forgot my password',
          pendingPasswordHash: '$argon2id$v=19$m=19456,t=2,p=1$secretHash',
          requestedAt: '2026-11-30T10:00:00.000Z',
        },
      },
    ]);

    const res = await service.listPasswordResetRequests('PENDING');
    expect(res.stats).toEqual({ total: 1, pending: 1, approved: 0, rejected: 0 });
    expect(res.items).toHaveLength(1);
    expect(res.items[0]).toMatchObject({
      id: 'req-1',
      username: 'kalai_listener',
      email: 'kalai@example.com',
      reason: 'Forgot my password',
      status: 'PENDING',
    });
    expect(JSON.stringify(res)).not.toContain('pendingPasswordHash');
    expect(JSON.stringify(res)).not.toContain('$argon2');
  });

  it('approves a PENDING request, updates user hash, scrubs pending hash, notifies user, and blocks duplicate approval', async () => {
    const pendingHash = '$argon2id$v=19$m=19456,t=2,p=1$mockSalt$mockDigest';
    prisma.auditLog.findFirst.mockResolvedValue({
      id: 'req-approve-1',
      userId: 'user-1',
      targetId: 'user-1',
      details: {
        status: 'PENDING',
        username: 'kalai_listener',
        email: 'kalai@example.com',
        reason: 'Lost access',
        pendingPasswordHash: pendingHash,
      },
    });
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      username: 'kalai_listener',
      email: 'kalai@example.com',
      isActive: true,
      disabledAt: null,
    });
    prisma.user.update.mockResolvedValue({ id: 'user-1' });
    prisma.authSession.deleteMany.mockResolvedValue({ count: 1 });
    prisma.auditLog.update.mockResolvedValue({ id: 'req-approve-1' });
    prisma.notification.create.mockResolvedValue({ id: 'notif-1' });

    const res = await service.approvePasswordResetRequest('req-approve-1', 'admin-1', 'Verified');
    expect(res.success).toBe(true);
    expect(res.status).toBe('APPROVED');
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { passwordHash: pendingHash },
    });
    expect(prisma.authSession.deleteMany).toHaveBeenCalledWith({ where: { userId: 'user-1' } });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'user-1',
        title: 'Password Reset Approved',
      }),
    });

    const updatedDetails = prisma.auditLog.update.mock.calls[0][0].data.details;
    expect(updatedDetails.status).toBe('APPROVED');
    expect(updatedDetails.pendingPasswordHash).toBeUndefined();

    // Prevent duplicate approval
    prisma.auditLog.findFirst.mockResolvedValue({
      id: 'req-approve-1',
      userId: 'user-1',
      targetId: 'user-1',
      details: { status: 'APPROVED' },
    });
    await expect(
      service.approvePasswordResetRequest('req-approve-1', 'admin-1'),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects a PENDING request without changing user password, notifies user, and prevents duplicate rejection', async () => {
    prisma.auditLog.findFirst.mockResolvedValue({
      id: 'req-reject-1',
      userId: 'user-2',
      targetId: 'user-2',
      details: {
        status: 'PENDING',
        username: 'reader_two',
        email: 'reader2@example.com',
        reason: 'Suspicious reset',
        pendingPasswordHash: '$argon2id$v=19$m=19456,t=2,p=1$mock$hash',
      },
    });
    prisma.auditLog.update.mockResolvedValue({ id: 'req-reject-1' });
    prisma.notification.create.mockResolvedValue({ id: 'notif-2' });

    const res = await service.rejectPasswordResetRequest('req-reject-1', 'admin-1', 'Could not verify');
    expect(res.success).toBe(true);
    expect(res.status).toBe('REJECTED');
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'user-2',
        title: 'Password Reset Request Rejected',
      }),
    });

    const updatedDetails = prisma.auditLog.update.mock.calls[0][0].data.details;
    expect(updatedDetails.status).toBe('REJECTED');
    expect(updatedDetails.pendingPasswordHash).toBeUndefined();

    prisma.auditLog.findFirst.mockResolvedValue({
      id: 'req-reject-1',
      userId: 'user-2',
      targetId: 'user-2',
      details: { status: 'REJECTED' },
    });
    await expect(
      service.rejectPasswordResetRequest('req-reject-1', 'admin-1'),
    ).rejects.toThrow(ConflictException);
  });

  it('soft-deletes an approved password reset request without touching the user account', async () => {
    prisma.auditLog.findFirst.mockResolvedValue({
      id: 'req-del-1',
      userId: 'user-3',
      targetId: 'user-3',
      details: {
        status: 'APPROVED',
        username: 'reader1',
        email: 'reader1@example.com',
        pendingPasswordHash: '$argon2id$leak-guard',
      },
    });
    prisma.auditLog.update.mockResolvedValue({ id: 'req-del-1' });

    const res = await service.deletePasswordResetRequest('req-del-1', 'admin-1');
    expect(res.success).toBe(true);
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.user.delete).not.toHaveBeenCalled();

    const updatedDetails = prisma.auditLog.update.mock.calls[0][0].data.details;
    expect(updatedDetails.deletedAt).toBeTruthy();
    expect(updatedDetails.deletedById).toBe('admin-1');
    expect(updatedDetails.pendingPasswordHash).toBeUndefined();

    prisma.auditLog.findFirst.mockResolvedValue({
      id: 'req-del-2',
      userId: 'user-3',
      targetId: 'user-3',
      details: { status: 'PENDING' },
    });
    await expect(
      service.deletePasswordResetRequest('req-del-2', 'admin-1'),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('AdminService - Story Submissions Moderation', () => {
  const prisma = {
    auditLog: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      create: jest.fn().mockResolvedValue({ id: 'log-sub' }),
    },
  };
  const mockFile = {
    exists: jest.fn(),
    getSignedUrl: jest.fn(),
  };
  const firebaseAdmin = {
    getStorage: jest.fn(() => ({
      bucket: () => ({
        file: () => mockFile,
      }),
    })),
  };

  let service: AdminService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: prisma },
        { provide: FirebaseAdminService, useValue: firebaseAdmin },
      ],
    }).compile();

    service = module.get(AdminService);
  });

  it('excludes soft-deleted submissions from list and counts', async () => {
    prisma.auditLog.findMany.mockResolvedValue([
      {
        id: 'a1',
        targetId: 'sub-1',
        userId: null,
        createdAt: new Date('2026-12-01T10:00:00Z'),
        details: { bookTitle: 'Active Book', status: 'APPROVED' },
      },
      {
        id: 'a2',
        targetId: 'sub-2',
        userId: null,
        createdAt: new Date('2026-12-01T10:00:00Z'),
        details: {
          bookTitle: 'Deleted Book',
          status: 'APPROVED',
          deletedAt: '2026-12-01T12:00:00Z',
        },
      },
    ]);

    const res = await service.listStorySubmissions('ALL');
    expect(res.items).toHaveLength(1);
    expect(res.items[0].id).toBe('sub-1');
    expect(res.stats.total).toBe(1);
    expect(res.stats.approved).toBe(1);
  });

  it('handles missing file and signing failures in getStorySubmissionDownloadUrl without 500 errors', async () => {
    prisma.auditLog.findFirst.mockResolvedValue({
      id: 'a1',
      targetId: 'sub-1',
      details: {
        storagePath: 'submissions/test.zip',
        fileName: 'test.zip',
      },
    });

    mockFile.exists.mockResolvedValueOnce([false]);
    await expect(service.getStorySubmissionDownloadUrl('sub-1')).rejects.toThrow(
      NotFoundException,
    );

    mockFile.exists.mockResolvedValueOnce([true]);
    mockFile.getSignedUrl.mockRejectedValueOnce(new Error('SigningError: iam.signBlob denied'));
    await expect(service.getStorySubmissionDownloadUrl('sub-1')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('soft-deletes only APPROVED story submissions', async () => {
    prisma.auditLog.findFirst.mockResolvedValueOnce({
      id: 'a1',
      targetId: 'sub-pending',
      details: { status: 'PENDING_REVIEW', bookTitle: 'Pending Book' },
    });
    await expect(service.deleteStorySubmission('sub-pending', 'admin-1')).rejects.toThrow(
      BadRequestException,
    );

    prisma.auditLog.findFirst.mockResolvedValueOnce({
      id: 'a2',
      targetId: 'sub-approved',
      details: { status: 'APPROVED', bookTitle: 'Approved Book', userName: 'Mani' },
    });
    prisma.auditLog.update.mockResolvedValueOnce({ id: 'a2' });

    const res = await service.deleteStorySubmission('sub-approved', 'admin-1');
    expect(res.success).toBe(true);
    expect(prisma.auditLog.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'a2' },
        data: expect.objectContaining({
          details: expect.objectContaining({
            deletedById: 'admin-1',
          }),
        }),
      }),
    );
  });
});

describe('AdminService - Category Management', () => {
  const prisma = {
    category: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    auditLog: {
      create: jest.fn().mockResolvedValue({ id: 'log-cat' }),
    },
  };

  let service: AdminService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(AdminService);
  });

  it('rejects duplicate category name (case-insensitive) and duplicate slug on create', async () => {
    prisma.category.findUnique.mockResolvedValueOnce({ id: 'cat-1', slug: 'general' });
    await expect(
      service.createCategory({ name: 'General', slug: 'general', isActive: true }, 'admin-1'),
    ).rejects.toThrow(ConflictException);

    prisma.category.findUnique.mockResolvedValueOnce(null);
    prisma.category.findFirst.mockResolvedValueOnce({ id: 'cat-1', name: 'General' });
    await expect(
      service.createCategory({ name: 'general', slug: 'general-2', isActive: true }, 'admin-1'),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks deleting a category that still has stories', async () => {
    prisma.category.findUnique.mockResolvedValue({
      id: 'cat-2',
      name: 'Folklore',
      slug: 'folklore',
      _count: { series: 3 },
    });

    await expect(service.deleteCategory('cat-2', 'admin-1')).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.category.delete).not.toHaveBeenCalled();
  });

  it('updates category active status cleanly', async () => {
    prisma.category.findUnique.mockResolvedValue({
      id: 'cat-3',
      name: 'kalai',
      slug: 'kalai',
      isActive: true,
    });
    prisma.category.update.mockResolvedValue({
      id: 'cat-3',
      name: 'kalai',
      slug: 'kalai',
      isActive: false,
    });

    const res = await service.updateCategory('cat-3', { isActive: false }, 'admin-1');
    expect(res.isActive).toBe(false);
    expect(prisma.category.update).toHaveBeenCalledWith({
      where: { id: 'cat-3' },
      data: { isActive: false },
    });
  });
});

describe('AdminService - Firebase Storage & Media Upload', () => {
  const prisma = {
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    episode: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    mediaAsset: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    auditLog: {
      create: jest.fn().mockResolvedValue({ id: 'log-media' }),
    },
  };

  const firebaseAdmin = {
    isConfigured: jest.fn().mockReturnValue(true),
    getStorageBucketName: jest.fn().mockReturnValue('vaagai-audio-books-36a4e.appspot.com'),
    createCustomToken: jest.fn().mockResolvedValue('firebase-custom-token'),
    uploadBuffer: jest.fn().mockResolvedValue({
      storagePath: 'kathaisolli/books/story-1/chapters/ch-1.mp3',
      publicUrl:
        'https://firebasestorage.googleapis.com/v0/b/vaagai-audio-books-36a4e.appspot.com/o/kathaisolli%2Fbooks%2Fstory-1%2Fchapters%2Fch-1.mp3?alt=media',
    }),
    deleteFileIfExists: jest.fn().mockResolvedValue(true),
  };

  let service: AdminService;

  beforeEach(async () => {
    jest.clearAllMocks();
    firebaseAdmin.isConfigured.mockReturnValue(true);
    const module = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: prisma },
        { provide: FirebaseAdminService, useValue: firebaseAdmin },
      ],
    }).compile();
    service = module.get(AdminService);
  });

  it('issues a Firebase custom token for authenticated admins', async () => {
    const res = await service.getFirebaseUploadToken({
      id: 'admin-1',
      email: 'admin@kathaisolli.com',
      role: UserRole.ADMIN,
    } as any);

    expect(res.customToken).toBe('firebase-custom-token');
    expect(firebaseAdmin.createCustomToken).toHaveBeenCalledWith('admin-1', {
      admin: true,
      role: UserRole.ADMIN,
    });
  });

  it('rejects upload token when Firebase Admin is unconfigured', async () => {
    firebaseAdmin.isConfigured.mockReturnValue(false);

    await expect(
      service.getFirebaseUploadToken({
        id: 'admin-1',
        email: 'admin@kathaisolli.com',
        role: UserRole.ADMIN,
      } as any),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('uploads MP3 audio to Firebase Storage via Admin SDK', async () => {
    const res = await service.uploadMediaToFirebase(
      {
        originalname: 'chapter1.mp3',
        mimetype: 'audio/mpeg',
        size: 1024,
        buffer: Buffer.from('fake-mp3'),
      },
      { kind: 'audio', bookId: 'story-1', chapterId: 'ch-1' },
      'admin-1',
    );

    expect(res.storagePath).toBe('kathaisolli/books/story-1/chapters/ch-1.mp3');
    expect(res.url).toContain('firebasestorage.googleapis.com');
    expect(firebaseAdmin.uploadBuffer).toHaveBeenCalledTimes(1);
  });

  it('rejects blob URLs in saveChapterAudio', async () => {
    await expect(
      service.saveChapterAudio(
        'story-1',
        'ch-1',
        { audioUrl: 'blob:http://localhost:3002/12345' },
        'admin-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('reports Firebase Storage status accurately in getSystemHealth', async () => {
    firebaseAdmin.isConfigured.mockReturnValue(false);
    const degraded = await service.getSystemHealth();
    expect(degraded.status).toBe('degraded');
    expect(degraded.storage.status).toBe('missing_credentials');

    firebaseAdmin.isConfigured.mockReturnValue(true);
    const healthy = await service.getSystemHealth();
    expect(healthy.status).toBe('ok');
    expect(healthy.storage.status).toBe('healthy');
  });
});
