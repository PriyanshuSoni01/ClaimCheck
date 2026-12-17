import { z } from "zod";
import type { RetrievedChunk, SearchOptions } from "./types";

// Validate the payload so a bad point fails loudly here, not later in the UI.
const PayloadSchema = z.object({
  policy_id: z.string(),
  clause_id: z.string(),
  clause_title: z.string(),
  page: z.number(),
  text: z.string(),
});

// Shared by all three modes (moves to lib/retrieval/map.ts in the next step).
export function toChunk(point: { id: string | number; score: number; payload?: unknown }): RetrievedChunk {
  const p = PayloadSchema.parse(point.payload);
  return { id: String(point.id), score: point.score, ...p };
}