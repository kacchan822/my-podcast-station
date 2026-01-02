import { stat } from 'fs/promises';
import { createReadStream } from 'fs';
import { randomUUID } from 'crypto';
import { isError } from 'h3';

import {
  validatePathTraversal,
  isSymbolicLink,
  validateFileExtension,
  getMimeType,
} from '~/server/utils/validation';

interface RangeRequest {
  start: number;
  end: number;
}

/**
 * Parse Range header
 * @param rangeHeader - Range header value (e.g., "bytes=0-1023")
 * @param fileSize - Total file size
 * @returns Parsed range or null if invalid
 */
function parseRangeHeader(rangeHeader: string, fileSize: number): RangeRequest | null {
  const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
  if (!match) return null;

  const start = parseInt(match[1], 10);
  const end = match[2] !== '' ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;

  // Validate range
  if (start > end || start >= fileSize) {
    return null;
  }

  return { start, end };
}

export default defineEventHandler(async event => {
  const requestId = randomUUID();

  try {
    // Get path from event context (catch-all route returns full matched path)
    const path = event.context.params?.path || '';

    if (!path) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Bad Request',
        message: 'Path is required',
        data: { code: 'AUDIO_PATH_REQUIRED', requestId },
      });
    }

    console.info('[audio][request]', {
      id: requestId,
      url: event.node.req.url,
      method: event.node.req.method,
      path,
    });

    // Validate path (prevent traversal attacks)
    const validatedPath = validatePathTraversal(path);
    if (!validatedPath) {
      console.warn('[audio][security]', {
        id: requestId,
        reason: 'path_validation_failed',
        path,
      });
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden',
        message: 'Access denied',
        data: { code: 'AUDIO_PATH_FORBIDDEN', requestId },
      });
    }

    // Check if file is a symbolic link
    if (await isSymbolicLink(validatedPath)) {
      console.warn('[audio][security]', {
        id: requestId,
        reason: 'symlink',
        path: validatedPath,
      });
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden',
        message: 'Symlinks are not allowed',
        data: { code: 'AUDIO_SYMLINK_FORBIDDEN', requestId },
      });
    }

    // Validate file extension
    if (!validateFileExtension(validatedPath)) {
      console.warn('[audio][security]', {
        id: requestId,
        reason: 'invalid_extension',
        path: validatedPath,
      });
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden',
        message: 'Invalid file type',
        data: { code: 'AUDIO_INVALID_EXTENSION', requestId },
      });
    }

    // Check if file exists and is regular file
    const fileStat = await stat(validatedPath);
    if (!fileStat.isFile()) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden',
        message: 'Not a file',
        data: { code: 'AUDIO_NOT_A_FILE', requestId },
      });
    }

    const fileSize = fileStat.size;
    const mimeType = getMimeType(validatedPath);

    // Set response headers
    event.node.res.setHeader('Accept-Ranges', 'bytes');
    event.node.res.setHeader('Content-Type', mimeType);

    // Check for Range header
    const rangeHeader = event.node.req.headers.range;
    if (rangeHeader && typeof rangeHeader === 'string') {
      const range = parseRangeHeader(rangeHeader, fileSize);

      if (range) {
        const { start, end } = range;
        const contentLength = end - start + 1;

        console.info('[audio][range]', {
          id: requestId,
          path: validatedPath,
          start,
          end,
          size: fileSize,
        });

        // Send 206 Partial Content
        event.node.res.statusCode = 206;
        event.node.res.setHeader('Content-Length', contentLength);
        event.node.res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);

        // Create read stream for the range
        const stream = createReadStream(validatedPath, { start, end });
        return new Promise((resolve, reject) => {
          stream.on('error', reject);
          stream.pipe(event.node.res);
          stream.on('end', resolve);
        });
      }
    }

    // Send full file (200 OK)
    event.node.res.statusCode = 200;
    event.node.res.setHeader('Content-Length', fileSize);

    const stream = createReadStream(validatedPath);
    return new Promise((resolve, reject) => {
      stream.on('error', reject);
      stream.pipe(event.node.res);
      stream.on('end', resolve);
    });
  } catch (error) {
    console.error('[audio][error]', { id: requestId, error });
    throw isError(error)
      ? error
      : createError({
          statusCode: 500,
          statusMessage: 'Internal Server Error',
          message: '音声ストリーミングに失敗しました。',
          data: { code: 'AUDIO_STREAM_ERROR', requestId },
        });
  }
});
