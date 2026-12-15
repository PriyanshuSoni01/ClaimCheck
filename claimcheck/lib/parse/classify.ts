import type { Clause } from "./split";

export type SectionType =
  | "definitions" | "coverage" | "exclusions" | "waiting_periods"
  | "sub_limits" | "claims_process" | "other";

export function classifySection(clause: Clause): SectionType {
  const title = clause.clause_title.toLowerCase();
  const id = clause.clause_id;

  // Order matters: the first rule that matches wins.
  if (id.includes("Def") || title.includes("definition")) return "definitions";
  if (id.includes("Excl") || title.includes("exclusion")) return "exclusions";

  // TODO: "waiting period"                            → "waiting_periods"
  const waitingKeywords = ["waiting period"];
  if (waitingKeywords.some((kw) => title.includes(kw))) return "waiting_periods"; 

  // TODO: "sub-limit", "sub limit", "room rent"       → "sub_limits"
  const limitKeywords = ["sub-limit", "sub limit", "room rent"];
  if (limitKeywords.some((kw) => title.includes(kw))) return "sub_limits";
  // TODO: "claim", "cashless", "reimbursement"        → "claims_process"
  const claimsKeywords = ["claim", "cashless", "reimbursement"];
  if (claimsKeywords.some((kw) => title.includes(kw))) return "claims_process";
  // TODO: "cover", "benefit", "expenses", "hospitali" → "coverage"
    const coverageKeywords = ["cover", "benefit", "expenses", "hospitali"];
  if (coverageKeywords.some((kw) => title.includes(kw))) return "coverage";

  return "other";
}