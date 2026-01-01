# My Podcast Station - AI Agent Instructions

**Language**: Always output answers and comments in Japanese.

## Project Overview

A self-hosted podcast playback web application built with **Nuxt 3 (SSR)**, **TypeScript**, and **Node.js** for personal use, running in **Docker**.

### Key Architecture Decisions

- **Nuxt 3 SSR**: Server-side rendering for optimal performance and SEO
- **Nuxt UI**: Component library with Tailwind CSS for consistent UI
- **Docker**: Containerized Node.js environment with mounted `/data` volume for persistence
- **File-based Storage**: Audio files organized in `/data/yyyy/mm/filename.mp3` with recursive directory traversal
- **Differential Update Cache**: In-memory cache (`/data/metadata_cache.json`) to avoid re-parsing unchanged audio files

## Directory Structure

```
my-podcast-station/
├── server/
│   ├── api/
│   │   └── episodes.get.ts          # Metadata API with differential cache
│   └── routes/
│       └── audio/
│           └── [...path].get.ts      # Range-request compatible audio streaming
├── app/
│   ├── app.vue
│   ├── pages/
│   │   └── index.vue                 # Main player page
│   └── components/
│       ├── EpisodeTable.vue           # Table with search/filter/sort
│       └── AudioPlayer.vue            # Fixed player with metadata
├── nuxt.config.ts
├── package.json
└── docker-compose.yml
```

## Core Patterns & Implementation Details

### 1. Differential Update Cache (`server/api/episodes.get.ts`)

**Purpose**: Avoid expensive metadata parsing on unchanged audio files.

**Flow**:
1. Recursively scan `/data` for `.mp3` and `.m4a` files → collect `filepath` and `mtime`
2. Read `/data/metadata_cache.json` (create empty object if missing)
3. For each file:
   - **New or modified** (missing from cache OR `mtime > cached mtime`): Parse with `music-metadata`, update cache
   - **Unchanged**: Use cached metadata directly
4. Remove cache entries for deleted files
5. Write updated cache to disk if changed
6. Return metadata array to frontend

**Key detail**: Compare file `mtime` against `cache.lastModified` to detect changes efficiently.

### 2. Metadata Extraction (`music-metadata` library)

Map audio ID3 tags to application schema:

```javascript
{
  title: tag.common.title || filename,
  url: Array.isArray(tag.common.comment) ? tag.common.comment[0] : tag.common.comment,
  genre: tag.common.genre?.[0],
  series: tag.common.album,        // Album field = series name
  published_at: tag.common.date || tag.common.year || file.mtime,
  filepath: "2024/01/sample.mp3"   // Relative path from /data
}
```

### 3. Audio Streaming with Range Requests (`server/routes/audio/[...path].get.ts`)

**Critical requirement**: Support HTTP Range requests for browser seek functionality.

```javascript
// Use catch-all route [...path] to handle nested directories
// Example: GET /audio/2024/01/sample.mp3 → stream /data/2024/01/sample.mp3

// Check for Range header (e.g., "bytes=1000-2000")
// Return 206 Partial Content with proper Content-Range header
// Fall back to 200 full stream if no Range header
```

**Libraries**: Use Node.js `fs.createReadStream()` with proper Content-Type and Content-Length headers.

### 4. Frontend Features (Nuxt UI Components)

**EpisodeTable**:
- Use `<UTable>` with `:rows` prop for reactive table
- Implement client-side search on `title` field
- Add `<USelect>` for series filter (unique values from `series` field)
- Add `<USelect>` for genre filter (unique values from `genre` field)
- Implement sort toggle for `published_at` (ascending/descending)

**AudioPlayer**:
- Fixed position at bottom of viewport
- Display current: `title`, `series`, `published_at`
- Show clickable URL button if metadata `url` exists (link to article)
- Auto-play next episode from current filtered/sorted list when current track ends

**State Management**: Use Nuxt `useState()` for:
- `episodes` array (from API)
- `searchQuery`, `selectedSeries`, `selectedGenre`, `sortOrder`
- `currentEpisodeIndex`, `isPlaying`

