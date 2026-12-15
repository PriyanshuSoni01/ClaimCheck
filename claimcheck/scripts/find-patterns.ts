import { readdir, readFile } from "node:fs/promises";

async function main() {
  const files = await readdir("data/pages");
  for (const file of files) {
    const pages: { page: number; text: string }[] = JSON.parse(
      await readFile(`data/pages/${file}`, "utf8")
    );
    const counts = new Map<string, number>();
    for (const { text } of pages) {
      for (const line of text.split("\n")) {
        // First two words of the line, digits → "#", so "Def. 22." and "Def. 23." look the same.
        const head = line.split(" ").slice(0, 2).join(" ").replace(/\d+/g, "#");
        // Keep only things that look like numbering: contains a digit, or a short "a)" / "iv." / "Def." style token.
        if (head.includes("#") || /^[A-Za-z]{1,4}[.)]/.test(head)) {
          counts.set(head, (counts.get(head) ?? 0) + 1);
        }
      }
    }
    const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 15);
    console.log(`\n=== ${file} ===`);
    for (const [head, n] of top) console.log(`${String(n).padStart(4)}  ${head}`);
  }
}

main();