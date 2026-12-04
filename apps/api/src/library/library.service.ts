import { Injectable, NotFoundException } from '@nestjs/common';
import { ContentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProgressDto } from './dto/update-progress.dto';

@Injectable()
export class LibraryService {
  constructor(private readonly prisma: PrismaService) {}

  async getFavorites(userId: string) {
    const favorites = await this.prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        series: {
          select: {
            id: true,
            slug: true,
            title: true,
            shortDescription: true,
            coverImage: true,
            contentType: true,
            authorName: true,
            narratorName: true,
            ageRating: true,
            publishedAt: true,
            language: { select: { code: true, name: true, nativeName: true } },
            category: { select: { slug: true, name: true } },
          },
        },
      },
    });

    return favorites.map((fav) => ({
      favoriteId: fav.id,
      savedAt: fav.createdAt,
      ...fav.series,
    }));
  }

  async addFavorite(userId: string, seriesId: string) {
    const series = await this.prisma.series.findUnique({
      where: { id: seriesId },
      select: { id: true, status: true },
    });
    if (!series || series.status !== ContentStatus.PUBLISHED) {
      throw new NotFoundException('Published story not found.');
    }

    return this.prisma.favorite.upsert({
      where: {
        userId_seriesId: { userId, seriesId },
      },
      update: {},
      create: { userId, seriesId },
    });
  }

  async removeFavorite(userId: string, seriesId: string) {
    await this.prisma.favorite.deleteMany({
      where: { userId, seriesId },
    });
    return { success: true };
  }

  private static readonly COMPLETION_THRESHOLD = 0.9;

  async getHistory(userId: string) {
    const progressList = await this.prisma.playbackProgress.findMany({
      where: { userId },
      orderBy: { lastPlayedAt: 'desc' },
      take: 200,
      select: {
        id: true,
        positionSec: true,
        durationSec: true,
        completedFlag: true,
        lastPlayedAt: true,
        updatedAt: true,
        episode: {
          select: {
            id: true,
            title: true,
            episodeNumber: true,
            durationSec: true,
            season: {
              select: {
                id: true,
                number: true,
                series: {
                  select: {
                    id: true,
                    slug: true,
                    title: true,
                    coverImage: true,
                    authorName: true,
                    narratorName: true,
                    category: { select: { name: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    return progressList.map((item) => {
      const dur = item.durationSec || item.episode.durationSec || 0;
      const pct =
        item.completedFlag
          ? 100
          : dur > 0
            ? Math.min(100, Math.round((item.positionSec / dur) * 100))
            : 0;
      return {
        progressId: item.id,
        positionSec: item.positionSec,
        durationSec: dur,
        completionPercentage: pct,
        completed: item.completedFlag,
        isCompleted: item.completedFlag,
        lastPlayedAt: item.lastPlayedAt,
        updatedAt: item.updatedAt,
        episode: {
          id: item.episode.id,
          title: item.episode.title,
          number: item.episode.episodeNumber,
        },
        series: item.episode.season.series,
      };
    });
  }

  async updateProgress(userId: string, dto: UpdateProgressDto) {
    const existing = await this.prisma.playbackProgress.findUnique({
      where: {
        userId_episodeId: { userId, episodeId: dto.episodeId },
      },
      select: {
        positionSec: true,
        durationSec: true,
        completedFlag: true,
      },
    });

    const effectiveDuration =
      dto.durationSec > 0 ? dto.durationSec : existing?.durationSec || 0;

    const reachedCompletion =
      Boolean(dto.completedFlag) ||
      (effectiveDuration > 0 &&
        dto.positionSec >= effectiveDuration * LibraryService.COMPLETION_THRESHOLD);

    // Never lose previously completed status if the user re-listens to a chapter
    const isCompleted = Boolean(existing?.completedFlag) || reachedCompletion;
    const now = new Date();

    const saved = await this.prisma.playbackProgress.upsert({
      where: {
        userId_episodeId: { userId, episodeId: dto.episodeId },
      },
      update: {
        positionSec: dto.positionSec,
        durationSec: effectiveDuration,
        completedFlag: isCompleted,
        lastPlayedAt: now,
      },
      create: {
        userId,
        episodeId: dto.episodeId,
        positionSec: dto.positionSec,
        durationSec: effectiveDuration,
        completedFlag: isCompleted,
        lastPlayedAt: now,
      },
    });

    const completionPercentage = isCompleted
      ? 100
      : effectiveDuration > 0
        ? Math.min(100, Math.round((saved.positionSec / effectiveDuration) * 100))
        : 0;

    return {
      ...saved,
      completionPercentage,
      isCompleted,
    };
  }

  async getStoryProgress(userId: string, seriesId: string) {
    const episodes = await this.prisma.episode.findMany({
      where: {
        season: { seriesId },
      },
      orderBy: [{ season: { number: 'asc' } }, { episodeNumber: 'asc' }],
      select: {
        id: true,
        title: true,
        episodeNumber: true,
        durationSec: true,
      },
    });

    const episodeIds = episodes.map((e) => e.id);
    const progressRows =
      episodeIds.length > 0
        ? await this.prisma.playbackProgress.findMany({
            where: {
              userId,
              episodeId: { in: episodeIds },
            },
            orderBy: { lastPlayedAt: 'desc' },
          })
        : [];

    const progressByEp = new Map(progressRows.map((p) => [p.episodeId, p]));

    let completedCount = 0;
    let listeningCount = 0;
    let unlistenedCount = 0;

    const mappedEpisodes = episodes.map((ep) => {
      const prog = progressByEp.get(ep.id);
      const dur = prog?.durationSec || ep.durationSec || 0;
      const pos = prog?.positionSec || 0;
      const isCompleted =
        Boolean(prog?.completedFlag) ||
        (dur > 0 && pos >= dur * LibraryService.COMPLETION_THRESHOLD);
      const status: 'listened' | 'listening' | 'unlistened' = isCompleted
        ? 'listened'
        : prog && (pos > 0 || prog.lastPlayedAt)
          ? 'listening'
          : 'unlistened';

      if (status === 'listened') completedCount++;
      else if (status === 'listening') listeningCount++;
      else unlistenedCount++;

      const completionPercentage = isCompleted
        ? 100
        : dur > 0
          ? Math.min(99, Math.round((pos / dur) * 100))
          : 0;

      return {
        episodeId: ep.id,
        episodeNumber: ep.episodeNumber,
        title: ep.title,
        durationSec: dur,
        positionSec: pos,
        completionPercentage,
        isCompleted,
        status,
        lastPlayedAt: prog?.lastPlayedAt || null,
      };
    });

    const latestRow = progressRows[0] || null;
    const lastListenedEpisode = latestRow
      ? mappedEpisodes.find((e) => e.episodeId === latestRow.episodeId) || null
      : null;

    const totalChapters = mappedEpisodes.length;
    const overallProgressPercent =
      totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0;

    return {
      seriesId,
      totalChapters,
      completedCount,
      listeningCount,
      unlistenedCount,
      overallProgressPercent,
      lastListenedEpisode,
      episodes: mappedEpisodes,
    };
  }

  async getContinueListening(userId: string) {
    const items = await this.prisma.playbackProgress.findMany({
      where: {
        userId,
        completedFlag: false,
        positionSec: { gte: 0 },
      },
      orderBy: { lastPlayedAt: 'desc' },
      take: 10,
      select: {
        id: true,
        positionSec: true,
        durationSec: true,
        lastPlayedAt: true,
        episode: {
          select: {
            id: true,
            title: true,
            episodeNumber: true,
            durationSec: true,
            season: {
              select: {
                id: true,
                number: true,
                series: {
                  select: {
                    id: true,
                    slug: true,
                    title: true,
                    coverImage: true,
                    authorName: true,
                    narratorName: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return items.map((item) => ({
      episodeId: item.episode.id,
      episodeTitle: item.episode.title,
      episodeNumber: item.episode.episodeNumber,
      positionSec: item.positionSec,
      durationSec: item.durationSec || item.episode.durationSec || 0,
      progressPercentage:
        item.durationSec > 0
          ? Math.min(100, Math.round((item.positionSec / item.durationSec) * 100))
          : 0,
      lastPlayedAt: item.lastPlayedAt,
      series: item.episode.season.series,
    }));
  }
}
