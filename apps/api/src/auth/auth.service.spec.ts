import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService, formatUserId } from './auth.service';
import { RegisterDto } from './dto/register.dto';

function createTestPasswordHash(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 1024,
    timeCost: 1,
    parallelism: 1,
  });
}

describe('AuthService', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    authSession: {
      updateMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn().mockResolvedValue({ id: 'audit-1' }),
    },
  };
  const jwt = {
    signAsync: jest.fn().mockResolvedValue('signed-access-token'),
    verifyAsync: jest.fn(),
  };
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    jwt.signAsync.mockResolvedValue('signed-access-token');
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  describe('register', () => {
    it('creates listener accounts with an Argon2id password hash', async () => {
      prisma.user.findFirst.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'user-id',
        username: 'sakthi',
        email: 'sakthi@user.kathaisolli.local',
        displayName: 'sakthi',
        role: UserRole.LISTENER,
        isActive: true,
      });

      const input: RegisterDto = {
        username: 'sakthi',
        password: 'securePassword123',
        phoneNumber: '+919876543210',
      };
      const result = await service.register(input);

      expect(prisma.user.findFirst).toHaveBeenCalled();
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            username: 'sakthi',
            email: 'sakthi@user.kathaisolli.local',
            role: UserRole.LISTENER,
            phoneNumber: '+919876543210',
            isActive: true,
          }),
        }),
      );
      const createArgument = prisma.user.create.mock.calls[0][0];
      expect(createArgument.data.passwordHash).toMatch(/^\$argon2id\$/);
      expect(createArgument.data.passwordHash).not.toBe(input.password);
      expect(result).toMatchObject({
        message: 'Your Kathaisolli account has been created successfully!',
        accessToken: 'signed-access-token',
        tokenType: 'Bearer',
        expiresIn: 604800,
        user: {
          id: 'user-id',
          role: UserRole.LISTENER,
        },
      });
    });

    it('rejects duplicate username registration with ConflictException', async () => {
      prisma.user.findFirst.mockResolvedValue({ id: 'existing-id' });

      const input: RegisterDto = {
        username: 'sakthi',
        password: 'securePassword123',
      };

      await expect(service.register(input)).rejects.toThrow(ConflictException);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('logs in successfully with valid credentials and returns JWT session', async () => {
      const passwordHash = await createTestPasswordHash('myCorrectPassword123');
      prisma.user.findFirst.mockResolvedValue({
        id: 'user-123',
        username: 'listener1',
        email: 'listener@example.com',
        passwordHash,
        role: UserRole.LISTENER,
        displayName: 'கதை கேட்பவர்',
        isActive: true,
        disabledAt: null,
      });

      const result = await service.login({
        email: 'listener@example.com',
        password: 'myCorrectPassword123',
      });

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: {
          OR: [
            { username: 'listener@example.com' },
            { email: 'listener@example.com' },
          ],
        },
      });
      expect(result).toEqual({
        accessToken: 'signed-access-token',
        tokenType: 'Bearer',
        expiresIn: 604800,
        user: {
          id: 'user-123',
          username: 'listener1',
          email: 'listener@example.com',
          displayName: 'கதை கேட்பவர்',
          role: UserRole.LISTENER,
          isActive: true,
          publicId: formatUserId('user-123'),
        },
      });
      expect(jwt.signAsync).toHaveBeenCalled();
    });

    it('logs in successfully with username', async () => {
      const passwordHash = await createTestPasswordHash('myCorrectPassword123');
      prisma.user.findFirst.mockResolvedValue({
        id: 'user-456',
        username: 'sakthi',
        email: 'sakthi@user.kathaisolli.local',
        passwordHash,
        role: UserRole.LISTENER,
        displayName: 'Sakthi',
        isActive: true,
        disabledAt: null,
      });

      const result = await service.login({
        username: 'sakthi',
        password: 'myCorrectPassword123',
      });

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: {
          OR: [
            { username: 'sakthi' },
            { email: 'sakthi' },
          ],
        },
      });
      expect(result.user.username).toBe('sakthi');
      expect(result.accessToken).toBe('signed-access-token');
    });

    it('rejects invalid password without issuing a token', async () => {
      const passwordHash = await createTestPasswordHash('correct-password');
      prisma.user.findFirst.mockResolvedValue({
        id: 'user-id',
        username: 'listener',
        email: 'listener@example.com',
        passwordHash,
        role: UserRole.LISTENER,
        displayName: 'Listener',
        isActive: true,
        disabledAt: null,
      });

      await expect(
        service.login({
          email: 'listener@example.com',
          password: 'wrong-password',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(jwt.signAsync).not.toHaveBeenCalled();
    });

    it('rejects non-existent email without issuing a token', async () => {
      prisma.user.findFirst.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'nonexistent@example.com',
          password: 'anyPassword123',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(jwt.signAsync).not.toHaveBeenCalled();
    });

    it('rejects login when user is disabled', async () => {
      const passwordHash = await createTestPasswordHash('password123');
      prisma.user.findFirst.mockResolvedValue({
        id: 'user-disabled',
        username: 'disabled_user',
        email: 'disabled@example.com',
        passwordHash,
        role: UserRole.LISTENER,
        displayName: 'Disabled User',
        isActive: false,
        disabledAt: new Date(),
      });

      await expect(
        service.login({
          email: 'disabled@example.com',
          password: 'password123',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(jwt.signAsync).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('revokes active auth sessions for the user and returns success', async () => {
      prisma.authSession.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.logout('user-123');

      expect(prisma.authSession.updateMany).toHaveBeenCalledWith({
        where: {
          userId: 'user-123',
          revokedAt: null,
        },
        data: {
          revokedAt: expect.any(Date),
        },
      });
      expect(result).toEqual({ success: true, message: 'Logged out successfully.' });
    });
  });

  describe('forgotPassword', () => {
    it('returns success and generates reset token for valid user', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-123',
        email: 'listener@example.com',
        disabledAt: null,
      });

      const result = await service.forgotPassword({ email: 'listener@example.com' });

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'listener@example.com' },
      });
      expect(jwt.signAsync).toHaveBeenCalledWith(
        expect.objectContaining({ sub: 'user-123', type: 'password_reset' }),
        { expiresIn: 3600 },
      );
      expect(result.success).toBe(true);
    });

    it('returns success even if email does not exist to prevent enumeration', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const result = await service.forgotPassword({ email: 'unknown@example.com' });

      expect(result.success).toBe(true);
      expect(jwt.signAsync).not.toHaveBeenCalled();
    });

    it('rejects approval-based reset request when agreedToTerms is false', async () => {
      await expect(
        service.forgotPassword({
          email: 'listener@example.com',
          username: 'listener_01',
          newPassword: 'NewStrongPassword123',
          reason: 'Forgot my old password',
          agreedToTerms: false,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('hashes pending password with argon2id in auditLog without immediately changing user password', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-123',
        username: 'listener_01',
        email: 'listener@example.com',
        disabledAt: null,
      });

      const result = await service.forgotPassword({
        email: 'listener@example.com',
        username: 'LISTENER_01',
        newPassword: 'NewStrongPassword123',
        reason: 'Changed phone and lost password',
        agreedToTerms: true,
      });

      expect(result.success).toBe(true);
      expect(result.status).toBe('PENDING');
      expect(result.message).toBe('Your password reset request is waiting for admin approval.');
      expect(prisma.user.update).not.toHaveBeenCalled();
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'user-123',
            action: 'PASSWORD_RESET_REQUESTED',
            details: expect.objectContaining({
              status: 'PENDING',
              username: 'listener_01',
              email: 'listener@example.com',
              reason: 'Changed phone and lost password',
              pendingPasswordHash: expect.stringMatching(/^\$argon2id\$/),
              agreedToTerms: true,
              processingDaysMax: 20,
            }),
          }),
        }),
      );
      const createdDetails = prisma.auditLog.create.mock.calls[0][0].data.details;
      expect(createdDetails.pendingPasswordHash).not.toContain('NewStrongPassword123');
    });

    it('returns identical success message without auditLog when username does not match', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-123',
        username: 'listener_01',
        email: 'listener@example.com',
        disabledAt: null,
      });

      const result = await service.forgotPassword({
        email: 'listener@example.com',
        username: 'wrong_user',
        newPassword: 'NewStrongPassword123',
        reason: 'Testing mismatch',
        agreedToTerms: true,
      });

      expect(result.success).toBe(true);
      expect(prisma.auditLog.create).not.toHaveBeenCalled();
    });
  });

  describe('resetPassword', () => {
    it('updates password hash when token is valid', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'user-123', type: 'password_reset' });
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-123',
        disabledAt: null,
      });
      prisma.user.update.mockResolvedValue({ id: 'user-123' });
      prisma.authSession.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.resetPassword({
        token: 'valid-token',
        newPassword: 'newSecurePassword123',
      });

      expect(jwt.verifyAsync).toHaveBeenCalledWith('valid-token');
      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'user-123' },
          data: expect.objectContaining({
            passwordHash: expect.stringMatching(/^\$argon2id\$/),
          }),
        }),
      );
      expect(result.success).toBe(true);
    });

    it('rejects invalid or expired token with BadRequestException', async () => {
      jwt.verifyAsync.mockRejectedValue(new Error('jwt expired'));

      await expect(
        service.resetPassword({
          token: 'expired-token',
          newPassword: 'newSecurePassword123',
        }),
      ).rejects.toThrow();
    });
  });

  describe('refreshToken', () => {
    it('generates a fresh session token for valid user', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-123',
        email: 'listener@example.com',
        displayName: 'Listener',
        role: UserRole.LISTENER,
      });

      const result = await service.refreshToken('user-123');

      expect(result).toMatchObject({
        accessToken: 'signed-access-token',
        tokenType: 'Bearer',
        user: { id: 'user-123' },
      });
    });
  });
});
