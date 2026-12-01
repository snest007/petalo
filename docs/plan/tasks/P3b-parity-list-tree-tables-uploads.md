# P3b — Accessibility and localization parity for lists, trees, tables and uploads

Split from P3 with owner approval on 2026-12-01. Run after E4 and E5 and after the
three-component P3 closeout merges. Keep List and Tree together for shared item
semantics. Keep Table and DataTable together for shared grid semantics. Review
UploadCollection file rows, progress and inherited List behavior.

## Scope and evidence

Own `list`, `tree`, `table`, `data-table` and `upload-collection` component
files and only their rows in the accessibility tree, accessibility audit and
localization ratchets. Generated language packs may be regenerated for verified
keys. Remove Storybook known-issue markers when the owning defect is fixed.

Use installed UI5 source, including `CustomAnnouncement.js`,
`ListItemCustom.js` and `TableCustomAnnouncement.js`, for custom-content
announcements. Match keyboard and focus behavior, including RTL. Investigate
the Storybook List listbox nested interactive issue and verify the owning
UploadCollection Delete and rename Cancel keys separately.

The split transfers the five components' existing tree and localization
records to `P3b`, preserving their identities, status and fingerprints.

## Acceptance

Follow the AGENTS.md definition of done. Verify pixels for each changed
component and compare the live accessibility matrices. Remove `P3b` tree
baseline rows that the card fixes. At completion the P3b tree count is zero,
and owned audit gaps are zero apart from documented absent features and
source-backed permanent differences. Report absent features by native property.
