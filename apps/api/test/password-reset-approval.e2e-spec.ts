import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AdminController } from '../src/admin/admin.controller';
import { AdminService } from '../src/admin/admin.service';
import { AuthModule } from '../src/auth/auth.module';
import { NotificationsModule } from '../src/notifications/notifications.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Admin Password Reset Approval Workflow (e2e)', () => {
  let app: INestApplication;
  const users = new Map<string, any>();
  const auditLogs = new Map<string, any>();
  const notifications: any[] = [];

  const mockPrisma: any = {
    user: {
      findFirst: jest.fn(async ({ where }: any) => {
        const list = [...users.values()];
        return (
          list.find((u) => {
            if (where?.OR) {
              return where.OR.some((clause: any) =>
                Object.entries(clause).every(([k, v]) => u[k] === v),
              );
            }
            return Object.entries(where || {}).every(([k, v]) => u[k] === v);
          }) || null
        );
      }),
      findUnique: jest.fn(async ({ where }: any) => {
        const list = [...users.values()];
        return (
          list.find((u) => {
            if (where?.id) return u.id === where.id;
            if (where?.email) return u.email === where.email;
            if (where?.username) return u.username === where.username;
            return false;
          }) || null
        );
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const u = users.get(where.id);
        if (!u) throw new Error('User not found');
        const next = { ...u, ...data, updatedAt: new Date() };
        users.set(where.id, next);
        return next;
      }),
    },
    authSession: {
      deleteMany: jest.fn(async () => ({ count: 1 })),
      updateMany: jest.fn(async () => ({ count: 1 })),
    },
    notification: {
      create: jest.fn(async ({ data }: any) => {
        const item = {
          id: randomUUID(),
          ...data,
          isRead: false,
          createdAt: new Date(),
        };
        notifications.unshift(item);
        return item;
      }),
      findMany: jest.fn(async ({ where }: any) =>
        notifications.filter((n) => n.userId === where.userId),
      ),
    },
    auditLog: {
      create: jest.fn(async ({ data }: any) => {
        const row = {
          id: randomUUID(),
          ...data,
          createdAt: new Date(),
        };
        auditLogs.set(row.id, row);
        return row;
      }),
      findMany: jest.fn(async ({ where }: any) => {
        return [...auditLogs.values()]
          .filter(
            (l) =>
              (!where?.action || l.action === where.action) &&
              (!where?.targetType || l.targetType === where.targetType),
          )
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((l) => ({
            ...l,
            user: l.userId ? users.get(l.userId) || null : null,
          }));
      }),
      findFirst: jest.fn(async ({ where }: any) => {
        return (
          [...auditLogs.values()].find(
            (l) =>
              (!where?.id || l.id === where.id) &&
              (!where?.action || l.action === where.action) &&
              (!where?.targetType || l.targetType === where.targetType),
          ) || null
        );
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const row = auditLogs.get(where.id);
        if (!row) throw new Error('AuditLog not found');
        const next = { ...row, ...data };
        auditLogs.set(where.id, next);
        return next;
      }),
    },
  };

  let adminToken: string;
  let listenerToken: string;
  const listenerId = randomUUID();
  const adminId = randomUUID();
  const initialPassword = 'OldPassword123!';
  const approvedNewPassword = 'ApprovedNewPassword456!';
  const rejectedNewPassword = 'RejectedNewPassword789!';

  beforeAll(async () => {
    const oldHash = await argon2.hash(initialPassword, { type: argon2.argon2id });
    const adminHash = await argon2.hash('AdminSecret123!', { type: argon2.argon2id });

    users.set(listenerId, {
      id: listenerId,
      username: 'kalai_reader',
      email: 'kalai_reader@example.com',
      displayName: 'Kalai Reader',
      passwordHash: oldHash,
      role: UserRole.LISTENER,
      isActive: true,
      disabledAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    users.set(adminId, {
      id: adminId,
      username: 'admin_chief',
      email: 'admin@kathaisolli.local',
      displayName: 'Admin Chief',
      passwordHash: adminHash,
      role: UserRole.ADMIN,
      isActive: true,
      disabledAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        PrismaModule,
        AuthModule,
        NotificationsModule,
      ],
      controllers: [AdminController],
      providers: [AdminService],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@kathaisolli.local', password: 'AdminSecret123!' })
      .expect(200);
    adminToken = adminLogin.body.accessToken;

    const listenerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'kalai_reader@example.com', password: initialPassword })
      .expect(200);
    listenerToken = listenerLogin.body.accessToken;
  });

  afterAll(async () => {
    await app?.close();
  });

  it('completes full request -> pending -> admin approve -> login new password -> admin reject -> keep old password workflow', async () => {
    // 1. User submits Forgot Password request
    const forgotRes = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({
        username: 'kalai_reader',
        email: 'kalai_reader@example.com',
        newPassword: approvedNewPassword,
        reason: 'Changed phone and forgot password',
        agreedToTerms: true,
      })
      .expect(200);

    expect(forgotRes.body.success).toBe(true);
    expect(forgotRes.body.status).toBe('PENDING');
    expect(forgotRes.body.message).toBe(
      'Your password reset request is waiting for admin approval.',
    );

    // Password must NOT be changed before approval
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'kalai_reader@example.com', password: approvedNewPassword })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'kalai_reader@example.com', password: initialPassword })
      .expect(200);

    // 2. Non-admin RBAC enforcement
    await request(app.getHttpServer())
      .get('/api/v1/admin/password-reset-requests')
      .expect(401);

    await request(app.getHttpServer())
      .get('/api/v1/admin/password-reset-requests')
      .set('Authorization', `Bearer ${listenerToken}`)
      .expect(403);

    // 3. Admin lists PENDING requests without password hashes exposed
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/admin/password-reset-requests?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(listRes.body.items).toHaveLength(1);
    const req1 = listRes.body.items[0];
    expect(req1.username).toBe('kalai_reader');
    expect(req1.email).toBe('kalai_reader@example.com');
    expect(req1.reason).toBe('Changed phone and forgot password');
    expect(req1.status).toBe('PENDING');
    expect(JSON.stringify(listRes.body)).not.toContain(approvedNewPassword);
    expect(JSON.stringify(listRes.body)).not.toContain('$argon2');

    // 4. Admin approves request
    const approveRes = await request(app.getHttpServer())
      .post(`/api/v1/admin/password-reset-requests/${req1.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reviewNote: 'Verified ownership' })
      .expect(201);

    expect(approveRes.body.success).toBe(true);
    expect(approveRes.body.status).toBe('APPROVED');

    // Duplicate approval blocked
    await request(app.getHttpServer())
      .post(`/api/v1/admin/password-reset-requests/${req1.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({})
      .expect(409);

    // 5. User logs in with NEW password; old password no longer works
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'kalai_reader@example.com', password: initialPassword })
      .expect(401);

    const newLoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'kalai_reader@example.com', password: approvedNewPassword })
      .expect(200);
    expect(newLoginRes.body.accessToken).toBeTruthy();

    // User notification created
    const notifAfterApprove = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${newLoginRes.body.accessToken}`)
      .expect(200);
    expect(notifAfterApprove.body.some((n: any) => n.title === 'Password Reset Approved')).toBe(
      true,
    );

    // 6. User submits a second request and Admin REJECTS it
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({
        username: 'kalai_reader',
        email: 'kalai_reader@example.com',
        newPassword: rejectedNewPassword,
        reason: 'Second test request',
        agreedToTerms: true,
      })
      .expect(200);

    const pendingList2 = await request(app.getHttpServer())
      .get('/api/v1/admin/password-reset-requests?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(pendingList2.body.items).toHaveLength(1);
    const req2 = pendingList2.body.items[0];

    const rejectRes = await request(app.getHttpServer())
      .post(`/api/v1/admin/password-reset-requests/${req2.id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reviewNote: 'Unverified request' })
      .expect(201);

    expect(rejectRes.body.success).toBe(true);
    expect(rejectRes.body.status).toBe('REJECTED');

    // 7. Existing password remains unchanged; rejected password fails
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'kalai_reader@example.com', password: rejectedNewPassword })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'kalai_reader@example.com', password: approvedNewPassword })
      .expect(200);

    const notifAfterReject = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${newLoginRes.body.accessToken}`)
      .expect(200);
    expect(
      notifAfterReject.body.some((n: any) => n.title === 'Password Reset Request Rejected'),
    ).toBe(true);
  });
});
