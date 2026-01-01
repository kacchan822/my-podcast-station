#!/usr/bin/env node

/**
 * Test MP3 file generator with ID3v2 tags
 * Creates minimal valid MP3 files with metadata for testing
 */

import { writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';

/**
 * Create ID3v2.3 tag buffer
 * More compatible format for music-metadata library
 */
function createId3v2Tag(title, artist, album, year, genre, comment, date) {
  const frames = [];

  /**
   * Add text information frame
   * @param {string} frameId - 4-character frame ID
   * @param {string} text - Frame content
   */
  function addTextFrame(frameId, text) {
    if (!text) return;

    const textBuffer = Buffer.from(text, 'utf8');
    const frameSize = 1 + textBuffer.length; // encoding byte + text

    const frame = Buffer.alloc(10 + frameSize);
    frame.write(frameId, 0, 4, 'ascii');
    // Frame size (big-endian, excluding header)
    frame.writeUInt32BE(frameSize, 4);
    // Flags
    frame.writeUInt16BE(0x0000, 8);
    // Text encoding (0x03 = UTF-8)
    frame[10] = 0x03;
    // Text content
    textBuffer.copy(frame, 11);

    frames.push(frame);
  }

  /**
   * Add COMM frame (Comment)
   * Special structure: encoding + language + short description + text
   */
  function addCommentFrame(text) {
    if (!text) return;

    const textBuffer = Buffer.from(text, 'utf8');
    const frameSize = 1 + 3 + 1 + textBuffer.length; // encoding + lang + null + text

    const frame = Buffer.alloc(10 + frameSize);
    frame.write('COMM', 0, 4, 'ascii');
    frame.writeUInt32BE(frameSize, 4);
    frame.writeUInt16BE(0x0000, 8);
    frame[10] = 0x03; // UTF-8 encoding
    frame.write('eng', 11, 3, 'ascii'); // Language
    frame[14] = 0x00; // Empty short description (null-terminated)
    textBuffer.copy(frame, 15);

    frames.push(frame);
  }

  // Add standard text frames
  addTextFrame('TIT2', title); // Title
  addTextFrame('TPE1', artist); // Artist
  addTextFrame('TALB', album); // Album (Series)
  addTextFrame('TYER', year); // Year
  addTextFrame('TCON', genre); // Genre
  addTextFrame('TDRC', date); // Recording date (works with ID3v2.3/2.4)
  addCommentFrame(comment); // Comment (URL)

  // Calculate total tag size
  const framesBuffer = Buffer.concat(frames);
  const totalSize = framesBuffer.length;

  // ID3v2.3 header
  const header = Buffer.alloc(10);
  header.write('ID3', 0, 3, 'ascii');
  header[3] = 0x03; // Major version (ID3v2.3)
  header[4] = 0x00; // Revision
  header[5] = 0x00; // Flags
  // Size as sync-safe integer (7 bits per byte)
  header[6] = (totalSize >> 21) & 0x7f;
  header[7] = (totalSize >> 14) & 0x7f;
  header[8] = (totalSize >> 7) & 0x7f;
  header[9] = totalSize & 0x7f;

  return Buffer.concat([header, framesBuffer]);
}

/**
 * Create MP3 file with ID3v2 tag
 */
function createMp3WithId3(filepath, metadata, durationSeconds = 2) {
  // Create ID3v2.3 tag
  const id3Buffer = createId3v2Tag(
    metadata.title,
    metadata.artist,
    metadata.album,
    metadata.year,
    metadata.genre,
    metadata.comment,
    metadata.date
  );

  // Create valid MP3 frames (MPEG-1 Layer III, 44.1kHz, 128kbps)
  // Each frame is 417 bytes for 128kbps @ 44.1kHz
  const frameSize = 417;
  const frameCount = Math.ceil((durationSeconds * 44100) / 1152);
  const mp3Buffer = Buffer.alloc(frameSize * frameCount);

  for (let i = 0; i < frameCount; i++) {
    const frameOffset = i * frameSize;

    // MP3 Frame Header (4 bytes)
    // Sync word (11 bits): 0xFFE
    mp3Buffer[frameOffset] = 0xff;
    // Version: MPEG-1 (11), Layer: III (01), No CRC (1)
    // 0xFB = 11111011
    mp3Buffer[frameOffset + 1] = 0xfb;
    // Bitrate: 128kbps (1001), Sample rate: 44.1kHz (00), No padding (0), Private (0)
    // 0x90 = 10010000
    mp3Buffer[frameOffset + 2] = 0x90;
    // Channel: Stereo (00), Mode ext (00), Copyright (0), Original (0), Emphasis (00)
    // 0x00
    mp3Buffer[frameOffset + 3] = 0x00;

    // Side info (32 bytes for MPEG-1 stereo)
    for (let j = 4; j < 36; j++) {
      mp3Buffer[frameOffset + j] = 0x00;
    }

    // Main data (silence - all zeros)
    for (let j = 36; j < frameSize; j++) {
      mp3Buffer[frameOffset + j] = 0x00;
    }
  }

  // Combine and write
  const fullBuffer = Buffer.concat([id3Buffer, mp3Buffer]);
  mkdirSync(dirname(filepath), { recursive: true });
  writeFileSync(filepath, fullBuffer);
  console.log(`✓ ${filepath} (${fullBuffer.length} bytes) - ${metadata.title}`);
}

// Test data
console.log('Creating test MP3 files with ID3 tags...\n');

const testFiles = [
  {
    path: '/data/2024/01/episode-001.mp3',
    metadata: {
      title: 'Episode 001: Getting Started',
      artist: 'John Doe',
      album: 'My Podcast Series',
      year: '2024',
      genre: 'Tech',
      date: '2024-01-15',
      comment: 'https://example.com/episode-001',
    },
    duration: 3,
  },
  {
    path: '/data/2024/01/episode-002.mp3',
    metadata: {
      title: 'Episode 002: Advanced Topics',
      artist: 'John Doe',
      album: 'My Podcast Series',
      year: '2024',
      genre: 'Tech',
      date: '2024-01-22',
      comment: 'https://example.com/episode-002',
    },
    duration: 4,
  },
  {
    path: '/data/2024/01/episode-003.mp3',
    metadata: {
      title: 'Episode 003: Q&A Session',
      artist: 'Jane Smith',
      album: 'My Podcast Series',
      year: '2024',
      genre: 'Education',
      date: '2024-01-29',
      comment: 'https://example.com/episode-003',
    },
    duration: 2,
  },
  {
    path: '/data/2024/02/episode-004.mp3',
    metadata: {
      title: 'Episode 004: Best Practices',
      artist: 'Jane Smith',
      album: 'Tech Talk Series',
      year: '2024',
      genre: 'Programming',
      date: '2024-02-05',
      comment: 'https://example.com/episode-004',
    },
    duration: 3,
  },
  {
    path: '/data/2024/02/episode-005.mp3',
    metadata: {
      title: 'Episode 005: Future Trends',
      artist: 'John Doe',
      album: 'Tech Talk Series',
      year: '2024',
      genre: 'Tech',
      date: '2024-02-12',
      comment: 'https://example.com/episode-005',
    },
    duration: 2,
  },
];

testFiles.forEach(({ path, metadata, duration }) => {
  createMp3WithId3(path, metadata, duration);
});

console.log('\n✓ All test files created successfully!');
console.log('\nNext steps:');
console.log('1. Start dev server: npm run dev');
console.log('2. In another terminal, test API: curl http://localhost:3000/api/episodes | jq');
