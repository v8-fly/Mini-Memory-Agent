# Mini Memory

Local-first agentic memory with hybrid retrieval, incremental indexing, and a polished web UI.

## Quick Start

1. Install dependencies

```bash
npm install
```

2. Set your OpenAI key

```bash
export OPENAI_API_KEY="your-key"
```

3. Build and run

```bash
npm run build
npm run serve
```

4. Open the UI

Visit `http://localhost:3000`.

## CLI

```bash
npm run build
node dist/index.js index
node dist/index.js search "how did we handle auth last time?"
```

## Config (Env)

- `MEMORY_DB_PATH`
- `MEMORY_DATA_DIR`
- `MEMORY_EXTRA_PATHS`
- `MEMORY_CHUNK_SIZE`
- `MEMORY_CHUNK_OVERLAP`
- `MEMORY_VECTOR_WEIGHT`
- `MEMORY_TEXT_WEIGHT`
- `MEMORY_EMBED_PROVIDER`
- `MEMORY_EMBED_MODEL`
- `MEMORY_MAX_RESULTS`
- `MEMORY_ENABLE_INDEX`
- `MEMORY_ENABLE_SEARCH`
- `MEMORY_AUTO_INDEX_ON_START`
- `MEMORY_AUTO_INDEX_INTERVAL_MS`
