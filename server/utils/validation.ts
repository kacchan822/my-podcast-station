import { resolve } from 'path';
import { lstat } from 'fs/promises';

const DATA_DIR = resolve('/data');
const ALLOWED_EXTENSIONS = /\.(mp3|m4a)$/i;
const ALLOWED_MIME_TYPES = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a'];
const DANGEROUS_PATTERNS = /\.\.\/|\.\.\\|^\/|^[A-Z]:/;
const MAX_PATH_LENGTH = 1000;

/**
 * Validate and sanitize request path to prevent path traversal attacks
 * @param requestPath - Requested path (relative)
 * @returns Validated absolute path or null if invalid
 */
export function validatePathTraversal(requestPath: string): string | null {
  // Check max length
  if (requestPath.length > MAX_PATH_LENGTH) {
    console.warn(`Path exceeds max length: ${requestPath.length}`);
    return null;
  }

  // Reject dangerous patterns
  if (DANGEROUS_PATTERNS.test(requestPath)) {
    console.warn(`Path contains dangerous pattern: ${requestPath}`);
    return null;
  }

  // Resolve to absolute path
  const requestedFile = resolve(DATA_DIR, requestPath);

  // Verify it's within /data (canonical path comparison)
  const canonicalDataDir = resolve(DATA_DIR);
  const isWithinDataDir =
    requestedFile.startsWith(canonicalDataDir + '/') || requestedFile === canonicalDataDir;

  if (!isWithinDataDir) {
    console.warn(`Path escapes /data directory: ${requestedFile}`);
    return null;
  }

  return requestedFile;
}

/**
 * Check if path is a symbolic link
 * @param filePath - File path to check
 * @returns true if file is a symlink
 */
export async function isSymbolicLink(filePath: string): Promise<boolean> {
  try {
    const fileStat = await lstat(filePath);
    return fileStat.isSymbolicLink();
  } catch (error) {
    // If error is ENOENT or EINVAL (not a symlink), return false
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      (error.code === 'ENOENT' || error.code === 'EINVAL')
    ) {
      return false;
    }
    throw error;
  }
}

/**
 * Validate file extension
 * @param filePath - File path
 * @returns true if file has allowed audio extension
 */
export function validateFileExtension(filePath: string): boolean {
  return ALLOWED_EXTENSIONS.test(filePath);
}

/**
 * Validate MIME type
 * @param filePath - File path
 * @returns true if file has allowed MIME type based on extension
 */
export function validateMimeType(filePath: string): boolean {
  const mimeType = getMimeType(filePath);
  return ALLOWED_MIME_TYPES.includes(mimeType);
}

/**
 * Get MIME type from file extension
 * @param filePath - File path
 * @returns MIME type string
 */
export function getMimeType(filePath: string): string {
  if (/\.mp3$/i.test(filePath)) {
    return 'audio/mpeg';
  }
  if (/\.m4a$/i.test(filePath)) {
    return 'audio/mp4';
  }
  return 'application/octet-stream';
}

/**
 * Validate URL format (only http/https allowed)
 * @param urlString - URL to validate
 * @returns true if URL is valid
 */
export function validateUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    return ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
}

/**
 * Sanitize metadata string value
 * @param value - Value to sanitize
 * @param maxLength - Maximum length
 * @returns Sanitized string
 */
export function sanitizeMetadataValue(
  value: string | undefined,
  maxLength: number = 500
): string | undefined {
  if (!value) return undefined;
  return String(value).substring(0, maxLength);
}
