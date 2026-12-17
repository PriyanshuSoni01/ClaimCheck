import { readFile } from "node:fs/promises";
import { z } from "zod";

// FIX 1: the schema was empty. z.object({}) strips unknown keys, so every
// question became {} and the loop crashed on q.expected_clause_ids.
const questionSchema = z.object({
  id: z.string(),
  policy_id: z.string(),
  type: z.enum(["lookup", "calc", "waiting", "not_found", "compare"]),
  question: z.string().min(1),
  expected_answer: z.string(),
  expected_clause_ids: z.array(z.string()),
});

type Question = z.infer<typeof questionSchema>;
type PolicyRegistryEntry = { policy_id: string };
type Chunk = { clause_id: string };

async function loadQuestions(path: string): Promise<Question[]> {
  const raw = await readFile(path, "utf8");
  // \r?\n handles Windows line endings too
  const lines = raw.split(/\r?\n/).filter((line) => line.trim().length > 0);

  const questions: Question[] = [];
  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    // FIX 2: JSON.parse is inside the try, so a broken line reports its line number
    try {
      const parsed = JSON.parse(lines[i]);
      questions.push(questionSchema.parse(parsed));
    } catch (err) {
      console.error(`Error parsing line ${lineNumber}:`, err);
      process.exit(1);
    }
  }
  return questions;
}

async function loadPolicyIds(): Promise<Set<string>> {
  const raw = await readFile("data/policies.json", "utf8");
  const parsed: PolicyRegistryEntry[] = JSON.parse(raw);
  return new Set(parsed.map((entry) => entry.policy_id));
}

async function loadClauseIds(policyId: string): Promise<Set<string>> {
  const raw = await readFile(`data/chunks/${policyId}.json`, "utf8");
  const parsed: Chunk[] = JSON.parse(raw);
  return new Set(parsed.map((chunk) => chunk.clause_id));
}

async function main() {
  const questions = await loadQuestions("data/eval/questions.jsonl");
  const policyIds = await loadPolicyIds();
  const problems: string[] = [];

  const seenIds = new Set<string>();
  for (const q of questions) {
    if (seenIds.has(q.id)) problems.push(`Duplicate id found: ${q.id}`);
    seenIds.add(q.id);
  }

  // Cache: read each chunk file once, not once per question
  const clauseIdsByPolicy = new Map<string, Set<string>>();

  for (const q of questions) {
    if (!policyIds.has(q.policy_id)) {
      problems.push(`Question ${q.id}: invalid policy_id ${q.policy_id}`);
      continue; // FIX 3: otherwise we'd try to read a chunk file that doesn't exist and crash
    }

    const clauseIds =
      clauseIdsByPolicy.get(q.policy_id) ?? (await loadClauseIds(q.policy_id));
    clauseIdsByPolicy.set(q.policy_id, clauseIds);

    for (const clauseId of q.expected_clause_ids) {
      if (!clauseIds.has(clauseId)) {
        problems.push(`Question ${q.id}: clause id "${clauseId}" not found in ${q.policy_id}`);
      }
    }

    if (q.type === "not_found" && q.expected_clause_ids.length !== 0) {
      problems.push(`Question ${q.id}: type not_found must have expected_clause_ids []`);
    } else if (q.type !== "not_found" && q.expected_clause_ids.length === 0) {
      problems.push(`Question ${q.id}: type ${q.type} needs at least 1 expected_clause_id`);
    }
  }

  const byType = new Map<string, number>();
  const byPolicy = new Map<string, number>();
  for (const q of questions) {
    byType.set(q.type, (byType.get(q.type) ?? 0) + 1);
    byPolicy.set(q.policy_id, (byPolicy.get(q.policy_id) ?? 0) + 1);
  }

  console.log(`Questions: ${questions.length}`);
  console.log("By type:");
  for (const [type, count] of byType) console.log(`  ${type}: ${count}`);
  console.log("By policy:");
  for (const [policyId, count] of byPolicy) console.log(`  ${policyId}: ${count}`);

  if (problems.length === 0) {
    console.log("OK: no problems found.");
  } else {
    console.log("Problems found:");
    for (const p of problems) console.log(`  - ${p}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});