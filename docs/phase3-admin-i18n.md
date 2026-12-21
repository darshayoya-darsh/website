# Phase 3, item 6: the admin panel in Arabic

Requested by Mustafa (via Main, 2026-12-07): "خلي العربي عربي والإنجليزي إنجليزي".

- In Arabic mode, no English string anywhere in the admin panel: all 21 tabs, labels, buttons, messages, error and empty states, and table column headers.
- English mode stays as it is today.
- Not started. Phase 3 starts after phase 1 (security) and phase 2 (unified data sources).

Scope notes for when it starts:
- The panel text lives in `src/AdminPage.tsx` and its tab components, mostly as plain English strings.
- `src/strings.ts` already holds the en/ar table used by the public site; admin strings can go in a matching table rather than inline ternaries.
- Numbers, codes and course codes stay as they are (Latin digits and codes are data, not UI copy).
- Verify at 390 and 1440 in both languages, and check every tab for leftover English by reading the rendered page text, not by trusting the string table.
