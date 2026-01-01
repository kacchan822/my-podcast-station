import { basename, extname } from 'path';
import type { Episode } from '../types/index';
import { sanitizeMetadataValue, validateUrl } from './validation';

/**
 * Extract metadata from audio file using music-metadata
 * @param filePath - Absolute file path
 * @param relativePath - Relative path from /data
 * @returns Episode metadata or fallback
 */
export async function extractMetadata(filePath: string, relativePath: string): Promise<Episode> {
  try {
    // Dynamic import to handle ESM module
    const mm = await import('music-metadata');
    // @ts-expect-error - parseFile exists at runtime but type definitions are incomplete
    const metadata = await mm.parseFile(filePath);
    const { common } = metadata;

    // Get filename without extension
    const filenameWithoutExt = basename(filePath, extname(filePath));

    // Extract and sanitize metadata
    const title = sanitizeMetadataValue(common.title || filenameWithoutExt);
    const url = sanitizeMetadataValue(
      Array.isArray(common.comment) ? common.comment[0] : common.comment
    );
    const genre = sanitizeMetadataValue(
      Array.isArray(common.genre) ? common.genre[0] : common.genre
    );
    const series = sanitizeMetadataValue(common.album);
    const publishedAt = sanitizeMetadataValue(
      common.date || (common.year ? String(common.year) : undefined)
    );

    // Validate URL if present
    const validatedUrl = url && validateUrl(url) ? url : undefined;

    return {
      title: title || filenameWithoutExt,
      url: validatedUrl,
      genre,
      series,
      published_at: publishedAt,
      filepath: relativePath,
    };
  } catch (error) {
    console.warn(`Failed to parse metadata from ${filePath}:`, error);

    // Return fallback metadata with filename as title
    const filenameWithoutExt = basename(filePath, extname(filePath));
    return {
      title: filenameWithoutExt,
      filepath: relativePath,
    };
  }
}

/**
 * Format published_at date for display
 * @param publishedAt - Published date (ISO string or year)
 * @returns Formatted date string
 */
export function formatPublishedAt(publishedAt: string | number | undefined): string {
  if (!publishedAt) return '';

  const dateStr = String(publishedAt);

  // If it looks like a year (4 digits), just return it
  if (/^\d{4}$/.test(dateStr)) {
    return dateStr;
  }

  // Try to parse as ISO date
  try {
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
  } catch {
    // Fall through to return original string
  }

  return dateStr;
}
