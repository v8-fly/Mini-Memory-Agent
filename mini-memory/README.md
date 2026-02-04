# Mini Memory

Mini Memory is a local-first, agentic memory system with persistent storage, hybrid retrieval (vector + keyword), and incremental indexing. It ships with a polished web UI and a CLI so you can index notes and search them quickly.

## Why It Exists

- Keep durable memory that survives restarts.
- Search your own notes with a hybrid retrieval approach.
- Stay local-first: SQLite + files on disk.
- Swap the memory backend later without rewriting the app.

## Features

- Hybrid retrieval: vector similarity + FTS5 keyword search.
- Incremental indexing based on file hashes.
- OpenAI embeddings with a pluggable provider interface.
- Memory capture UI: add new memories and auto-index them.
- CLI + HTTP server.
- Policy gating to enable/disable indexing or search.

## Project Layout

```
mini-memory/
  package.json
  tsconfig.json
  src/
    index.ts
    memory/
      config.ts
      discovery.ts
      chunker.ts
      embeddings.ts
      db.ts
      index.ts
      search.ts
      server.ts
    web/
      index.html
      styles.css
      app.js
  memory.md
  memory/
    project-notes.md
  sessions/
    session-001.jsonl
```

## Quick Start

1. Install dependencies

```bash
npm install
```

2. Create a `.env`

```bash
OPENAI_API_KEY=your-key-here
```

3. Build and run the UI server

```bash
npm run build
npm run serve
```

4. Open the UI

Visit `http://localhost:3000`.

## How It Works

### Ingestion

1. Discover memory sources:
   - `memory.md`, `MEMORY.md`
   - All `.md` files under `memory/`
   - Optional `MEMORY_EXTRA_PATHS`
2. Read file content.
3. Chunk into overlapping segments.
4. Embed each chunk.
5. Store file metadata + chunks + embeddings in SQLite.
6. Skip unchanged files on re-index using a file hash.

### Retrieval

1. Embed the query.
2. Vector search (cosine similarity in JS).
3. Keyword search (SQLite FTS5 + BM25).
4. Hybrid merge (default weights 0.7 / 0.3).
5. Return top results with path and line ranges.

## Web UI

The UI provides:

- Index button
- Search input + results
- Add Memory form (writes a new file into `memory/` and indexes automatically)
- Answer panel (LLM-synthesized answer with citations)

## CLI Usage

Index memory:

```bash
node dist/index.js index
```

Search memory:

```bash
node dist/index.js search "how did we handle auth last time?"
```

Start server:

```bash
node dist/index.js serve
```

## Configuration

All configuration is via environment variables. Defaults are sensible for local usage.

- `OPENAI_API_KEY`
- `MEMORY_DB_PATH` (default: `.memory/memory.sqlite`)
- `MEMORY_DATA_DIR` (default: `.memory/`)
- `MEMORY_EXTRA_PATHS` (comma-separated paths)
- `MEMORY_CHUNK_SIZE` (default: 400)
- `MEMORY_CHUNK_OVERLAP` (default: 80)
- `MEMORY_VECTOR_WEIGHT` (default: 0.7)
- `MEMORY_TEXT_WEIGHT` (default: 0.3)
- `MEMORY_EMBED_PROVIDER` (`openai` or `none`)
- `MEMORY_EMBED_MODEL` (default: `text-embedding-3-small`)
- `MEMORY_MAX_RESULTS` (default: 8)
- `MEMORY_ENABLE_INDEX` (default: true)
- `MEMORY_ENABLE_SEARCH` (default: true)
- `MEMORY_AUTO_INDEX_ON_START` (default: true)
- `MEMORY_AUTO_INDEX_INTERVAL_MS` (default: 0)
- `MEMORY_ENABLE_ANSWER` (default: true)
- `MEMORY_ANSWER_MODEL` (default: `gpt-4o-mini`)
- `MEMORY_ANSWER_MAX_TOKENS` (default: 300)

## Policy Gating

Use policy flags to disable memory tools safely:

- `MEMORY_ENABLE_INDEX=false` disables indexing.
- `MEMORY_ENABLE_SEARCH=false` disables searching.

## How Memory Files Are Stored

- `memory.md` and `memory/` are the default sources.
- The UI “Add Memory” form stores new entries in `memory/YYYY-MM-DD-<slug>-<rand>.md`.
- Each new entry is indexed automatically if enabled.

## Troubleshooting

### “Search failed: Not found”

The server previously returned a generic error. If you see it now:

1. Ensure `OPENAI_API_KEY` is loaded.
2. Run `node dist/index.js index` at least once.
3. Restart the server after setting env vars.

### “OPENAI_API_KEY is required for embeddings.”

Set your key in `.env` or export it before running:

```bash
export OPENAI_API_KEY="your-key"
```

### Results seem stale

If you edit a memory file, re-index or use auto-index:

```bash
node dist/index.js index
```

## Development Notes

- This is designed for a single-user local setup.
- Embeddings are stored as JSON in SQLite for simplicity.
- FTS5 provides keyword search; vector search uses cosine similarity in JS.

## Next Ideas

- Add file watching for auto-index on change.
- Add tagging and metadata filters.
- Add a memory status dashboard (counts, last index time).
- Optional re-ranker for higher quality results.

## License

MIT (or choose your own)
