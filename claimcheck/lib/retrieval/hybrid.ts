import { qdrant, COLLECTION } from "../qdrant";
import { embedQuery } from "../embed";
import { toChunk } from "./map";
import type { RetrievedChunk, SearchOptions } from "./types";

export async function hybridSearch(query: string, opts: SearchOptions = {}): Promise<RetrievedChunk[]> {
  const k = opts.k ?? 5;
  const filter = opts.policyId
    ? { must: [{ key: "policy_id", match: { value: opts.policyId } }] }
    : undefined;

  // Each branch fetches more than k so fusion has candidates to re-rank;
  // a clause ranked #8 by dense and #2 by BM25 can still make the final top 5.
  const candidates = k * 4;

  const vector = await embedQuery(query);

  const res = await qdrant.query(COLLECTION, {
    prefetch: [
      { query: vector, using: "dense", filter, limit: candidates },
      { query: { text: query, model: "qdrant/bm25" }, using: "bm25", filter, limit: candidates },
    ],
    query: { fusion: "rrf" }, // fuse by rank inside Qdrant: one round trip, no merging code
    limit: k,
    with_payload: true,
  });

  return res.points.map(toChunk);
}