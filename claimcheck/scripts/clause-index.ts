import { readFile } from "node:fs/promises";

// Scratchpad: prints a one-line-per-chunk index so clauses can be picked
// for the eval set without opening the chunk JSON by hand. Writes nothing.

type Chunk = {
  clause_id: string;
  section_type: string;
  page: number;
  clause_title: string;
};

async function main() {
  const policyId = process.argv[2];
  if (!policyId) {
    console.error("Usage: npm run clause-index -- <policy_id>");
    process.exit(1);
  }

  const raw = await readFile(`data/chunks/${policyId}.json`, "utf8");
  const chunks: Chunk[] = JSON.parse(raw);

  for (const c of chunks) {
    const title = c.clause_title.slice(0, 70);
    console.log(`${c.clause_id} | ${c.section_type} | p.${c.page} | ${title}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
