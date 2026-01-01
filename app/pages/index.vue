<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Episode } from '~/server/types';

// Composables
const { episodes, loading, error } = useEpisodes();
const { currentEpisode, isPlaying, play, pause, resume, next, previous, ended } = usePlayer();

// SSR時はローディング表示を抑止してハイドレーション差分を防ぐ
const showLoading = computed(() => import.meta.client && loading.value);

// フィルタとソートの状態
const searchQuery = ref('');
const selectedSeries = ref<string | null>(null);
const selectedGenre = ref<string | null>(null);
const sortOrder = ref<'asc' | 'desc'>('desc');

// エピソードが選択されたら再生
const onEpisodeSelect = (episode: Episode) => {
  play(episode, episodes.value);
};

// プレイヤーのイベントハンドラ
const onPlay = () => {
  resume();
};

const onPause = () => {
  pause();
};

const onNext = () => {
  next();
};

const onPrevious = () => {
  previous();
};

const onEnded = () => {
  ended();
};
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900 pb-32">
    <!-- ヘッダー -->
    <header class="bg-white dark:bg-gray-800 shadow">
      <div class="max-w-7xl mx-auto px-4 py-6">
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white">My Podcast Station</h1>
      </div>
    </header>

    <!-- メインコンテンツ -->
    <main class="max-w-7xl mx-auto px-4 py-8">
      <ClientOnly>
        <!-- ローディング -->
        <div v-if="showLoading" class="flex justify-center py-12">
          <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 animate-spin text-primary-500" />
        </div>

        <!-- エラー -->
        <UAlert
          v-else-if="error"
          color="red"
          variant="soft"
          title="エラーが発生しました"
          :description="error.message"
        />

        <!-- エピソードテーブル -->
        <EpisodeTable
          v-else
          :episodes="episodes"
          :search-query="searchQuery"
          :selected-series="selectedSeries"
          :selected-genre="selectedGenre"
          :sort-order="sortOrder"
          @update:search-query="searchQuery = $event"
          @update:selected-series="selectedSeries = $event"
          @update:selected-genre="selectedGenre = $event"
          @update:sort-order="sortOrder = $event"
          @select="onEpisodeSelect"
        />

        <template #fallback>
          <div class="flex justify-center py-12 text-gray-500">読み込み中...</div>
        </template>
      </ClientOnly>
    </main>

    <!-- オーディオプレイヤー（固定位置） -->
    <AudioPlayer
      :current-episode="currentEpisode"
      :is-playing="isPlaying"
      @play="onPlay"
      @pause="onPause"
      @next="onNext"
      @previous="onPrevious"
      @ended="onEnded"
    />
  </div>
</template>
