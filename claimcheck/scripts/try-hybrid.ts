import {  hybridSearch } from "../lib/retrieval/hybrid";

// Wrapped in main() because top-level await fails under CJS (the Day 3 lesson).
async function main() {
  // Pass the query and policy on the command line so you can try many without editing.
  const query = process.argv[2] ?? "cataract surgery waiting period";
  const policyId = process.argv[3]; // optional: leave it out to search all policies

  const results = await hybridSearch(query, { policyId, k: 5 });

  console.log(`\nQuery: "${query}"  policy: ${policyId ?? "ALL"}\n`);
  for (const r of results) {
    console.log(
      `${r.score.toFixed(3)} | ${r.policy_id} | ${r.clause_id} | ${r.clause_title} | p.${r.page}`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});