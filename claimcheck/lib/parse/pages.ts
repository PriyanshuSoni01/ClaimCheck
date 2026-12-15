import { readFile } from "node:fs/promises";
import { getDocumentProxy, extractText } from "unpdf";

export interface PageText {
  page: number;
  text: string;
}

/**
 * Extracts text page-by-page from a PDF, 1-based page numbers.
 * mergePages: false keeps pages separate so citations can carry a page number.
 */
export async function extractPages(pdfPath: string): Promise<PageText[]> {
  const buffer = await readFile(pdfPath);
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: false });

  return text.map((pageText, index) => ({
    page: index + 1,
    text: pageText,
  }));
}
