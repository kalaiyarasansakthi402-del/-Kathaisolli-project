import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ContentStatus, UserRole } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateStorySubmissionDto } from './dto/story-submission.dto';

@Injectable()
export class CreatorService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        creatorProfile: {
          select: {
            id: true,
            slug: true,
            bio: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return {
      isCreator: user.role === UserRole.CREATOR,
      creatorProfile: user.creatorProfile,
    };
  }

  async getAnalytics(creatorId: string) {
    const seriesList = await this.prisma.series.findMany({
      where: { creatorId },
      select: {
        id: true,
        title: true,
        status: true,
        seasons: {
          select: {
            episodes: {
              select: {
                id: true,
                title: true,
                durationSec: true,
                status: true,
                progress: {
                  select: {
                    positionSec: true,
                    completedFlag: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    let totalEpisodes = 0;
    let publishedEpisodes = 0;
    let totalPlays = 0;
    let totalListeningSec = 0;
    let completedPlays = 0;

    for (const s of seriesList) {
      for (const season of s.seasons) {
        for (const ep of season.episodes) {
          totalEpisodes++;
          if (ep.status === ContentStatus.PUBLISHED) {
            publishedEpisodes++;
          }
          for (const prog of ep.progress) {
            totalPlays++;
            totalListeningSec += prog.positionSec;
            if (prog.completedFlag) {
              completedPlays++;
            }
          }
        }
      }
    }

    const listeningHours = +(totalListeningSec / 3600).toFixed(1);
    const completionRate =
      totalPlays > 0 ? Math.round((completedPlays / totalPlays) * 100) : 0;

    return {
      totalStories: seriesList.length,
      totalEpisodes,
      publishedEpisodes,
      totalPlays,
      listeningHours,
      completionRate,
      topSeries: seriesList.slice(0, 5).map((s) => ({
        id: s.id,
        title: s.title,
        status: s.status,
      })),
    };
  }

  async createStorySubmission(
    input: CreateStorySubmissionDto,
    authenticatedUserId: string | null,
  ) {
    if (!input.agreedToTerms) {
      throw new BadRequestException(
        'You must accept the 30-day review and editorial discretion terms before uploading.',
      );
    }

    if (!input.fileName.toLowerCase().endsWith('.zip')) {
      throw new BadRequestException('Only .zip archive files are permitted.');
    }

    const submissionId = randomUUID();
    const submittedAt = new Date().toISOString();

    await this.prisma.auditLog.create({
      data: {
        userId: authenticatedUserId,
        action: 'STORY_SUBMISSION',
        targetType: 'StorySubmission',
        targetId: submissionId,
        details: {
          id: submissionId,
          userId: authenticatedUserId,
          userName: input.userName.trim(),
          email: input.email.trim().toLowerCase(),
          bookTitle: input.bookTitle.trim(),
          authorName: input.authorName.trim(),
          narratorName: input.narratorName?.trim() || null,
          storagePath: input.storagePath.trim(),
          fileName: input.fileName.trim(),
          fileSizeBytes: input.fileSizeBytes,
          contentType: input.contentType,
          status: 'PENDING_REVIEW',
          agreedToTerms: true,
          processingDaysMax: 30,
          submittedAt,
        },
      },
    });

    return {
      success: true,
      submission: {
        id: submissionId,
        status: 'PENDING_REVIEW' as const,
        submittedAt,
      },
      message:
        'Your audiobook submission has been received and is pending review by our editorial team.',
    };
  }
}
