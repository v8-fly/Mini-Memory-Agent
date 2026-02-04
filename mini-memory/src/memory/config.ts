import path from "node:path";

export type EmbedProvider = "openai" | "none";

export type MemoryConfig = {
  rootDir: string;
  dataDir: string;
  dbPath: string;
  memoryPaths: string[];
  extraPaths: string[];
  chunkSize: number;
  chunkOverlap: number;
  vectorWeight: number;
  textWeight: number;
  embedProvider: EmbedProvider;
  embedModel: string;
  openaiApiKey?: string;
  maxResults: number;
  autoIndexOnStart: boolean;
  autoIndexIntervalMs: number;
  answer: {
    enable: boolean;
    model: string;
    maxTokens: number;
  };
  policy: {
    enableIndex: boolean;
    enableSearch: boolean;
  };
};

export function getConfig(rootDir: string = process.cwd()): MemoryConfig {
  const dataDir = process.env.MEMORY_DATA_DIR
    ? path.resolve(rootDir, process.env.MEMORY_DATA_DIR)
    : path.join(rootDir, ".memory");

  const dbPath = process.env.MEMORY_DB_PATH
    ? path.resolve(rootDir, process.env.MEMORY_DB_PATH)
    : path.join(dataDir, "memory.sqlite");

  const memoryPaths = [
    path.join(rootDir, "memory.md"),
    path.join(rootDir, "MEMORY.md"),
    path.join(rootDir, "memory"),
  ];

  return {
    rootDir,
    dataDir,
    dbPath,
    memoryPaths,
    extraPaths: process.env.MEMORY_EXTRA_PATHS
      ? process.env.MEMORY_EXTRA_PATHS.split(",").map((p) => path.resolve(rootDir, p.trim()))
      : [],
    chunkSize: Number(process.env.MEMORY_CHUNK_SIZE ?? 400),
    chunkOverlap: Number(process.env.MEMORY_CHUNK_OVERLAP ?? 80),
    vectorWeight: Number(process.env.MEMORY_VECTOR_WEIGHT ?? 0.7),
    textWeight: Number(process.env.MEMORY_TEXT_WEIGHT ?? 0.3),
    embedProvider: (process.env.MEMORY_EMBED_PROVIDER as EmbedProvider) ?? "openai",
    embedModel: process.env.MEMORY_EMBED_MODEL ?? "text-embedding-3-small",
    openaiApiKey: process.env.OPENAI_API_KEY,
    maxResults: Number(process.env.MEMORY_MAX_RESULTS ?? 8),
    autoIndexOnStart: (process.env.MEMORY_AUTO_INDEX_ON_START ?? "true") === "true",
    autoIndexIntervalMs: Number(process.env.MEMORY_AUTO_INDEX_INTERVAL_MS ?? 0),
    answer: {
      enable: (process.env.MEMORY_ENABLE_ANSWER ?? "true") === "true",
      model: process.env.MEMORY_ANSWER_MODEL ?? "gpt-4o-mini",
      maxTokens: Number(process.env.MEMORY_ANSWER_MAX_TOKENS ?? 300),
    },
    policy: {
      enableIndex: (process.env.MEMORY_ENABLE_INDEX ?? "true") === "true",
      enableSearch: (process.env.MEMORY_ENABLE_SEARCH ?? "true") === "true",
    },
  };
}
