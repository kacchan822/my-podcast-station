import type { Episode } from '~/server/types';

export const usePlayer = () => {
  const currentEpisode = useState<Episode | null>('player-current-episode', () => null);
  const isPlaying = useState<boolean>('player-is-playing', () => false);
  const playlist = useState<Episode[]>('player-playlist', () => []);
  const currentIndex = useState<number>('player-current-index', () => -1);

  const play = (episode: Episode, episodeList?: Episode[]) => {
    currentEpisode.value = episode;
    isPlaying.value = true;

    if (episodeList) {
      playlist.value = episodeList;
      currentIndex.value = episodeList.findIndex(ep => ep.filepath === episode.filepath);
    }
  };

  const pause = () => {
    isPlaying.value = false;
  };

  const resume = () => {
    isPlaying.value = true;
  };

  const next = () => {
    if (playlist.value.length === 0 || currentIndex.value === -1) return;

    const nextIndex = currentIndex.value + 1;
    if (nextIndex < playlist.value.length) {
      currentIndex.value = nextIndex;
      currentEpisode.value = playlist.value[nextIndex];
      isPlaying.value = true;
    }
  };

  const previous = () => {
    if (playlist.value.length === 0 || currentIndex.value === -1) return;

    const prevIndex = currentIndex.value - 1;
    if (prevIndex >= 0) {
      currentIndex.value = prevIndex;
      currentEpisode.value = playlist.value[prevIndex];
      isPlaying.value = true;
    }
  };

  const ended = () => {
    // 自動的に次のトラックを再生
    next();
  };

  const syncPlaylist = (episodeList: Episode[]) => {
    playlist.value = episodeList;
    if (currentEpisode.value) {
      currentIndex.value = episodeList.findIndex(
        ep => ep.filepath === currentEpisode.value?.filepath
      );
    }
  };

  return {
    currentEpisode,
    isPlaying,
    play,
    pause,
    resume,
    next,
    previous,
    ended,
    syncPlaylist,
  };
};
