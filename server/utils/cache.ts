import { readFile, writeFile } from 'fs/promises';
import { resolve } from 'path';
import type { MetadataCache, CacheEntry, Episode } from '../types/index';

const CACHE_VERSION = 1;
const CACHE_FILE_PATH = resolve('/data/metadata_cache.json');

/**
 * Read cache from disk
 * @returns Cache object or empty cache if file doesn't exist or is invalid
 */
export async function readCache(): Promise<MetadataCache> {
  try {
    const content = await readFile(CACHE_FILE_PATH, 'utf-8');
    const cache = JSON.parse(content) as MetadataCache;

    // Validate cache schema version
    if (cache.schemaVersion !== CACHE_VERSION) {
      console.warn(
        `Cache schema version mismatch. Expected ${CACHE_VERSION}, got ${cache.schemaVersion}. Regenerating cache.`
      );
      return createEmptyCache();
    }

    return cache;
  } catch (error) {
    // File doesn't exist or is invalid JSON
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      console.log('Cache file not found. Creating new cache.');
    } else {
      console.warn('Failed to read cache file:', error);
    }
    return createEmptyCache();
  }
}

/**
 * Write cache to disk atomically (temp file + rename)
 * @param cache - Cache object to write
 */
export async function writeCache(cache: MetadataCache): Promise<void> {
  const tempPath = `${CACHE_FILE_PATH}.tmp`;

  try {
    // Write to temporary file
    await writeFile(tempPath, JSON.stringify(cache, null, 2), 'utf-8');

    // Atomic rename
    const { rename } = await import('fs/promises');
    await rename(tempPath, CACHE_FILE_PATH);

    console.log('Cache written successfully.');
  } catch (error) {
    console.error('Failed to write cache:', error);
    // Clean up temp file if it exists
    try {
      const { unlink } = await import('fs/promises');
      await unlink(tempPath);
    } catch {
      // Ignore cleanup errors
    }
    throw error;
  }
}

/**
 * Create empty cache object
 * @returns Empty MetadataCache
 */
export function createEmptyCache(): MetadataCache {
  return {
    schemaVersion: CACHE_VERSION,
    entries: {},
    timestamp: Date.now(),
  };
}

/**
 * Get cache entry for a file
 * @param cache - Cache object
 * @param filepath - File path
 * @returns Cache entry or undefined
 */
export function getCacheEntry(cache: MetadataCache, filepath: string): CacheEntry | undefined {
  return cache.entries[filepath];
}

/**
 * Add or update cache entry
 * @param cache - Cache object
 * @param filepath - File path
 * @param mtime - File modification time
 * @param metadata - Episode metadata
 */
export function setCacheEntry(
  cache: MetadataCache,
  filepath: string,
  mtime: number,
  metadata: Episode
): void {
  cache.entries[filepath] = {
    filepath,
    lastModified: mtime,
    metadata,
  };
  cache.timestamp = Date.now();
}

/**
 * Remove cache entry
 * @param cache - Cache object
 * @param filepath - File path
 */
export function removeCacheEntry(cache: MetadataCache, filepath: string): void {
  delete cache.entries[filepath];
  cache.timestamp = Date.now();
}

/**
 * Clean up cache by removing entries for deleted files
 * @param cache - Cache object
 * @param existingFiles - Set of current file paths
 * @returns true if cache was modified
 */
export function cleanupCache(cache: MetadataCache, existingFiles: Set<string>): boolean {
  const initialSize = Object.keys(cache.entries).length;
  const keysToDelete: string[] = [];

  for (const filepath of Object.keys(cache.entries)) {
    if (!existingFiles.has(filepath)) {
      keysToDelete.push(filepath);
    }
  }

  for (const filepath of keysToDelete) {
    removeCacheEntry(cache, filepath);
  }

  const finalSize = Object.keys(cache.entries).length;
  const wasModified = initialSize !== finalSize;

  if (wasModified) {
    console.log(
      `Cleaned up ${keysToDelete.length} stale cache entries (${initialSize} -> ${finalSize})`
    );
  }

  return wasModified;
}

/**
 * Check if cache entry needs update
 * @param cacheEntry - Cache entry
 * @param currentMtime - Current file modification time
 * @returns true if entry is stale and needs update
 */
export function isCacheEntryStale(cacheEntry: CacheEntry, currentMtime: number): boolean {
  return currentMtime > cacheEntry.lastModified;
}
