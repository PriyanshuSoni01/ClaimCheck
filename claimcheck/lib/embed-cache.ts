import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { buildDocumentText, embedChunks, EMBEDDING_DIM, type EmbeddableChunk } from "./embed";

const CACHE_PATH = "data/embeddings/cache.json";
// Model + dim are part of the key: switching models can never reuse stale vectors.
const MODEL_TAG = `${process.env.EMBEDDING_MODEL ?? "gemini-embedding-2"}:${EMBEDDING_DIM}`;

const keyFor = (text: string) =>
  createHash("sha256").update(`${MODEL_TAG}\n${text}`).digest("hex");

async function loadCache(): Promise<Record<string, number[]>> {
  try {
    return JSON.parse(await readFile(CACHE_PATH, "utf8"));
  } catch {
    return {}; // first run: no cache file yet
  }
}

export async function embedChunksCached(chunks: EmbeddableChunk[]): Promise<number[][]> {
  const cache = await loadCache();
  const keys = chunks.map((c) => keyFor(buildDocumentText(c)));
  const missing = chunks.filter((_, i) => !cache[keys[i]]);
  console.log(`cache: ${chunks.length - missing.length} hit, ${missing.length} to embed`);

  await mkdir("data/embeddings", { recursive: true });
  const BATCH = 45;
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    const vectors = await embedChunks(batch, { batchSize: BATCH });
    batch.forEach((c, j) => (cache[keyFor(buildDocumentText(c))] = vectors[j]));
    await writeFile(CACHE_PATH, JSON.stringify(cache)); // save after EVERY batch
  }
  return keys.map((k) => cache[k]);
}