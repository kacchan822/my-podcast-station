/**
 * Episode metadata type definition
 */
export interface Episode {
  title: string;
  url?: string;
  genre?: string;
  series?: string;
  published_at?: string | number;
  filepath: string;
}

/**
 * Cache entry for a single file
 */
export interface CacheEntry {
  filepath: string;
  lastModified: number;
  metadata: Episode;
}

/**
 * Metadata cache structure
 */
export interface MetadataCache {
  schemaVersion: number;
  entries: Record<string, CacheEntry>;
  timestamp: number;
}

/**
 * File info from directory scan
 */
export interface FileInfo {
  filepath: string;
  mtime: number;
}
