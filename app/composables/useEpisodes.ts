import { watchEffect, shallowRef } from 'vue';
import type { Episode } from '~/server/types';

const FETCH_TIMEOUT_MS = 10_000;

function formatFetchError(err: unknown): Error {
  const fallback = 'エピソードの取得に失敗しました。時間をおいて再度お試しください。';

  if (err && typeof err === 'object') {
    const maybeAny = err as { statusMessage?: string; message?: string; name?: string };
    const rawMessage = maybeAny.statusMessage || maybeAny.message;

    if (rawMessage?.toLowerCase().includes('timeout')) {
      return new Error('タイムアウトしました。ネットワーク接続を確認してください。');
    }

    if (rawMessage) {
      return new Error(rawMessage);
    }
  }

  if (err instanceof Error) {
    if (err.message.toLowerCase().includes('timeout')) {
      return new Error('タイムアウトしました。ネットワーク接続を確認してください。');
    }
    return new Error(err.message || fallback);
  }

  return new Error(fallback);
}

export const useEpisodes = () => {
  const episodesState = useState<Episode[]>('episodes', () => []);
  const episodes = shallowRef<Episode[]>([]);
  const loading = useState<boolean>('episodes-loading', () => false);
  const error = useState<Error | null>('episodes-error', () => null);

  const fetchEpisodesFromApi = async () => {
    try {
      return await $fetch<Episode[]>('/api/episodes', {
        timeout: FETCH_TIMEOUT_MS,
      });
    } catch (err) {
      throw formatFetchError(err);
    }
  };

  // SSR/CSR両方で同期されるデータフェッチ
  const {
    data,
    pending,
    error: fetchError,
    refresh,
  } = useAsyncData<Episode[]>('episodes', () => fetchEpisodesFromApi(), {
    server: true,
    lazy: false,
  });

  // 初期レンダリングで同期（SSR/CSR差分を減らす）
  if (data.value) {
    episodesState.value = data.value;
  }
  loading.value = pending.value;
  error.value = (fetchError.value as Error | null) ?? null;

  // フェッチ結果をグローバルステートへ反映
  watchEffect(() => {
    if (data.value) {
      episodesState.value = data.value;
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

  // 大規模配列向け shallowRef へコピー（浅いリアクティビティでコスト削減）
  watchEffect(() => {
    episodes.value = episodesState.value;
  });

  // 手動リフレッシュ用
  const fetchEpisodes = async () => {
    error.value = null;
    await refresh();
  };

  return {
    episodes,
    loading,
    error,
    fetchEpisodes,
  };
};
