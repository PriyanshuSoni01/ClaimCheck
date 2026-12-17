import { search, type RetrievalMode } from "../lib/retrieval";

const MODES: RetrievalMode[] = ["dense", "bm25", "hybrid"];

async function main() {
  const query = process.argv[2];
  const policyId = process.argv[3]; // optional
  if (!query) {
    console.error('Usage: npm run query -- "your question" [policy_id]');
    process.exit(1);
  }

  console.log(`\nQuery: "${query}"  policy: ${policyId ?? "ALL"}`);
  for (const mode of MODES) {
    const results = await search(query, mode, { policyId, k: 5 });
    console.log(`\n--- ${mode} ---`);
    results.forEach((r, i) =>
      console.log(`${i + 1}. ${r.clause_id.padEnd(14)} ${r.clause_title.slice(0, 60)} (p.${r.page})`)
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});