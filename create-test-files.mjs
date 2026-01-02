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

const TOPICS = [
  'Getting Started',
  'Advanced Topics',
  'Q&A Session',
  'Best Practices',
  'Future Trends',
  'Refactoring 101',
  'Testing Basics',
  'CI/CD Pipelines',
  'Observability',
  'Frontend Perf',
  'Accessibility',
  'Security Basics',
  'Threat Modeling',
  'Data Modeling',
  'Query Tuning',
  'Caching 101',
  'API Rate Limits',
  'Edge Computing',
  'AI Trends',
  'Prompt Design',
  'Mobile Perf',
  'Design Systems',
  'Logging Deep Dive',
  'Tracing Basics',
  'Postmortems',
];

const SERIES = [
  'My Podcast Series',
  'Tech Talk Series',
  'Quality Matters',
  'UX Weekly',
  'Backend Bistro',
  'Future Now',
  'Ops Corner',
  'Blue Team Notes',
];
const GENRES = [
  'Tech',
  'Programming',
  'Testing',
  'DevOps',
  'Frontend',
  'Security',
  'Database',
  'AI',
  'Performance',
  'Education',
];
const ARTISTS = ['John Doe', 'Jane Smith'];
const DURATIONS = [60, 70, 75, 85, 90, 95, 100, 105, 110, 115, 120, 130, 140, 150, 160, 170, 180];

const pad = (num, size = 3) => String(num).padStart(size, '0');
const padMonth = num => String(num).padStart(2, '0');

const testFiles = Array.from({ length: 100 }, (_, idx) => {
  const episodeNo = idx + 1;
  const month = (idx % 12) + 1;
  const day = ((idx % 28) + 1).toString().padStart(2, '0');
  const topic = TOPICS[idx % TOPICS.length];
  const series = SERIES[idx % SERIES.length];
  const genre = GENRES[idx % GENRES.length];
  const artist = ARTISTS[idx % ARTISTS.length];
  const duration = DURATIONS[idx % DURATIONS.length];

  return {
    path: `/data/2024/${padMonth(month)}/episode-${pad(episodeNo)}.mp3`,
    metadata: {
      title: `Episode ${pad(episodeNo)}: ${topic}`,
      artist,
      album: series,
      year: '2024',
      genre,
      date: `2024-${padMonth(month)}-${day}`,
      comment: `https://example.com/episode-${pad(episodeNo)}`,
    },
    duration,
  };
});

testFiles.forEach(({ path, metadata, duration }) => {
  createMp3WithId3(path, metadata, duration);
});

console.log('\n✓ All test files created successfully!');
console.log('\nNext steps:');
console.log('1. Start dev server: npm run dev');
console.log('2. In another terminal, test API: curl http://localhost:3000/api/episodes | jq');
