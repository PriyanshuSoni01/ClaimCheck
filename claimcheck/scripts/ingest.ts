import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { qdrant, COLLECTION, recreateCollection } from "../lib/qdrant";
import { embedChunks } from "../lib/embed";
import { pointId } from "../lib/ids";
import { embedChunksCached } from "@/lib/embed-cache";

// Same shape parse.ts wrote on Day 3 (the Qdrant payload).
type Chunk = {
  insurer: string; policy_id: string; policy_name: string; doc_type: string;
  section_type: string; clause_id: string; clause_title: string; page: number;
  chunk_index: number; text: string; source_url: string;
};

const CHUNKS_DIR = "data/chunks";
const UPSERT_BATCH = 64; // keeps each HTTP request small

async function loadAllChunks(): Promise<Chunk[]> {
  const files = (await readdir(CHUNKS_DIR)).filter((f) => f.endsWith(".json"));
  const all: Chunk[] = [];
  for (const file of files) {
    const raw = await readFile(path.join(CHUNKS_DIR, file), "utf8");
    all.push(...(JSON.parse(raw) as Chunk[]));
  }
  return all;
}

async function main() {
  const chunks = await loadAllChunks();
  console.log(`Loaded ${chunks.length} chunks`);

  await recreateCollection();
  console.log(`Recreated collection ${COLLECTION}`);

  // Embed everything first: if Gemini fails halfway, we haven't half-filled Qdrant.
  const vectors = await embedChunksCached(chunks);   // was: embedChunks(chunks, …)

  for (let i = 0; i < chunks.length; i += UPSERT_BATCH) {
    const batch = chunks.slice(i, i + UPSERT_BATCH);
    const points = batch.map((chunk, j) => ({
      id: pointId(chunk.policy_id, chunk.clause_id, chunk.chunk_index),
      vector: {
        dense: vectors[i + j],
        // Qdrant builds the sparse BM25 vector from this text on the server.
        bm25: { text: `${chunk.clause_title}\n${chunk.text}`, model: "qdrant/bm25" },
      },
      payload: chunk,
    }));
    await qdrant.upsert(COLLECTION, { wait: true, points });
    console.log(`upserted ${Math.min(i + UPSERT_BATCH, chunks.length)}/${chunks.length}`);
  }

  // The "done when" check from the spec.
  const { count } = await qdrant.count(COLLECTION, { exact: true });
  console.log(`Points in Qdrant: ${count}, chunks on disk: ${chunks.length}`);
  if (count !== chunks.length) {
    console.error("MISMATCH: duplicate point ids? Check clause_id uniqueness.");
    process.exit(1);
  }
  console.log("OK: ingest complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});