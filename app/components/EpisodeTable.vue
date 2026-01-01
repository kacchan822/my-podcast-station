<script setup lang="ts">
import { computed } from 'vue';
import type { Episode } from '~/server/types';

interface Props {
  episodes: Episode[];
  searchQuery?: string;
  selectedSeries?: string | null;
  selectedGenre?: string | null;
  sortOrder?: 'asc' | 'desc';
}

interface Emits {
  (e: 'update:searchQuery', value: string): void;
  (e: 'update:selectedSeries', value: string | null): void;
  (e: 'update:selectedGenre', value: string | null): void;
  (e: 'update:sortOrder', value: 'asc' | 'desc'): void;
  (e: 'select', episode: Episode): void;
}

const props = withDefaults(defineProps<Props>(), {
  searchQuery: '',
  selectedSeries: null,
  selectedGenre: null,
  sortOrder: 'desc',
});

const emit = defineEmits<Emits>();

// ユニークなシリーズリスト
const seriesOptions = computed(() => {
  const unique = [...new Set(props.episodes.map(ep => ep.series).filter(Boolean))];
  return unique.sort().map(value => ({ value, label: value }));
});

// ユニークなジャンルリスト
const genreOptions = computed(() => {
  const unique = [...new Set(props.episodes.map(ep => ep.genre).filter(Boolean))];
  return unique.sort().map(value => ({ value, label: value }));
});

// フィルタとソートを適用したエピソード
const filteredEpisodes = computed(() => {
  let result = [...props.episodes];

  // 検索フィルタ（title）
  if (props.searchQuery) {
    const query = props.searchQuery.toLowerCase();
    result = result.filter(ep => ep.title.toLowerCase().includes(query));
  }

  // シリーズフィルタ
  if (props.selectedSeries) {
    result = result.filter(ep => ep.series === props.selectedSeries);
  }

  // ジャンルフィルタ
  if (props.selectedGenre) {
    result = result.filter(ep => ep.genre === props.selectedGenre);
  }

  // ソート（公開日）
  result.sort((a, b) => {
    const dateA = new Date(a.published_at || 0).getTime();
    const dateB = new Date(b.published_at || 0).getTime();
    return props.sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
  });

  return result;
});

// テーブルの列定義
const columns = [
  {
    key: 'title',
    label: 'タイトル',
    sortable: false,
  },
  {
    key: 'series',
    label: 'シリーズ',
    sortable: false,
  },
  {
    key: 'genre',
    label: 'ジャンル',
    sortable: false,
  },
  {
    key: 'published_at',
    label: '公開日',
    sortable: false,
  },
  {
    key: 'url',
    label: 'URL',
    sortable: false,
  },
];

// 行クリック
const onRowClick = (episode: Episode) => {
  emit('select', episode);
};

// ソート順の切り替え
const toggleSortOrder = () => {
  emit('update:sortOrder', props.sortOrder === 'asc' ? 'desc' : 'asc');
};
</script>

<template>
  <div class="space-y-4">
    <!-- フィルタコントロール -->
    <div class="flex flex-col md:flex-row gap-4">
      <!-- 検索 -->
      <UInput
        :model-value="searchQuery"
        placeholder="タイトルで検索..."
        icon="i-heroicons-magnifying-glass"
        class="flex-1"
        @update:model-value="emit('update:searchQuery', $event)"
      />

      <!-- シリーズフィルタ -->
      <USelect
        :model-value="selectedSeries ?? undefined"
        :options="[{ value: null, label: '全シリーズ' }, ...seriesOptions]"
        placeholder="シリーズで絞り込み"
        class="w-full md:w-48"
        @update:model-value="emit('update:selectedSeries', $event)"
      />

      <!-- ジャンルフィルタ -->
      <USelect
        :model-value="selectedGenre ?? undefined"
        :options="[{ value: null, label: '全ジャンル' }, ...genreOptions]"
        placeholder="ジャンルで絞り込み"
        class="w-full md:w-48"
        @update:model-value="emit('update:selectedGenre', $event)"
      />

      <!-- ソート切り替えボタン -->
      <UButton
        :icon="sortOrder === 'asc' ? 'i-heroicons-arrow-up' : 'i-heroicons-arrow-down'"
        color="gray"
        variant="outline"
        @click="toggleSortOrder"
      >
        {{ sortOrder === 'asc' ? '昇順' : '降順' }}
      </UButton>
    </div>

    <!-- 結果件数 -->
    <div class="text-sm text-gray-500">{{ filteredEpisodes.length }}件のエピソード</div>

    <!-- テーブル -->
    <UTable :rows="filteredEpisodes" :columns="columns" class="cursor-pointer" @select="onRowClick">
      <!-- タイトル列 -->
      <template #title-data="{ row }">
        <div class="font-medium text-primary-600 dark:text-primary-400">
          {{ row.title }}
        </div>
      </template>

      <!-- URL列（リンクボタン） -->
      <template #url-data="{ row }">
        <UButton
          v-if="row.url"
          :to="row.url"
          target="_blank"
          icon="i-heroicons-link"
          color="gray"
          variant="ghost"
          size="xs"
        />
      </template>
    </UTable>
  </div>
</template>
