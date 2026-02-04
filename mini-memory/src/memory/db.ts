import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import type { MemoryConfig } from "./config.js";

export type MemoryDb = Database.Database;

export function initDb(config: MemoryConfig): MemoryDb {
  fs.mkdirSync(config.dataDir, { recursive: true });
  const db = new Database(config.dbPath);
  db.pragma("journal_mode = WAL");
  ensureSchema(db);
  return db;
}

function ensureSchema(db: MemoryDb): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS files (
      path TEXT PRIMARY KEY,
      hash TEXT,
      mtime INTEGER,
      size INTEGER
    );

    CREATE TABLE IF NOT EXISTS chunks (
      id TEXT PRIMARY KEY,
      path TEXT,
      start_line INTEGER,
      end_line INTEGER,
      hash TEXT,
      model TEXT,
      text TEXT,
      embedding TEXT,
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS embedding_cache (
      provider TEXT,
      model TEXT,
      provider_key TEXT,
      hash TEXT,
      embedding TEXT,
      dims INTEGER,
      updated_at INTEGER,
      PRIMARY KEY (provider, model, provider_key, hash)
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
      text,
      id UNINDEXED,
      path UNINDEXED,
      start_line UNINDEXED,
      end_line UNINDEXED
    );
  `);
}

export function rebuildFts(db: MemoryDb): void {
  db.exec("DELETE FROM chunks_fts;");
  const rows = db
    .prepare("SELECT id, path, start_line, end_line, text FROM chunks")
    .all() as {
    id: string;
    path: string;
    start_line: number;
    end_line: number;
    text: string;
  }[];
  const insert = db.prepare(
    "INSERT INTO chunks_fts (text, id, path, start_line, end_line) VALUES (?, ?, ?, ?, ?)"
  );
  const insertMany = db.transaction((items: typeof rows) => {
    for (const row of items) {
      insert.run(row.text, row.id, row.path, row.start_line, row.end_line);
    }
  });
  insertMany(rows);
}
