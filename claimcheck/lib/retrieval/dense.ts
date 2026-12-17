import { toChunk } from "./map";
import { qdrant, COLLECTION } from "../qdrant";
import { embedQuery } from "../embed"; // must use the QUERY prefix, same model + 768 dims as ingest
import type { RetrievedChunk, SearchOptions } from "./types";



export async function denseSearch(query: string, opts: SearchOptions = {}): Promise<RetrievedChunk[]> {
  const k = opts.k ?? 5;

  const vector = await embedQuery(query);

  // Filter inside the search (uses the policy_id payload index), so we still get k hits from that policy.
  const filter = opts.policyId
    ? { must: [{ key: "policy_id", match: { value: opts.policyId } }] }
    : undefined;

  const res = await qdrant.query(COLLECTION, {
    query: vector,
    using: "dense", // which named vector to search
    filter,
    limit: k,
    with_payload: true,
  });

  return res.points.map(toChunk);
}