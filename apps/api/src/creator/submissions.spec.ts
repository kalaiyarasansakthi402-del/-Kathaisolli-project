import { BadRequestException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../auth/roles.decorator';
import { AdminController } from '../admin/admin.controller';
import { AdminService } from '../admin/admin.service';
import { CreatorService } from './creator.service';
import { PrismaService } from '../prisma/prisma.service';

describe('Story Submissions Workflow', () => {
  const prisma = {
    auditLog: {
      create: jest.fn().mockResolvedValue({ id: 'log-1' }),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  let creatorService: CreatorService;
  let adminService: AdminService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        CreatorService,
        AdminService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    creatorService = module.get(CreatorService);
    adminService = module.get(AdminService);
  });

  it('enforces ADMIN and SUPER_ADMIN roles on admin submission endpoints', () => {
    const listRoles = Reflect.getMetadata(
      ROLES_KEY,
      AdminController.prototype.listStorySubmissions,
    );
    const downloadRoles = Reflect.getMetadata(
      ROLES_KEY,
      AdminController.prototype.getStorySubmissionDownloadUrl,
    );
    const reviewRoles = Reflect.getMetadata(
      ROLES_KEY,
      AdminController.prototype.reviewStorySubmission,
    );

    expect(listRoles).toEqual(expect.arrayContaining([UserRole.SUPER_ADMIN, UserRole.ADMIN]));
    expect(listRoles).not.toContain(UserRole.MODERATOR);
    expect(downloadRoles).toEqual(expect.arrayContaining([UserRole.SUPER_ADMIN, UserRole.ADMIN]));
    expect(reviewRoles).toEqual(expect.arrayContaining([UserRole.SUPER_ADMIN, UserRole.ADMIN]));
  });

  it('creates a PENDING_REVIEW story submission with authenticated userId', async () => {
    const res = await creatorService.createStorySubmission(
      {
        userName: 'Kalai',
        email: 'kalai@example.com',
        bookTitle: 'Ponniyin Selvan',
        authorName: 'Kalki',
        narratorName: 'Kuganathan',
        storagePath: 'submissions/12345678-abcd/ponniyin.zip',
        fileName: 'ponniyin.zip',
        fileSizeBytes: 102400,
        contentType: 'application/zip',
        agreedToTerms: true,
      },
      'user-uuid-1',
    );

    expect(res.success).toBe(true);
    expect(res.submission.status).toBe('PENDING_REVIEW');
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-uuid-1',
          action: 'STORY_SUBMISSION',
          targetType: 'StorySubmission',
          details: expect.objectContaining({
            bookTitle: 'Ponniyin Selvan',
            status: 'PENDING_REVIEW',
            agreedToTerms: true,
          }),
        }),
      }),
    );
  });

  it('rejects submission when agreedToTerms is false', async () => {
    await expect(
      creatorService.createStorySubmission(
        {
          userName: 'Kalai',
          email: 'kalai@example.com',
          bookTitle: 'Ponniyin Selvan',
          authorName: 'Kalki',
          storagePath: 'submissions/12345678-abcd/ponniyin.zip',
          fileName: 'ponniyin.zip',
          fileSizeBytes: 102400,
          contentType: 'application/zip',
          agreedToTerms: false,
        },
        null,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns accurate database stats and filters by status', async () => {
    prisma.auditLog.findMany.mockResolvedValue([
      {
        id: 'a1',
        targetId: 'sub-1',
        userId: 'u1',
        createdAt: new Date('2026-11-30T10:00:00Z'),
        details: { bookTitle: 'Tamil Stories', status: 'PENDING_REVIEW', fileSizeBytes: 1000 },
      },
      {
        id: 'a2',
        targetId: 'sub-2',
        userId: 'u2',
        createdAt: new Date('2026-11-30T09:00:00Z'),
        details: { bookTitle: 'History Book', status: 'APPROVED', fileSizeBytes: 2000 },
      },
      {
        id: 'a3',
        targetId: 'sub-3',
        userId: null,
        createdAt: new Date('2026-11-30T08:00:00Z'),
        details: { bookTitle: 'Folk Book', status: 'UNDER_REVIEW', fileSizeBytes: 3000 },
      },
      {
        id: 'a4',
        targetId: 'sub-4',
        userId: null,
        createdAt: new Date('2026-11-30T07:00:00Z'),
        details: { bookTitle: 'Rejected Book', status: 'REJECTED', fileSizeBytes: 4000 },
      },
    ]);

    const res = await adminService.listStorySubmissions('PENDING_REVIEW');
    expect(res.stats).toEqual({
      total: 4,
      pendingReview: 1,
      underReview: 1,
      approved: 1,
      rejected: 1,
    });
    expect(res.items).toHaveLength(1);
    expect(res.items[0].bookTitle).toBe('Tamil Stories');
  });

  it('requires a rejection reason and preserves audit history on review transitions', async () => {
    await expect(
      adminService.reviewStorySubmission('sub-1', 'REJECTED', '   ', 'admin-1'),
    ).rejects.toThrow(BadRequestException);

    prisma.auditLog.findFirst.mockResolvedValue({
      id: 'audit-1',
      targetId: 'sub-1',
      details: { bookTitle: 'Ponniyin Selvan', status: 'PENDING_REVIEW', statusHistory: [] },
    });
    prisma.auditLog.update.mockResolvedValue({});

    const underReview = await adminService.reviewStorySubmission(
      'sub-1',
      'UNDER_REVIEW',
      'Checking audio bitrate',
      'admin-1',
    );
    expect(underReview.status).toBe('UNDER_REVIEW');

    const updateCall = prisma.auditLog.update.mock.calls[0][0];
    expect(updateCall.data.details.statusHistory).toHaveLength(1);
    expect(updateCall.data.details.statusHistory[0]).toEqual(
      expect.objectContaining({
        status: 'UNDER_REVIEW',
        reviewedById: 'admin-1',
        reviewNote: 'Checking audio bitrate',
      }),
    );
  });

  it('validates submission path and requires Firebase Admin Storage for ZIP download', async () => {
    prisma.auditLog.findFirst.mockResolvedValueOnce({
      id: 'audit-bad',
      targetId: 'sub-bad',
      details: { storagePath: '../etc/passwd' },
    });
    await expect(adminService.getStorySubmissionDownloadUrl('sub-bad')).rejects.toThrow(
      BadRequestException,
    );

    prisma.auditLog.findFirst.mockResolvedValueOnce({
      id: 'audit-ok',
      targetId: 'sub-ok',
      details: { storagePath: 'submissions/sub-ok/book.zip', fileName: 'book.zip' },
    });
    await expect(adminService.getStorySubmissionDownloadUrl('sub-ok')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('throws NotFoundException when reviewing unknown submission', async () => {
    prisma.auditLog.findFirst.mockResolvedValue(null);
    await expect(
      adminService.reviewStorySubmission('missing-id', 'APPROVED'),
    ).rejects.toThrow(NotFoundException);
  });
});
