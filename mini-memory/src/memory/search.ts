import type { MemoryConfig } from "./config.js";
import { initDb } from "./db.js";
import { embedTexts } from "./embeddings.js";

type SearchHit = {
  id: string;
  path: string;
  startLine: number;
  endLine: number;
  text: string;
  vectorScore: number;
  textScore: number;
  score: number;
};

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) {
    return 0;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function searchMemory(config: MemoryConfig, query: string) {
  if (!config.policy.enableSearch) {
    throw new Error("Memory search is disabled by policy.");
  }

  const db = initDb(config);
  const rows = db
    .prepare(
      "SELECT id, path, start_line, end_line, text, embedding FROM chunks"
    )
    .all() as {
    id: string;
    path: string;
    start_line: number;
    end_line: number;
    text: string;
    embedding: string;
  }[];

  const [queryEmbedding] = await embedTexts(config, [query]);
  const queryVector = queryEmbedding?.vector ?? [];

  const vectorScores = new Map<string, number>();
  for (const row of rows) {
    let embedding: number[] = [];
    try {
      embedding = JSON.parse(row.embedding) as number[];
    } catch {
      embedding = [];
    }
    const score = cosineSimilarity(queryVector, embedding);
    vectorScores.set(row.id, score);
  }

  const textQuery = query
    .toLowerCase()
    .replace(/[^a-z0-9\\s]+/g, " ")
    .replace(/\\s+/g, " ")
    .trim();

  const textRows =
    textQuery.length === 0
      ? []
      : (db
          .prepare(
            "SELECT id, path, start_line, end_line, text, bm25(chunks_fts) AS score FROM chunks_fts WHERE chunks_fts MATCH ? LIMIT ?"
          )
          .all(textQuery, config.maxResults * 4) as {
          id: string;
          path: string;
          start_line: number;
          end_line: number;
          text: string;
          score: number;
        }[]);

  const textScores = new Map<string, number>();
  for (const row of textRows) {
    const normalized = 1 / (1 + row.score);
    textScores.set(row.id, normalized);
  }

  const hits: SearchHit[] = rows.map((row) => {
    const vectorScore = vectorScores.get(row.id) ?? 0;
    const textScore = textScores.get(row.id) ?? 0;
    const score =
      config.vectorWeight * vectorScore + config.textWeight * textScore;
    return {
      id: row.id,
      path: row.path,
      startLine: row.start_line,
      endLine: row.end_line,
      text: row.text,
      vectorScore,
      textScore,
      score,
    };
  });

  hits.sort((a, b) => b.score - a.score);
  const results = hits.slice(0, config.maxResults);
  db.close();
  return results;
}
