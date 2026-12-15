import { extractPages } from "../lib/parse/pages";
import { cleanPages } from "../lib/parse/clean";
import { splitIntoClauses } from "../lib/parse/split";

async function main() {
  const raw = await extractPages("data/policies/hdfc_optima_secure_wording.pdf");
  const pages = cleanPages(raw);
  const clauses = splitIntoClauses(pages);

  console.log("Total clauses:", clauses.length);
  console.log(clauses.find((c) => c.clause_id === "A-Def22"));
  console.log(clauses.find((c) => c.clause_id === "B-1.1"));
  console.log(clauses.find((c) => c.clause_id === "C-Excl06"));
}

main();