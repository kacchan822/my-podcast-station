<template>
  <div class="min-h-screen bg-gray-100 p-8">
    <div class="max-w-4xl mx-auto">
      <h1 class="text-4xl font-bold mb-8 text-gray-800">My Podcast Station</h1>

      <!-- Loading state -->
      <div v-if="loading" class="text-center py-8">
        <p class="text-gray-600">Loading episodes...</p>
      </div>

      <!-- Error state -->
      <div
        v-else-if="error"
        class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-8"
      >
        <p class="font-bold">Error loading episodes</p>
        <p>{{ error }}</p>
      </div>

      <!-- Episodes list -->
      <div v-else>
        <p class="mb-4 text-gray-600">Found {{ episodes.length }} episodes</p>

        <div class="space-y-4">
          <div
            v-for="episode in episodes"
            :key="episode.filepath"
            class="bg-white p-4 rounded shadow"
          >
            <h2 class="text-xl font-semibold text-gray-800">{{ episode.title }}</h2>
            <div class="mt-2 text-sm text-gray-600">
              <p v-if="episode.series"><strong>Series:</strong> {{ episode.series }}</p>
              <p v-if="episode.genre"><strong>Genre:</strong> {{ episode.genre }}</p>
              <p v-if="episode.published_at">
                <strong>Published:</strong> {{ episode.published_at }}
              </p>
              <p><strong>File:</strong> {{ episode.filepath }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Episode } from '~/server/types/index';

const episodes = ref<Episode[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);

onMounted(async () => {
  try {
    const response = await fetch('/api/episodes');
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    episodes.value = await response.json();
    console.log(`Loaded ${episodes.value.length} episodes`);
  } catch (e) {
    error.value = String(e);
    console.error('Error loading episodes:', e);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
/* Styles handled by Tailwind CSS */
</style>
