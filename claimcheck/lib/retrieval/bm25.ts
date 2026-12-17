import { qdrant, COLLECTION } from "../qdrant";
import { toChunk } from "./map";
import type { RetrievedChunk, SearchOptions } from "./types";

export async function bm25Search(query: string, opts: SearchOptions = {}): Promise<RetrievedChunk[]> {
  const k = opts.k ?? 5;
  const filter = opts.policyId
    ? { must: [{ key: "policy_id", match: { value: opts.policyId } }] }
    : undefined;

  const res = await qdrant.query(COLLECTION, {
    // No embedding call: Qdrant tokenises the text with the same BM25 model used at ingest.
    query: { text: query, model: "qdrant/bm25" },
    using: "bm25",
    filter,
    limit: k,
    with_payload: true,
  });

  return res.points.map(toChunk);
}