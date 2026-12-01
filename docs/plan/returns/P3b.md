# P3b — Lists, trees, tables and uploads

`codex/P3b` starts at local main `d367b02`. [P3b card](../tasks/P3b-parity-list-tree-tables-uploads.md)

## Behavior and localization

- List restores the last internal control with F7 and keeps built-in listbox selection indicators decorative. The Storybook axe proof confirms the built-in indicator is covered and consumer-provided interactive children still report the nested interaction issue. Native role and state checks cover standard and custom items, group descriptions, radios and checkboxes.
- Tree connects each row name and popup state to its owning treeitem. Paired tests cover keyboard behavior and selection announcements in both directions, and text overrides in German, Simplified Chinese and Arabic.
- Table and DataTable speak the pinned focus names for headers, group and body rows, ordinary and responsive cells, selection, actions and navigation details. DataTable's virtualized case reaches row 10,001 of 10,001. Table preserves its explicit external grid name and removes its temporary focus name on blur. The paired tests cover the native generated AI pop-in metadata, empty cells, select-all and clear-all.
- UploadCollection follows the inherited List item naming, filename link, F2 and empty-list focus behavior. Its Delete button uses the native `DELETE` key. Native `type=Detail` enables the separate inline Edit, Rename and Cancel actions. That optional property is absent from the Petalo item API. The locale packs retain the native Cancel key for installed consumers. Real UI5 Edit and Cancel distinguish the labels in German, Simplified Chinese and Arabic. Paired drag and drop labels include English and those three locales.
- The pinned `CustomAnnouncement.js:getBundle` takes six widget descriptions from the base package, whose 51 bundles omit all six entries. Shared traversal uses those native English fallbacks and exposes explicit text overrides. Checkbox and Icon metadata have paired locale coverage.

## Tree and audit evidence

- Both owned inventories report zero gaps across the five components. The 48 JSON and TypeScript language packs retained every prior entry and value.
- The two complete six-matrix captures covered 1,299 fixture cases each. The first proved 338 stale P3b records. The second proved the remaining 241 stale records. All original 579 P3b records were pruned, with all 14,611 other-owner identities and fingerprints preserved. The serial second capture had a native UI5 readiness timeout for phone MultiComboBox. Its exact follow-up passed and replaced that one failed capture on the same source fingerprint. The combined capture and original evidence remain under `.integration/P3b/stage2-combined/` and `test-results/`.
- `docs/src/fixture-types.ts` declares exact fixture checks for native List and Tree label reference resolution, duplicated Avatar initials, Upload progressbar names and Table header checkbox shadow hosts. `tests/a11y-tree-normalize.ts` checks those paths and names against installed templates. It also checks Tree group ownership and the pinned Table loading overlay, including a separate native keyboard Tab proof. It preserves the real Upload progressbar filename name for axe and the Table grid busy state.

## Shared changes

- `registry/lib/fiori-custom-announcement.ts` supplies the shared List and Table traversal. Their Registry items each own the file. Tree and DataTable inherit it through their existing item dependencies. Verified the generated item files and the existing public List wrapper.
- Updated the owning proof rows in `scripts/a11y-audit.mjs`, `scripts/i18n-audit.mjs` and their ratchets and retained Markdown. `scripts/build-i18n-packs.mjs` retains the published rename Cancel entry. Storybook’s exact Listbox waiver was removed with a consumer injection guard.
- The branch scope lists all owned, shared and generated paths. The independent reviewer uses the branch commits and acceptance logs below.

## Verification

- Frozen install, generation, typecheck and Registry build passed. The shared-file preflight selected the full main and Storybook procedure.
- Full main ran once on the initial P3b implementation. It passed 2,215 checks and reported eight axe failures in Table and DataTable. The single-select Selection header had an accessible name but needed actual clipped text for axe. The follow-up restored that text and guards its exact duplicate in the native AX comparison. The raw suite and the source of the eight failures are in `test-results/summary-2026-12-01T15-31-38-042Z-81551.log`. The full LTR accessibility matrix passed all 887 fixtures.
- Full Storybook passed 4,787 checks, with zero failures, flakes or skips. See `test-results/summary-2026-12-01T15-36-44-140Z-86974.log`.
- Merged local main `8c46973` into the P3b branch before final acceptance. The merge brought only H6c calendar and picker week-number code, data, tests and bookkeeping. Generation, typecheck and Registry build passed again on the combined branch.
- Final focused main passed 58 checks, including all eight axe cases, paired Table trees, single-selector pixels in eight theme and density combinations, keyboard behavior and DataTable virtualization. Final scoped Storybook passed 157 checks. Both runs had zero failures, flakes or skips. See `test-results/summary-2026-12-01T16-10-21-384Z-21044.log` and `test-results/summary-2026-12-01T16-10-21-382Z-21045.log`.
- Final smoke passed 13 main and 35 Storybook checks with zero failures, flakes or skips. The docs route loaded without console errors. See `test-results/summary-2026-12-01T16-12-26-440Z-23233.log` and `test-results/summary-2026-12-01T16-13-54-288Z-24729.log`.
- Full-suite runs total one main and one Storybook. CI pushes total zero.
- The card-session Backlog tick leaves the task file and this note in place. The two plan-check diagnostics identify their pending archive moves, which belong to the integration reviewer under `INTEGRATION.md` §4b.
