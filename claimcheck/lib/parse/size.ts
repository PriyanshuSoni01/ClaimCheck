import type { Clause } from "./split";

// A Clause plus which part of that clause it is (0, 1, 2...).
export type Chunk = Clause & { chunk_index: number };

// ~600 tokens ≈ 2,400 characters (roughly 4 characters per token in English).
const MAX_CHARS = 2400;

export function splitLongClause(clause: Clause, maxChars = MAX_CHARS): Chunk[] {
  // Short clause: nothing to do, it's just part 0.
  if (clause.text.length <= maxChars) return [{ ...clause, chunk_index: 0 }];

  const parts: string[] = [];
  let currentPart = "";

  for (const line of clause.text.split("\n")) {
    // Adding this line would make the part too long → close it, start a new one.
    if (currentPart && currentPart.length + line.length + 1 > maxChars) {
      parts.push(currentPart);
      const prevLines = currentPart.split("\n");
      currentPart = prevLines[prevLines.length - 1]; // overlap: repeat the last line
    }
    currentPart = currentPart ? currentPart + "\n" + line : line;
  }
  if (currentPart) parts.push(currentPart);

  // Same clause info for every part, different text and chunk_index.
  return parts.map((text, i) => ({ ...clause, text, chunk_index: i }));
}