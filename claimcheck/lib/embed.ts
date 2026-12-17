import { embed, embedMany } from "ai";
import { google } from "@ai-sdk/google";

// The ONLY place the embedding model / dimension is chosen. See CLAUDE.md.
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL ?? "gemini-embedding-2";

// Qdrant collection creation (Step 3) needs this to size the vector field.
export const EMBEDDING_DIM = process.env.EMBEDDING_DIM
  ? parseInt(process.env.EMBEDDING_DIM, 10)
  : 768;

const model = google.embedding(EMBEDDING_MODEL);

/**
 * A chunk as it exists in data/chunks/<policy_id>.json (Day 3 output).
 * Only the fields buildDocumentText actually needs — keep this minimal,
 * the real Chunk type lives in lib/parse/.
 */
export interface EmbeddableChunk {
  insurer: string;
  policy_name: string;
  clause_title: string;
  text: string;
}

/**
 * Pure function: builds the "title: ... | text: ..." document string for one chunk.
 * Kept pure (no I/O) so it's trivial to unit test later (lib/embed.test.ts).
 */
export function buildDocumentText(chunk: EmbeddableChunk): string {
  const { insurer, policy_name, clause_title, text } = chunk;
  return `title: ${insurer} ${policy_name} — ${clause_title} | text: ${text}`;
}

/**
 * Builds the "task: search result | query: ..." string for a user query.
 */
function buildQueryText(text: string): string {
  return `task: search result | query: ${text}`;
}

/**
 * Throws if `vector` isn't EMBEDDING_DIM numbers long.
 * Both embedQuery and embedChunks must call this on every vector they return —
 * a silent dimension mismatch would corrupt cosine similarity against Qdrant later.
 */
function assertDimension(vector: number[]): void {
  if (vector.length !== EMBEDDING_DIM) {
    throw new Error(
      `Embedding dimension mismatch: expected ${EMBEDDING_DIM}, got ${vector.length}`,
    );
  }
}

/**
 * Embeds a single user query. Used at chat-time (searchPolicy tool) and in
 * scripts/try-embed.ts.
 */
export async function embedQuery(text: string): Promise<number[]> {
  const result = await embed({
    model,
    value: buildQueryText(text),
    providerOptions: { google: { outputDimensionality: EMBEDDING_DIM } },
  });
  assertDimension(result.embedding);
  return result.embedding;
}

/**
 * Embeds many chunks in batches (free-tier rate limits; ~887 chunks for one policy).
 * Preserves input order in the output array.
 */
// Free tier: 100 embed texts per minute. Stay under it with a fixed pause.
// Free tier: 100 embed texts per minute. Stay under it with a fixed pause.
const FREE_TIER_PER_MINUTE = 90;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Embeds many chunks in sequential, throttled batches (free-tier rate limit).
 * Output order = input order, so vectors[i] belongs to chunks[i].
 */
export async function embedChunks(
  chunks: EmbeddableChunk[],
  { batchSize = 45 } = {},
): Promise<number[][]> {
  const out: number[][] = [];
  const pauseMs = Math.ceil((batchSize / FREE_TIER_PER_MINUTE) * 60_000); // 45 → 30s

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const { embeddings } = await embedMany({
      model,
      values: batch.map(buildDocumentText),
      maxParallelCalls: 1,
      maxRetries: 5,
      providerOptions: { google: { outputDimensionality: EMBEDDING_DIM } },
    });
    embeddings.forEach(assertDimension);
    out.push(...embeddings);
    console.log(`embedded ${out.length}/${chunks.length}`);

    if (i + batchSize < chunks.length) await sleep(pauseMs);
  }
  return out;
}