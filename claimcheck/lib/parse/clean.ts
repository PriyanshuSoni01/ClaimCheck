import type { PageText } from "./pages";

// Digits become "#" so "Page 4 of 69" and "Page 5 of 69" count as the same line.
function normalise(line: string): string {
  return line.trim().replace(/\s+/g, " ").replace(/\d+/g, "#");
}

// Lines that appear on at least `minShare` of pages are headers/footers, not policy content.
export function findRepeatedLines(pages: PageText[], minShare = 0.5): Set<string> {
  const pagesContaining = new Map<string, number>();
  for (const { text } of pages) {
    // A Set so a line repeated twice on one page still counts once for that page.
    const linesOnPage = new Set(text.split("\n").map(normalise).filter(Boolean));
    for (const line of linesOnPage) {
      pagesContaining.set(line, (pagesContaining.get(line) ?? 0) + 1);
    }
  }
  const threshold = Math.max(2, Math.ceil(pages.length * minShare));
  return new Set(
    [...pagesContaining].filter(([, count]) => count >= threshold).map(([line]) => line)
  );
}

export function cleanPages(pages: PageText[], minShare = 0.5): PageText[] {
  const repeated = findRepeatedLines(pages, minShare);
  return pages.map(({ page, text }) => ({
    page,
    text: text
      .split("\n")
      .map((line) => line.replace(/\s+/g, " ").trim())
      .filter((line) => line.length > 0 && !repeated.has(normalise(line)))
      .join("\n"),
  }));
}