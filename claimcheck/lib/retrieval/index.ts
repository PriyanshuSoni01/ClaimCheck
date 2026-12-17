import { denseSearch } from "./dense";
import { bm25Search } from "./bm25";
import { hybridSearch } from "./hybrid";
import type { RetrievalMode, RetrievedChunk, SearchOptions } from "./types";

// Same signature for every mode, so callers just pick a name.
type Searcher = (query: string, opts?: SearchOptions) => Promise<RetrievedChunk[]>;

const SEARCHERS: Record<RetrievalMode, Searcher> = {
  dense: denseSearch,
  bm25: bm25Search,
  hybrid: hybridSearch,
};

// Hybrid is the default because that's what the chat will use; eval passes the mode explicitly.
export async function search(query: string, mode: RetrievalMode = "hybrid", opts: SearchOptions = {}) {
  const k = opts.k ?? 5;
  // Ask for extra, because several chunks of one long clause can crowd the top k.
  const raw = await SEARCHERS[mode](query, { ...opts, k: k * 2 });
  const seen = new Set<string>();
  const unique = raw.filter((c) => {
    const key = `${c.policy_id}:${c.clause_id}`;
    if (seen.has(key)) return false; // keep only the best-ranked chunk per clause
    seen.add(key);
    return true;
  });
  return unique.slice(0, k);
}

export type { RetrievalMode, RetrievedChunk, SearchOptions };