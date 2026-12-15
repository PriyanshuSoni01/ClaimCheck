# Progress

## Day 3 (Dec 15)

- Built the parse pipeline: unpdf per-page text → header/footer removal by line frequency → regex clause splitter with section-prefixed ids → 2,400-char size split with 1-line overlap → keyword section_type → data/chunks/<policy_id>.json.
- 887 chunks across 8 policies; all chunks ≤ 2,400 chars; 0 duplicate clause ids.
- Fixed a bug that silently dropped text before the first recognised clause (now kept as a "preamble" chunk); recovered 114 chunks (mostly Star and ICICI).
- Known gaps: Star / ICICI / Niva Health Companion clause patterns are missing (chunks are size-split, clause ids weak); many chunks are section_type "other" (Niva, Care) → Day 14. Splitter/cleaner Vitest tests → Day 8.
- Not done yet: the 15 eval questions (do first thing on Day 4, using real clause_ids like B-1.1, C-Excl06).
- Schedule: one day behind plan (Day 3 done on Dec 15).
