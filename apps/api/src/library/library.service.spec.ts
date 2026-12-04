import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { LibraryService } from './library.service';

describe('LibraryService - Listening History & Completion', () => {
  const prisma = {
    playbackProgress: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      upsert: jest.fn(),
    },
    episode: {
      findMany: jest.fn(),
    },
  };

  let service: LibraryService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        LibraryService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(LibraryService);
  });

  it('marks episode completed at 90% threshold and preserves completion on replay', async () => {
    prisma.playbackProgress.findUnique.mockResolvedValueOnce(null);
    prisma.playbackProgress.upsert.mockResolvedValueOnce({
      id: 'prog-1',
      userId: 'user-1',
      episodeId: 'ep-1',
      positionSec: 90,
      durationSec: 100,
      completedFlag: true,
    });

    const firstRes = await service.updateProgress('user-1', {
      episodeId: 'ep-1',
      positionSec: 90,
      durationSec: 100,
    });
    expect(firstRes.isCompleted).toBe(true);
    expect(firstRes.completionPercentage).toBe(100);

    // Re-listening from 15s should preserve completedFlag = true
    prisma.playbackProgress.findUnique.mockResolvedValueOnce({
      positionSec: 90,
      durationSec: 100,
      completedFlag: true,
    });
    prisma.playbackProgress.upsert.mockResolvedValueOnce({
      id: 'prog-1',
      userId: 'user-1',
      episodeId: 'ep-1',
      positionSec: 15,
      durationSec: 100,
      completedFlag: true,
    });

    const replayRes = await service.updateProgress('user-1', {
      episodeId: 'ep-1',
      positionSec: 15,
      durationSec: 100,
    });
    expect(replayRes.isCompleted).toBe(true);
    expect(prisma.playbackProgress.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          completedFlag: true,
          positionSec: 15,
        }),
      }),
    );
  });

  it('computes story-level counts, latest chapter, and overall percentage', async () => {
    prisma.episode.findMany.mockResolvedValue([
      { id: 'ep-1', title: 'Introduction', episodeNumber: 1, durationSec: 100 },
      { id: 'ep-2', title: 'Aanaya nayanar', episodeNumber: 2, durationSec: 100 },
      { id: 'ep-3', title: 'Adhipatha nayanar', episodeNumber: 3, durationSec: 100 },
      { id: 'ep-4', title: 'Amarneethi nayanar', episodeNumber: 4, durationSec: 100 },
      { id: 'ep-5', title: 'Appoothi adigal nayanar', episodeNumber: 5, durationSec: 100 },
    ]);

    prisma.playbackProgress.findMany.mockResolvedValue([
      {
        episodeId: 'ep-3',
        positionSec: 45,
        durationSec: 100,
        completedFlag: false,
        lastPlayedAt: new Date('2026-12-04T10:00:00Z'),
      },
      {
        episodeId: 'ep-2',
        positionSec: 95,
        durationSec: 100,
        completedFlag: true,
        lastPlayedAt: new Date('2026-12-04T09:30:00Z'),
      },
      {
        episodeId: 'ep-1',
        positionSec: 100,
        durationSec: 100,
        completedFlag: true,
        lastPlayedAt: new Date('2026-12-04T09:00:00Z'),
      },
    ]);

    const summary = await service.getStoryProgress('user-1', 'series-1');
    expect(summary.totalChapters).toBe(5);
    expect(summary.completedCount).toBe(2);
    expect(summary.listeningCount).toBe(1);
    expect(summary.unlistenedCount).toBe(2);
    expect(summary.overallProgressPercent).toBe(40);
    expect(summary.lastListenedEpisode?.episodeId).toBe('ep-3');
  });
});
