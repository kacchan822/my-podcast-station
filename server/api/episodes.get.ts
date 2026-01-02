import { resolve } from 'path';
import { randomUUID, createHash } from 'crypto';
import { createError } from 'h3';
import type { H3Event } from 'h3';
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
let lastResponseCache: {
  signature: string;
  episodes: Episode[];
} | null = null;

function getRequestId(event: H3Event): string {
  return (event.context.requestId as string) || randomUUID();
}

function buildSignature(fileMap: Map<string, number>): string {
  const hash = createHash('sha1');
  const entries = [...fileMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  for (const [filepath, mtime] of entries) {
    hash.update(filepath);
    hash.update(String(mtime));
  }
  return hash.digest('hex');
}

export default defineEventHandler(async (event): Promise<Episode[]> => {
  const requestId = getRequestId(event);

  try {
    console.info('[episodes][request]', {
      id: requestId,
      url: event.node.req.url,
      method: event.node.req.method,
    });

    console.log(`[episodes][scan][${requestId}] scanning audio files`);

    // Scan for audio files
    const files = await scanAudioFiles(DATA_DIR);
    const fileMap = new Map<string, number>(files.map(f => [f.filepath, f.mtime]));
    console.log(`[episodes][scan][${requestId}] found ${files.length} audio files`);

    const signature = buildSignature(fileMap);
    if (lastResponseCache && lastResponseCache.signature === signature) {
      console.info('[episodes][memory-cache-hit]', {
        id: requestId,
        signature,
        count: lastResponseCache.episodes.length,
      });
      return lastResponseCache.episodes;
    }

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
          console.error(
            `[episodes][process][${requestId}] failed to process file ${filepath}:`,
            error
          );
          // Continue processing other files
        }
      }
    }

    // Log cache statistics
    console.info('[episodes][cache]', {
      id: requestId,
      hits: cacheHits.length,
      misses: cacheMisses.length,
    });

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

    console.info('[episodes][response]', {
      id: requestId,
      count: episodes.length,
    });

    lastResponseCache = { signature, episodes };

    return episodes;
  } catch (error) {
    console.error(`[episodes][error][${requestId}]`, error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error',
      message: 'エピソードの取得に失敗しました。時間をおいて再度お試しください。',
      data: { code: 'EPISODES_FETCH_FAILED', requestId },
    });
  }
});
