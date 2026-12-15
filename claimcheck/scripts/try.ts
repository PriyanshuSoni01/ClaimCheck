import { readFile } from "node:fs/promises";
import { extractPages } from "../lib/parse/pages";
import { cleanPages } from "../lib/parse/clean";
import { splitIntoClauses } from "../lib/parse/split";
import { Chunk, splitLongClause } from "@/lib/parse/size";

  
async function main() {
  const registry = JSON.parse(await readFile("data/policies.json", "utf8"));

  for (const policy of registry) {
    const pages = cleanPages(await extractPages(policy.files[0].path));
    const clauses = splitIntoClauses(pages);
    const chunks: Chunk[] = clauses.flatMap((c) => splitLongClause(c)); 

    // count how many times each clause_id appears
    const counts = new Map<string, number>();
    for (const c of clauses) {
        counts.set(c.clause_id, (counts.get(c.clause_id) ?? 0) + 1)
}
    ;
    const dupes = [...counts].filter(([, n]) => n > 1).map(([id]) => id);

    const longest = Math.max(...clauses.map((c) => c.text.length));
    const longestChunk = Math.max(...chunks.map((c) => c.text.length));

    console.log(
      `\n${policy.policy_id}: ${clauses.length} clauses → ${chunks.length} chunks, ` +   // ← chunk count added
      `${dupes.length} duplicate ids, longest clause ${longest}, longest chunk ${longestChunk} chars`
    );
    console.log(`  duplicates: ${dupes.slice(0, 8).join(", ")}`);
  }
}

main();