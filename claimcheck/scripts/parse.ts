import { mkdir, readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import { extractPages } from "../lib/parse/pages";
import { cleanPages } from "../lib/parse/clean";
import { splitIntoClauses } from "../lib/parse/split";
import { splitLongClause } from "../lib/parse/size";
import { classifySection } from "../lib/parse/classify";

// Validates data/policies.json so a typo fails loudly here, not silently later.
const policyFileSchema = z.object({
  doc_type: z.enum(["wording", "cis"]),
  path: z.string(),
  source_url: z.url(),
});

const policySchema = z.object({
  policy_id: z.string(),
  insurer: z.string(),
  policy_name: z.string(),
  uin: z.string().optional(),
  files: z.array(policyFileSchema),
});

const policiesSchema = z.array(policySchema);

async function main() {
  const registry = policiesSchema.parse(
    JSON.parse(await readFile("data/policies.json", "utf8"))
  );
  await mkdir("data/chunks", { recursive: true });

  for (const policy of registry) {
    const policyChunks = [];

    for (const file of policy.files) {
      const pages = cleanPages(await extractPages(file.path));
      const clauses = splitIntoClauses(pages);

      for (const clause of clauses) {
        const section_type = classifySection(clause); // one label per clause, shared by its parts
        for (const part of splitLongClause(clause)) {
          // Exactly the Qdrant payload from the spec, so tomorrow's ingest just reads this file.
          policyChunks.push({
            insurer: policy.insurer,
            policy_id: policy.policy_id,
            policy_name: policy.policy_name,
            doc_type: file.doc_type,
            section_type,
            clause_id: part.clause_id,
            clause_title: part.clause_title,
            page: part.page,
            chunk_index: part.chunk_index,
            text: part.text,
            source_url: file.source_url,
          });
        }
      }
    }

    await writeFile(`data/chunks/${policy.policy_id}.json`, JSON.stringify(policyChunks, null, 2));

    // Quick health check: how many chunks of each section_type?
    const byType = new Map<string, number>();
    for (const c of policyChunks) byType.set(c.section_type, (byType.get(c.section_type) ?? 0) + 1);
    console.log(`${policy.policy_id}: ${policyChunks.length} chunks`, Object.fromEntries(byType));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});