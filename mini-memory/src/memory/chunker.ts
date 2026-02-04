import crypto from "node:crypto";

export type Chunk = {
  id: string;
  text: string;
  startLine: number;
  endLine: number;
  hash: string;
};

type Token = {
  value: string;
  line: number;
};

function hashText(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex");
}

export function chunkMarkdown(
  content: string,
  chunkSize: number,
  overlap: number
): Chunk[] {
  const lines = content.split(/\r?\n/);
  const tokens: Token[] = [];

  lines.forEach((line, idx) => {
    const parts = line.split(/\s+/).filter(Boolean);
    for (const part of parts) {
      tokens.push({ value: part, line: idx + 1 });
    }
    // preserve line breaks as token separators to maintain line ranges
    if (parts.length === 0) {
      tokens.push({ value: "", line: idx + 1 });
    }
  });

  const chunks: Chunk[] = [];
  if (tokens.length === 0) {
    return chunks;
  }

  const step = Math.max(1, chunkSize - overlap);
  for (let start = 0; start < tokens.length; start += step) {
    const end = Math.min(tokens.length, start + chunkSize);
    const slice = tokens.slice(start, end);
    const text = slice.map((t) => t.value).join(" ").trim();
    if (!text) {
      continue;
    }
    const startLine = Math.min(...slice.map((t) => t.line));
    const endLine = Math.max(...slice.map((t) => t.line));
    const hash = hashText(text);
    chunks.push({
      id: hash,
      text,
      startLine,
      endLine,
      hash,
    });
    if (end === tokens.length) {
      break;
    }
  }

  return chunks;
}
