import { resolve } from 'path';
import type { Episode } from '../types/index';
import { scanAudioFiles } from '../utils/file-utils';
import {
  readCache,
  writeCache,
  getCacheEntry,
  setCacheEntry,
  cleanupCache,
  isCacheEntryStale,
} from '../utils/cache';
import { validateFileExtension, isSymbolicLink } from '../utils/validation';
import { extractMetadata } from '../utils/metadata';

const DATA_DIR = resolve('/data');

export default defineEventHandler(async (): Promise<Episode[]> => {
  try {
    console.log('Scanning audio files...');

    // Scan for audio files
    const files = await scanAudioFiles(DATA_DIR);
    const fileMap = new Map<string, number>(files.map(f => [f.filepath, f.mtime]));
    console.log(`Found ${files.length} audio files`);

    // Read cache
    const cache = await readCache();
    const cacheHits: string[] = [];
    const cacheMisses: string[] = [];
    let cacheWasModified = false;

    // Clean up cache (remove entries for deleted files)
    if (cleanupCache(cache, new Set(fileMap.keys()))) {
      cacheWasModified = true;
    }

    // Process each file
    const episodes: Episode[] = [];
    for (const [filepath, mtime] of fileMap.entries()) {
      const absolutePath = resolve(DATA_DIR, filepath);

      // Check if file is a symlink
      if (await isSymbolicLink(absolutePath)) {
        console.warn(`Skipping symbolic link: ${filepath}`);
        continue;
      }

      // Check file extension
      if (!validateFileExtension(filepath)) {
        console.warn(`Skipping non-audio file: ${filepath}`);
        continue;
      }

      // Check cache
      const cacheEntry = getCacheEntry(cache, filepath);

      if (cacheEntry && !isCacheEntryStale(cacheEntry, mtime)) {
        // Cache hit
        cacheHits.push(filepath);
        episodes.push(cacheEntry.metadata);
      } else {
        // Cache miss or stale
        cacheMisses.push(filepath);
        try {
          const metadata = await extractMetadata(absolutePath, filepath);
          setCacheEntry(cache, filepath, mtime, metadata);
          episodes.push(metadata);
          cacheWasModified = true;
        } catch (error) {
          console.error(`Failed to process file ${filepath}:`, error);
          // Continue processing other files
        }
      }
    }

    // Log cache statistics
    console.log(`Cache stats: ${cacheHits.length} hits, ${cacheMisses.length} misses`);

    // Write cache if modified
    if (cacheWasModified) {
      await writeCache(cache);
    } else {
      console.log('Cache unchanged, skipping write');
    }

    // Sort episodes by published_at (descending, newest first)
    episodes.sort((a, b) => {
      const aDate = new Date(String(a.published_at || 0)).getTime();
      const bDate = new Date(String(b.published_at || 0)).getTime();
      return bDate - aDate;
    });

    return episodes;
  } catch (error) {
    console.error('Error in episodes API:', error);
    return [];
  }
});