## Development Workflow

### Local Development

```bash
# Install dependencies
npm install

# Dev server (HMR enabled)
npm run dev

# Build for production
npm run build

# Production preview
npm run preview
```

### Docker Workflow

```bash
# Build image
docker build -t my-podcast-station .

# Run with data volume
docker run -p 3000:3000 -v ./podcast_data:/data my-podcast-station
```

**Key environment**:
- Node.js runtime inside container
- `/data` mount point for audio files and cache file
- Port 3000 exposed for web access

### Testing Metadata Parsing

```bash
# Quick test: Add test MP3 files to ./podcast_data with ID3 tags
# Visit http://localhost:3000
# Check browser Network tab for /api/episodes response
# Verify /data/metadata_cache.json is created and updated
```

## Common Patterns to Follow

1. **Recursive File Discovery**: Use Node.js `fs.readdirSync()` with recursive option or implement recursive helper function with `fs.statSync()` checks

2. **Error Handling**: 
   - Gracefully skip unparseable audio files in metadata API
   - Return fallback metadata (filename as title) if ID3 parsing fails
   - Handle missing `/data` directory gracefully (return empty array)

3. **Cache Persistence**:
   - Always write cache atomically (write to temp file, then rename)
   - Include schema version in cache to detect breaking changes
   - Log cache hits vs. misses for debugging

4. **Type Safety**:
   - Define TypeScript interfaces for `Episode`, `CacheEntry`, `MetadataCache`
   - Export from `types/index.ts` for reuse across server and client

5. **Performance**:
   - Metadata API should cache results in-memory after initial load to avoid re-reading `/data/metadata_cache.json` on every request
   - Use `shallowRef()` for large episode arrays to optimize reactivity

## Security Considerations

**Critical**: Even for personal use, implement these mandatory security controls to prevent file access exploits.

### 1. Path Traversal Prevention (`[...path]` route)

The catch-all audio streaming route is the highest-risk surface. Prevent escaping `/data` directory:

```javascript
// server/routes/audio/[...path].get.ts - REQUIRED CHECKS:

// 1. Resolve to absolute path
const requestedFile = path.resolve('/data', requestPath);

// 2. Verify it's within /data (canonical path comparison)
const dataDir = path.resolve('/data');
if (!requestedFile.startsWith(dataDir + path.sep) && requestedFile !== dataDir) {
  return createError({ statusCode: 403, message: 'Access denied' });
}

// 3. Reject dangerous patterns
const dangerousPatterns = /\.\.\/|\.\.\\|^\/|^[A-Z]:/; // Parent dirs, absolute paths, drive letters
if (dangerousPatterns.test(requestPath)) {
  return createError({ statusCode: 403, message: 'Invalid path' });
}

// 4. Reject symlinks (readlinkSync throws if not symlink, that's okay)
try {
  fs.readlinkSync(requestedFile);
  // If we get here, it's a symlink - reject it
  return createError({ statusCode: 403, message: 'Symlinks not allowed' });
} catch (e) {
  // Expected: file is not a symlink
  if (e.code !== 'EINVAL' && e.code !== 'ENOENT') throw e;
}

// 5. Verify file exists and is regular file (not directory)
const stat = fs.statSync(requestedFile);
if (!stat.isFile()) {
  return createError({ statusCode: 403, message: 'Not a file' });
}
```

**Why this matters**: Paths like `/audio/../../../../etc/passwd` or `/audio/../../../sensitive.mp3` must be blocked.

### 2. Metadata API File Discovery (`server/api/episodes.get.ts`)

Apply same validation when recursively scanning `/data`:

```javascript
// When iterating discovered files:
const absolutePath = path.resolve(discoveredPath);
const dataDir = path.resolve('/data');

// Ensure within bounds
if (!absolutePath.startsWith(dataDir + path.sep)) {
  console.warn(`Skipping out-of-bounds file: ${absolutePath}`);
  continue;
}

// Skip symbolic links
const stat = fs.lstatSync(absolutePath); // Use lstat, not stat
if (stat.isSymbolicLink()) {
  console.warn(`Skipping symlink: ${absolutePath}`);
  continue;
}

// Only process regular files
if (!stat.isFile()) continue;
```

