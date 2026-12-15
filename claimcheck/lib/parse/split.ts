import type { PageText } from "./pages";

// ---------- 1. Patterns that mark the start of a clause ----------
const CLAUSE_PATTERNS: RegExp[] = [
    /^Def\.\s*\d+\./,                          // HDFC definitions: "Def. 22."
    /^\d+(\.\d+)+\.?\s+[A-Z]/,                 // numbered clauses: "1.1. Hospitalization", "3.1.2 Benefit"
    /^(Code[-\s]?)?Excl\s*\d+/i,               // exclusion code at line start: "Code-Excl01", "Excl03)"
    /^[a-z]\.\s.*Code\s*[–-]?\s*Excl\s*\d+/i,  // HDFC exclusions: "a. Pre-Existing Diseases: Code – Excl01"
];

export function isClauseStart(line: string): boolean {
    for (const pattern of CLAUSE_PATTERNS) {
        if (pattern.test(line)) {
            return true;
        }
    }
    return false;
}

// ---------- 2. Section headings ----------
// "SECTION B. BENEFITS" → "B". Any other line → null.
export function getSectionLetter(line: string): string | null {
    const match = line.match(/^SECTION\s+([A-Z])\b/);
    //  if match exists, return match[1], otherwise return null
    return match ? match[1] : null;
}

// ---------- 3. Short clause number from a clause-start line ----------
function clauseNumber(line: string): string {
    const def = line.match(/^Def\.\s*(\d+)/);
    if (def) return `Def${def[1]}`;          // "Def. 22. Inpatient..." → "Def22"

    const num = line.match(/^\d+(\.\d+)+/);
    if (num) return num[0];                  // "1.1. Hospitalization..." → "1.1"

    const excl = line.match(/Excl\s*(\d+)/i);
    if (excl) return `Excl${excl[1]}`;       // "c. Obesity: Code – Excl06" → "Excl06"

    return "intro";                          // e.g. the SECTION heading line itself
}

// ---------- 4. The cutting loop ----------
export type Clause = {
    section: string;       // "B"
    clause_id: string;     // "B-1.1"
    clause_title: string;  // the clause's first line
    page: number;          // page where the clause STARTS
    text: string;          // full clause text
};


export function splitIntoClauses(pages: PageText[]): Clause[] {
    const clauses: Clause[] = [];
    const idCounts = new Map<string, number>();

    let section = "A";                  // definitions come before the first SECTION heading
    let current: Clause | null = null;  // the chunk we're currently filling

    for (const page of pages) {
        for (const line of page.text.split("\n")) {
            const newSection = getSectionLetter(line);
            if (newSection) section = newSection;

            if (newSection || isClauseStart(line)) {
                // cut: save the chunk we were filling, start a new one with this line
                if (current) clauses.push(current);
                let id = `${section}-${clauseNumber(line)}`;
                const n = (idCounts.get(id) ?? 0) + 1;
                idCounts.set(id, n);

                if (n > 1) {
                    id = `${id}-${n}`;
                }
                current = {
                    clause_id: id,
                    section,
                    clause_title: line.slice(0, 100),
                    page: page.page,
                    text: line,
                };
            } else {
                if (!current) {
                    current = { section, clause_id: "preamble", clause_title: "Preamble", page: page.page, text: "" };
                }
                current.text += (current.text ? "\n" : "") + line;
            }
            // lines before the first clause (cover page, table of contents) are skipped
        }
    }
    if (current) clauses.push(current); // save the last chunk
    return clauses;
}