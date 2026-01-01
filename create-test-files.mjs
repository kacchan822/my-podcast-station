#!/usr/bin/env node

/**
 * Test MP3 file generator with ID3v2 tags
 * Creates minimal valid MP3 files with metadata for testing
 */

import { writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';

/**
 * Create ID3v2.4 tag buffer
 * Simplified format for testing
 */
function createId3v2Tag(title, artist, album, date, comment) {
  // ID3v2.4 header: "ID3" + version + flags + size
  const header = Buffer.alloc(10);
  header.write('ID3', 0, 'ascii');
  header[3] = 0x04; // Major version
  header[4] = 0x00; // Revision
  header[5] = 0x00; // Flags

  // Simplified tag size (max 256 bytes total for testing)
  const tagSize = 200;
  header[6] = 0x00;
  header[7] = 0x00;
  header[8] = 0x01;
  header[9] = 0x40; // Sync-safe size encoding

  // Create frames
  const frames = Buffer.alloc(tagSize);
  let frameOffset = 0;

  // Helper: Create text frame
  function addTextFrame(frameId, text) {
    if (frameOffset + 10 + text.length > tagSize) return;
    frames.write(frameId, frameOffset, 'ascii');
    frameOffset += 4;
    const frameSize = text.length + 2; // encoding + text
    frames[frameOffset++] = 0x00;
    frames[frameOffset++] = 0x00;
    frames[frameOffset++] = frameSize;
    frames[frameOffset++] = 0x00; // flags
    frames[frameOffset++] = 0x00; // encoding (ISO-8859-1)
    frames.write(text, frameOffset, 'ascii');
    frameOffset += text.length;
  }

  // Add frames
  if (title) addTextFrame('TIT2', title);
  if (artist) addTextFrame('TPE1', artist);
  if (album) addTextFrame('TALB', album);
  if (date) addTextFrame('TDRC', date);
  if (comment) addTextFrame('COMM', comment);

  return Buffer.concat([header, frames]);
}

/**
 * Create MP3 file with ID3v2 tag
 */
function createMp3WithId3(filepath, metadata, durationSeconds = 2) {
  // Create ID3v2 tag
  const id3Buffer = createId3v2Tag(
    metadata.title,
    metadata.artist,
    metadata.album,
    metadata.date,
    metadata.comment
  );

  // Create MP3 frames
  const frameSize = 420;
  const frameCount = Math.ceil((durationSeconds * 44100) / 1152);
  const mp3Buffer = Buffer.alloc(frameSize * frameCount);

  for (let i = 0; i < frameCount; i++) {
    const frameOffset = i * frameSize;
    mp3Buffer[frameOffset] = 0xff;
    mp3Buffer[frameOffset + 1] = 0xfa;
    mp3Buffer[frameOffset + 2] = 0x10;
    mp3Buffer[frameOffset + 3] = 0x00;
    for (let j = 4; j < frameSize; j++) {
      mp3Buffer[frameOffset + j] = Math.floor(Math.random() * 256);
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
      date: '2024-01-22',
      comment: 'https://example.com/episode-002',
    },
    duration: 4,
  },
  {
    path: '/data/2024/01/episode-003.mp3',
    metadata: {
      title: 'Episode 003: Q&A Session',
      artist: 'John Doe',
      album: 'My Podcast Series',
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
      date: '2024-02-05',
      comment: 'https://example.com/episode-004',
    },
    duration: 3,
  },
  {
    path: '/data/2024/02/episode-005.mp3',
    metadata: {
      title: 'Episode 005: Future Trends',
      artist: 'Jane Smith',
      album: 'Tech Talk Series',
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
