<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import type { Episode } from '~/server/types';

interface Props {
  currentEpisode: Episode | null;
  isPlaying: boolean;
}

interface Emits {
  (e: 'play'): void;
  (e: 'pause'): void;
  (e: 'next'): void;
  (e: 'previous'): void;
  (e: 'ended'): void;
  (e: 'timeupdate', currentTime: number, duration: number): void;
}

const props = withDefaults(defineProps<Props>(), {
  currentEpisode: null,
  isPlaying: false,
});
const emit = defineEmits<Emits>();

const audioRef = ref<HTMLAudioElement | null>(null);
const currentTime = ref(0);
const duration = ref(0);
const volume = ref(1);

// 再生/一時停止の切り替え
const togglePlay = () => {
  if (props.isPlaying) {
    emit('pause');
  } else {
    emit('play');
  }
};

// audio要素のイベントハンドラ
const onTimeUpdate = () => {
  if (audioRef.value) {
    currentTime.value = audioRef.value.currentTime;
    duration.value = audioRef.value.duration || 0;
    emit('timeupdate', currentTime.value, duration.value);
  }
};

const onEnded = () => {
  emit('ended');
};

// シークバーの操作
const seek = (event: Event) => {
  if (audioRef.value) {
    const target = event.target as HTMLInputElement;
    audioRef.value.currentTime = parseFloat(target.value);
  }
};

// ボリュームの変更
const changeVolume = (event: Event) => {
  if (audioRef.value) {
    const target = event.target as HTMLInputElement;
    volume.value = parseFloat(target.value);
    audioRef.value.volume = volume.value;
  }
};

// 時間のフォーマット (秒 -> mm:ss)
const formatTime = (seconds: number): string => {
  if (!isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// エピソードやaudio要素の準備が揃ったらロード＆再生
watchEffect(() => {
  const audio = audioRef.value;
  const episode = props.currentEpisode;
  if (!audio || !episode) return;

  audio.src = `/audio/${episode.filepath}`;
  audio.load();

  if (props.isPlaying) {
    nextTick(() => {
      audioRef.value?.play().catch(() => {});
    });
  }
});

// isPlayingが変わったら再生/一時停止
watch(
  () => props.isPlaying,
  playing => {
    const audio = audioRef.value;
    if (!audio) return;
    if (playing) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }
);
</script>

<template>
  <div
    v-if="currentEpisode"
    class="fixed bottom-0 left-0 right-0 bg-gray-800 text-white shadow-lg border-t border-gray-700 z-50"
  >
    <div class="max-w-7xl mx-auto px-4 py-3">
      <!-- 音声要素 -->
      <audio ref="audioRef" @timeupdate="onTimeUpdate" @ended="onEnded" />

      <!-- エピソード情報 -->
      <div class="flex items-center justify-between mb-2">
        <div class="flex-1 min-w-0">
          <h3 class="text-sm font-semibold truncate">
            {{ currentEpisode.title }}
          </h3>
          <p class="text-xs text-gray-400 truncate">
            {{ currentEpisode.series }} • {{ currentEpisode.published_at }}
          </p>
        </div>

        <!-- URLボタン -->
        <UButton
          v-if="currentEpisode.url"
          :to="currentEpisode.url"
          target="_blank"
          icon="i-heroicons-link"
          color="gray"
          variant="ghost"
          size="xs"
          class="ml-2"
        >
          記事を開く
        </UButton>
      </div>

      <!-- コントロール -->
      <div class="flex items-center gap-4">
        <!-- 前のトラック -->
        <UButton
          icon="i-heroicons-backward"
          color="gray"
          variant="ghost"
          size="sm"
          @click="emit('previous')"
        />

        <!-- 再生/一時停止 -->
        <UButton
          :icon="isPlaying ? 'i-heroicons-pause' : 'i-heroicons-play'"
          color="primary"
          size="sm"
          @click="togglePlay"
        />

        <!-- 次のトラック -->
        <UButton
          icon="i-heroicons-forward"
          color="gray"
          variant="ghost"
          size="sm"
          @click="emit('next')"
        />

        <!-- 再生時間 -->
        <span class="text-xs text-gray-400 min-w-[40px]">
          {{ formatTime(currentTime) }}
        </span>

        <!-- シークバー -->
        <input
          type="range"
          :value="currentTime"
          :max="duration || 0"
          step="0.1"
          class="flex-1 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-primary-500"
          @input="seek"
        />

        <!-- 残り時間 -->
        <span class="text-xs text-gray-400 min-w-[40px]">
          {{ formatTime(duration) }}
        </span>

        <!-- ボリュームアイコン -->
        <UIcon name="i-heroicons-speaker-wave" class="w-4 h-4 text-gray-400" />

        <!-- ボリュームスライダー -->
        <input
          type="range"
          :value="volume"
          min="0"
          max="1"
          step="0.01"
          class="w-20 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-primary-500"
          @input="changeVolume"
        />
      </div>
    </div>
  </div>
</template>
