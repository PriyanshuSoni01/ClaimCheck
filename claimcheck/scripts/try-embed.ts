// Scratch check for Day 4 Step 2 — NOT committed (see CLAUDE.md).
// Run: npx tsx --env-file=.env.local scripts/try-embed.ts

import { readFileSync } from "node:fs";
import path from "node:path";
import { embedChunks, embedQuery, EMBEDDING_DIM, type EmbeddableChunk } from "../lib/embed";

type Chunk = EmbeddableChunk & { clause_id: string };

// Plain cosine similarity: dot(a,b) / (|a| * |b|). Values closer to 1 mean
// the two vectors point in a more similar direction in the 768-dim space.
function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function main() {
  const filePath = path.join(__dirname, "..", "data", "chunks", "hdfc-optima-secure.json");
  const allChunks: Chunk[] = JSON.parse(readFileSync(filePath, "utf8"));

  // Mix of noise (definitions, A-Def1..5) and signal (the benefits section,
  // B-1.1..B-2.4, which includes the room-rent clause we're querying for and
  // several neighboring decoys like air ambulance / daily cash).
  const sampleIndices = [
    ...Array.from({ length: 5 }, (_, i) => i), // 0..4: A-intro, A-1.1, A-Def1..3
    ...Array.from({ length: 15 }, (_, i) => 77 + i), // 77..91: B-intro..B-2.4
  ];
  const sample = sampleIndices.map((i) => allChunks[i]);

  // From data/eval/questions.jsonl, q001 (policy_id: hdfc-optima-secure, expected clause B-1.1)
  const query =
    "If I'm hospitalized, does the policy pay for my room rent and nursing charges?";

  console.log(`Embedding ${sample.length} chunks...`);
  const chunkVectors = await embedChunks(sample, { batchSize: 10 });

  console.log("Embedding query...");
  const queryVector = await embedQuery(query);

  console.log(`Vector length: ${queryVector.length} (expect ${EMBEDDING_DIM})`);

  const scored = sample.map((chunk, i) => ({
    score: cosineSimilarity(queryVector, chunkVectors[i]),
    clause_id: chunk.clause_id,
    clause_title: chunk.clause_title,
  }));
  scored.sort((a, b) => b.score - a.score);

  console.log("\nTop 5:");
  for (const r of scored.slice(0, 5)) {
    console.log(`${r.score.toFixed(4)} | ${r.clause_id} | ${r.clause_title}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
