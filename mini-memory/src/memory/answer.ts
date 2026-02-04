import OpenAI from "openai";
import type { MemoryConfig } from "./config.js";

type SourceChunk = {
  path: string;
  startLine: number;
  endLine: number;
  text: string;
};

function formatSources(chunks: SourceChunk[]): string {
  return chunks
    .map((chunk, idx) => {
      const header = `Source ${idx + 1}: ${chunk.path}:${chunk.startLine}-${chunk.endLine}`;
      return `${header}\n${chunk.text}`;
    })
    .join("\n\n");
}

export async function synthesizeAnswer(
  config: MemoryConfig,
  query: string,
  chunks: SourceChunk[]
): Promise<string> {
  if (!config.answer.enable) {
    return "";
  }

  if (!config.openaiApiKey) {
    throw new Error("OPENAI_API_KEY is required for answer synthesis.");
  }

  if (chunks.length === 0) {
    return "I could not find any relevant memory for that question.";
  }

  const client = new OpenAI({ apiKey: config.openaiApiKey });
  const sources = formatSources(chunks);

  const response = await client.chat.completions.create({
    model: config.answer.model,
    temperature: 0.2,
    max_tokens: config.answer.maxTokens,
    messages: [
      {
        role: "system",
        content:
          "You answer questions using ONLY the provided sources. Be concise and factual. If the answer is not in the sources, say you do not know. Cite sources inline using the format [Source N].",
      },
      {
        role: "user",
        content: `Question: ${query}\n\nSources:\n${sources}`,
      },
    ],
  });

  const message = response.choices[0]?.message?.content?.trim();
  return message || "I could not produce an answer.";
}
