// One shape for every mode, so eval can swap dense/bm25/hybrid freely.
export type RetrievalMode = "dense" | "bm25" | "hybrid";

export interface RetrievedChunk {
  id: string;
  score: number;
  clause_id: string;
  clause_title: string;
  policy_id: string;
  page: number;
  text: string;
  // TODO: add the other payload fields you'll need for citations
  citation?: string;

}

export interface SearchOptions {
  policyId?: string; // optional: "search all policies" is useful for the CLI
  k?: number;        // default 5 (we measure Recall@5 on Day 13)
}