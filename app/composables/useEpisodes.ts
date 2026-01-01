import { watchEffect } from 'vue';
import type { Episode } from '~/server/types';

export const useEpisodes = () => {
  const episodes = useState<Episode[]>('episodes', () => []);
  const loading = useState<boolean>('episodes-loading', () => false);
  const error = useState<Error | null>('episodes-error', () => null);

  // SSR/CSR両方で同期されるデータフェッチ
  const {
    data,
    pending,
    error: fetchError,
    refresh,
  } = useAsyncData<Episode[]>('episodes', () => $fetch('/api/episodes'), {
    server: true,
    lazy: false,
  });

  // 初期レンダリングで同期（SSR/CSR差分を減らす）
  if (data.value) {
    episodes.value = data.value;
  }
  loading.value = pending.value;
  error.value = (fetchError.value as Error | null) ?? null;

  // フェッチ結果をグローバルステートへ反映
  watchEffect(() => {
    if (data.value) {
      episodes.value = data.value;
    }
  });

  // ローディング状態を同期
  watchEffect(() => {
    loading.value = pending.value;
  });

  // エラー状態を同期
  watchEffect(() => {
    error.value = (fetchError.value as Error | null) ?? null;
  });

  // 手動リフレッシュ用
  const fetchEpisodes = async () => {
    await refresh();
  };

  return {
    episodes,
    loading,
    error,
    fetchEpisodes,
  };
};
