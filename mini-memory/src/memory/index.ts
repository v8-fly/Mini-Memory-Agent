import fs from "node:fs/promises";
import crypto from "node:crypto";
import path from "node:path";
import type { MemoryConfig } from "./config.js";
import { discoverMemoryFiles } from "./discovery.js";
import { chunkMarkdown } from "./chunker.js";
import { embedTexts } from "./embeddings.js";
import { initDb, rebuildFts } from "./db.js";
import type { MemoryDb } from "./db.js";

function hashText(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex");
}

async function getFileMeta(filePath: string) {
  const stat = await fs.stat(filePath);
  const content = await fs.readFile(filePath, "utf-8");
  return {
    content,
    mtime: Math.floor(stat.mtimeMs),
    size: stat.size,
    hash: hashText(content),
  };
}

function getCachedEmbedding(
  db: MemoryDb,
  provider: string,
  model: string,
  hash: string
): number[] | null {
  const row = db
    .prepare(
      "SELECT embedding FROM embedding_cache WHERE provider = ? AND model = ? AND hash = ?"
    )
    .get(provider, model, hash) as { embedding?: string } | undefined;
  if (!row?.embedding) {
    return null;
  }
  try {
    return JSON.parse(row.embedding) as number[];
  } catch {
    return null;
  }
}

function insertEmbeddingCache(
  db: MemoryDb,
  provider: string,
  model: string,
  hash: string,
  embedding: number[]
) {
  const now = Date.now();
  db.prepare(
    `INSERT OR REPLACE INTO embedding_cache
    (provider, model, provider_key, hash, embedding, dims, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(provider, model, provider, hash, JSON.stringify(embedding), embedding.length, now);
}

export async function indexMemory(config: MemoryConfig) {
  if (!config.policy.enableIndex) {
    throw new Error("Memory indexing is disabled by policy.");
  }

  const db = initDb(config);
  const files = await discoverMemoryFiles(config.memoryPaths, config.extraPaths);
  const fileRows = db.prepare("SELECT path, hash FROM files").all() as {
    path: string;
    hash: string;
  }[];
  const fileHashMap = new Map(fileRows.map((r) => [r.path, r.hash]));

  const deleteChunks = db.prepare("DELETE FROM chunks WHERE path = ?");
  const upsertFile = db.prepare(
    "INSERT OR REPLACE INTO files (path, hash, mtime, size) VALUES (?, ?, ?, ?)"
  );
  const insertChunk = db.prepare(
    `INSERT OR REPLACE INTO chunks
    (id, path, start_line, end_line, hash, model, text, embedding, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const filePath of files) {
    const absolutePath = path.resolve(filePath);
    const meta = await getFileMeta(absolutePath);
    const prevHash = fileHashMap.get(absolutePath);
    if (prevHash && prevHash === meta.hash) {
      continue;
    }

    deleteChunks.run(absolutePath);
    const chunks = chunkMarkdown(meta.content, config.chunkSize, config.chunkOverlap);
    const provider = config.embedProvider;

    const embeddings: number[][] = [];
    const toEmbed: { index: number; text: string }[] = [];

    chunks.forEach((chunk, idx) => {
      const cached = getCachedEmbedding(db, provider, config.embedModel, chunk.hash);
      if (cached) {
        embeddings[idx] = cached;
      } else {
        toEmbed.push({ index: idx, text: chunk.text });
      }
    });

    if (toEmbed.length > 0) {
      const embedded = await embedTexts(
        config,
        toEmbed.map((t) => t.text)
      );
      embedded.forEach((result, i) => {
        const idx = toEmbed[i].index;
        embeddings[idx] = result.vector;
        insertEmbeddingCache(db, provider, result.model, chunks[idx].hash, result.vector);
      });
    }

    const now = Date.now();
    const tx = db.transaction(() => {
      upsertFile.run(absolutePath, meta.hash, meta.mtime, meta.size);
      chunks.forEach((chunk, i) => {
        insertChunk.run(
          chunk.id,
          absolutePath,
          chunk.startLine,
          chunk.endLine,
          chunk.hash,
          config.embedModel,
          chunk.text,
          JSON.stringify(embeddings[i] ?? []),
          now
        );
      });
    });

    tx();
  }

  rebuildFts(db);
  db.close();
}
