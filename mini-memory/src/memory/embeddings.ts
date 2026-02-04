import OpenAI from "openai";
import type { MemoryConfig } from "./config.js";

export type EmbeddingResult = {
  vector: number[];
  model: string;
};

export async function embedTexts(
  config: MemoryConfig,
  texts: string[]
): Promise<EmbeddingResult[]> {
  if (config.embedProvider === "none") {
    return texts.map(() => ({ vector: [], model: "none" }));
  }

  if (!config.openaiApiKey) {
    throw new Error("OPENAI_API_KEY is required for embeddings.");
  }

  const client = new OpenAI({ apiKey: config.openaiApiKey });
  const response = await client.embeddings.create({
    model: config.embedModel,
    input: texts,
  });

  return response.data.map((item) => ({
    vector: item.embedding,
    model: response.model ?? config.embedModel,
  }));
}
