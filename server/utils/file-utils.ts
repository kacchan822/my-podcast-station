import { readdir, stat, lstat } from 'fs/promises';
import { join } from 'path';
import type { FileInfo } from '../types/index';

const AUDIO_EXTENSIONS = /\.(mp3|m4a)$/i;

/**
 * Recursively scan directory for audio files
 * @param dirPath - Directory path to scan (absolute)
 * @returns Array of file info objects
 */
export async function scanAudioFiles(dirPath: string): Promise<FileInfo[]> {
  const files: FileInfo[] = [];

  async function traverse(currentPath: string): Promise<void> {
    try {
      const entries = await readdir(currentPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = join(currentPath, entry.name);

        if (entry.isDirectory()) {
          // Recursively scan subdirectories
          await traverse(fullPath);
        } else if (entry.isFile()) {
          // Check if file has audio extension
          if (AUDIO_EXTENSIONS.test(entry.name)) {
            try {
              const fileStat = await stat(fullPath);
              const relativePath = fullPath.replace(/^\/data\/?/, '');

              files.push({
                filepath: relativePath,
                mtime: fileStat.mtimeMs,
              });
            } catch (err) {
              console.warn(`Failed to stat file ${fullPath}:`, err);
            }
          }
        }
      }
    } catch (err) {
      console.warn(`Failed to read directory ${currentPath}:`, err);
    }
  }

  await traverse(dirPath);
  return files;
}

/**
 * Check if path is a symbolic link
 * @param filePath - File path to check
 * @returns true if file is a symlink
 */
export async function isSymlink(filePath: string): Promise<boolean> {
  try {
    const fileStat = await lstat(filePath);
    return fileStat.isSymbolicLink();
  } catch {
    return false;
  }
}

/**
 * Get file size in bytes
 * @param filePath - File path
 * @returns File size in bytes
 */
export async function getFileSize(filePath: string): Promise<number> {
  const fileStat = await stat(filePath);
  return fileStat.size;
}

/**
 * Normalize file path (remove leading/trailing slashes)
 * @param filePath - File path to normalize
 * @returns Normalized path
 */
export function normalizePath(filePath: string): string {
  return filePath.replace(/^\/+|\/+$/g, '');
}
