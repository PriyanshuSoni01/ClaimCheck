import { QdrantClient } from "@qdrant/js-client-rest";
import { EMBEDDING_DIM } from "./embed";

// One name for the whole app; env lets prod/test use a different collection.
export const COLLECTION = process.env.QDRANT_COLLECTION ?? "claimcheck_clauses";

// Only send an API key if one is set: local Docker has none, Qdrant Cloud needs one.
const apiKey = process.env.QDRANT_API_KEY;
export const qdrant = new QdrantClient({
  url: process.env.QDRANT_URL ?? "http://localhost:6333",
  ...(apiKey ? { apiKey } : {}),
});

// Fields we filter on before scoring (e.g. "only HDFC Optima Secure").
const PAYLOAD_INDEXES = ["policy_id", "insurer", "section_type"] as const;

// Delete + create, so `npm run ingest` always rebuilds from data/ (idempotent).
export async function recreateCollection(): Promise<void> {
  const { exists } = await qdrant.collectionExists(COLLECTION);
  if (exists) {
    await qdrant.deleteCollection(COLLECTION);
  }

  await qdrant.createCollection(COLLECTION, {
    // Named dense vector: meaning, from Gemini. Size must match the embedding model.
    vectors: {
      dense: { size: EMBEDDING_DIM, distance: "Cosine" },
    },
    // Named sparse vector: exact words. IDF makes rare words count more.
    sparse_vectors: {
      bm25: { modifier: "idf" },
    },
  });

  for (const field of PAYLOAD_INDEXES) {
    await qdrant.createPayloadIndex(COLLECTION, {
      field_name: field,
      field_schema: "keyword",
      wait: true,
    });
  }
}
