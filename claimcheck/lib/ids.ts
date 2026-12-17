import { v5 as uuidv5 } from "uuid";

// Fixed namespace for ClaimCheck: any constant UUID works, but it must NEVER change,
// or every id changes and old points become orphans.
const NAMESPACE = "6f1c2b9e-3a4d-5e8f-9b0a-1c2d3e4f5a6b";

export function pointId(policyId: string, clauseId: string, chunkIndex: number): string {
  return uuidv5(`${policyId}:${clauseId}:${chunkIndex}`, NAMESPACE);
}