### 3. Cache File Protection

```javascript
// Protect /data/metadata_cache.json from modification:

// 1. Validate cache integrity on read
const cache = JSON.parse(fs.readFileSync('/data/metadata_cache.json'));
if (cache.schemaVersion !== EXPECTED_VERSION) {
  console.warn('Cache schema mismatch - regenerating');
  // Rebuild cache from scratch
}

// 2. Write atomically to prevent corruption
const tempFile = '/data/metadata_cache.tmp';
fs.writeFileSync(tempFile, JSON.stringify(cache), 'utf8');
fs.renameSync(tempFile, '/data/metadata_cache.json');

// 3. Whitelist fields: Only store expected metadata, reject unknown properties
const sanitizedMetadata = {
  title: metadata.title,
  url: metadata.url,
  genre: metadata.genre,
  series: metadata.series,
  published_at: metadata.published_at,
  filepath: metadata.filepath
  // Do NOT store arbitrary properties
};
```

### 4. ID3 Tag Injection Prevention

Sanitize metadata extracted from ID3 tags before storing:

```javascript
// Truncate unexpectedly large values (ID3 parsing edge case)
const MAX_FIELD_LENGTH = 500;
sanitizedMetadata.title = (metadata.title || '').substring(0, MAX_FIELD_LENGTH);
sanitizedMetadata.url = (metadata.url || '').substring(0, MAX_FIELD_LENGTH);
sanitizedMetadata.series = (metadata.series || '').substring(0, MAX_FIELD_LENGTH);

// Validate URL format if present
if (sanitizedMetadata.url && !isValidUrl(sanitizedMetadata.url)) {
  delete sanitizedMetadata.url;
}

function isValidUrl(str) {
  try {
    const url = new URL(str);
    return ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
}
```

### 5. File Type Validation

Only process intended audio formats:

```javascript
const ALLOWED_EXTENSIONS = /\.(mp3|m4a)$/i;
const ALLOWED_MIME_TYPES = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a'];

// Validate at discovery time
if (!ALLOWED_EXTENSIONS.test(filepath)) {
  continue; // Skip non-audio files
}

// Validate MIME type when streaming
const mimeType = getAudioMimeType(filepath);
if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
  return createError({ statusCode: 403, message: 'Invalid file type' });
}
```

## External Dependencies

```json
{
  "dependencies": {
    "nuxt": "^3.x",
    "@nuxt/ui": "^2.x",
    "music-metadata": "^8.x",
    "h3": "^1.x"
  }
}
```

- **music-metadata**: Parses ID3 tags from audio files (handles multiple tag versions)
- **Nuxt UI**: Pre-built components (UTable, UCard, UButton, USelect) with Tailwind styling
- **h3**: HTTP utility functions (already included via Nuxt)

## Key Files to Reference

- **API Implementation**: `server/api/episodes.get.ts` - the heart of cache logic
- **Streaming Route**: `server/routes/audio/[...path].get.ts` - must handle Range requests
- **Main UI**: `app/pages/index.vue` - orchestrates table + player
- **Config**: `nuxt.config.ts` - ensure SSR enabled, modules loaded
- **Docker**: `docker-compose.yml` - defines data volume mount

## Gotchas & Tips

1. **Catch-all Routes**: Nuxt routes `[...path].ts` capture everything after prefix; ensure no conflicting routes
2. **File Path Normalization**: Always use `/` separator in relative paths, even on Windows in Docker
3. **M4A Support**: `music-metadata` supports both MP3 and M4A; scan for both extensions
4. **Cache Schema**: If you add new metadata fields, bump cache version to prevent stale data
5. **No SSR on Client Routes**: Audio playback is client-only; use `<ClientOnly>` wrapper if needed
