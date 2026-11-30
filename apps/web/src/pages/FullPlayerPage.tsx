import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlayer } from '../context/PlayerContext';
import { COMPLETE_LIBRARY_CATALOG } from '../data/libraryCatalog';
import { PremiumFullPlayer } from '../components/PremiumFullPlayer';

export const FullPlayerPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentTrack, playEpisode } = usePlayer();

  // If no track is loaded on direct navigation to /player, load default book chapter 1
  useEffect(() => {
    if (!currentTrack) {
      const defaultBook =
        COMPLETE_LIBRARY_CATALOG.find((b) => b.slug === 'arthashastram') ||
        COMPLETE_LIBRARY_CATALOG[0];
      const defaultChapter = defaultBook?.chapters[0];
      if (defaultBook && defaultChapter) {
        playEpisode({
          episodeId: defaultChapter.id,
          title: `${defaultBook.tamilTitle} - ${defaultChapter.title}`,
          seriesId: defaultBook.id,
          seriesTitle: defaultBook.title,
          coverImageUrl: defaultBook.coverImageUrl,
          narratorName: defaultBook.authorName || defaultBook.narratorName || 'By Anzles Studio',
          durationSec: defaultChapter.durationSeconds,
          audioUrl: defaultChapter.audioUrl,
        });
      }
    }
  }, [currentTrack, playEpisode]);

  const handleMinimize = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/explore');
    }
  };

  return <PremiumFullPlayer onMinimize={handleMinimize} />;
};

export default FullPlayerPage;
