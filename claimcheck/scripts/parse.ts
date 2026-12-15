import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { extractPages } from "../lib/parse/pages";

const NEAR_EMPTY_CHARS = 50;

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
  const repoRoot = path.resolve(import.meta.dirname, "..");
  const policiesPath = path.join(repoRoot, "data", "policies.json");
  const pagesDir = path.join(repoRoot, "data", "pages");

  const raw = await readFile(policiesPath, "utf-8");
  const policies = policiesSchema.parse(JSON.parse(raw));

  await mkdir(pagesDir, { recursive: true });

  for (const policy of policies) {
    for (const file of policy.files) {
      const pdfPath = path.join(repoRoot, file.path);
      const pages = await extractPages(pdfPath);

      const nearEmptyCount = pages.filter(
        (p) => p.text.trim().length < NEAR_EMPTY_CHARS,
      ).length;

      const outPath = path.join(
        pagesDir,
        `${policy.policy_id}_${file.doc_type}.json`,
      );
      await writeFile(outPath, JSON.stringify(pages, null, 2), "utf-8");

      console.log(
        `${policy.policy_id} ${file.doc_type}: ${pages.length} pages, ${nearEmptyCount} near-empty`,
      );
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
