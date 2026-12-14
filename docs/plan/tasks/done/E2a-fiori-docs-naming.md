# E2a — Align the Docs catalog with SAP Fiori names

Orca Item 31. Start from the published GitHub Pages revision `c677fc4182d3567794c456dca8f0772f6459da78`.
Deliver a local candidate and reproduction evidence in `.integration/fiori-docs-naming/`.

## Scope

- Use the [v1.154 UI Elements index](https://www.sap.com/design-system/fiori-design-web/v1-154/ui-elements)
  and its linked search index. Match the actual component reference, including Page Layouts, Floorplans and
  S/4HANA. Use the pinned SAP source for labels that the guideline does not name.
- Update display metadata across Registry items, Docs navigation, breadcrumbs, search, homepage,
  demo headings, and applicable Storybook entries. Component routes, Registry names, exports and
  Storybook IDs remain the comparison keys. Include the API and guideline aliases for Tab Bar.
- Name the existing complete example Flexible Column Layout. Use
  `@petalo/flexible-column-layout-floorplan` for the new install and keep the published `master-detail`
  entry points working. Deliver one floorplan implementation and one public example entry.

## Shared files

`README.md`, `docs/src/registry-metadata.ts`, `docs/src/block-main.tsx`, `docs/src/site/catalog.ts`,
`docs/src/site/state.tsx`, `docs/src/site/CommandSearch.tsx`, `docs/src/site/DocsApp.tsx`,
`docs/src/site/DocsShell.tsx`, `docs/src/site/HomePage.tsx`, `docs/src/site/HomeExamples.tsx`,
`docs/src/site/docs-chrome.css`, and `docs/stories/_lib/meta.ts` own the shared catalog, search and preview.
`scripts/build-registry-json.mjs` emits the compatibility item. `skills/petalo/SKILL.md`,
`skills/petalo/evals/evals.json`, `skills/petalo/references/floorplans.md`, `skills/petalo/references/layout.md`
and `skills/petalo/references/overlays.md` use the canonical Registry name.

Label, search, reference or legacy-entry coverage applies to the following owners.

`action-sheet`, `adapt-filters-dialog`, `analytical-card-header`, `analytical-table`, `app-shell`, `busy-indicator`,
`button-badge`, `checkbox`, `color-palette`, `color-palette-popover`, `color-picker`, `combobox`,
`data-table`, `date-picker`, `date-range-picker`, `date-time-picker`, `display`, `dynamic-date-range`,
`dynamic-page`, `dynamic-side-content`, `expandable-text`, `file-uploader`, `filter-bar`, `flexible-column-layout`,
`flexible-column-layout-floorplan`, `hero-banner`, `illustrated-message`, `launchpad`, `list-report`, `master-detail`,
`media-gallery`, `message-box`, `message-item`, `message-strip`, `message-view`, `message-view-button`,
`multi-combobox`, `multi-input`, `navigation-layout`, `navigation-menu`, `notification-list`, `numeric-input`,
`object-identifier`, `object-number`, `object-page`, `object-page-floorplan`, `object-status`, `picker-field`,
`popover`, `progress-indicator`, `radio-group`, `rating-indicator`, `responsive-popover`, `search`,
`segmented-button`, `select-dialog`, `selection-buttons`, `side-navigation`, `slider`, `split-button`,
`splitter-layout`, `step-input`, `tabs`, `textarea`, `time-picker`, `toggle-button`,
`upload-collection`, `user-settings-dialog`, `value-help-dialog`, `variant-management`, `view-settings-dialog`.

Acceptance coverage lives in `tests/docs-naming.spec.ts`, `tests/action-sheet.spec.ts`, `tests/f6-navigation.spec.ts`,
`tests/master-detail.spec.ts`, `tests/usage-guidance.spec.ts` and `tests-storybook/storybook.spec.ts`.
Card records are `docs/plan/tasks/done/E2a-fiori-docs-naming.md`, `docs/plan/decisions.md` and
`docs/plan/returns/done/E2a.md`.

## Acceptance

- Compare the source title and official link for every catalog entry. Capture the current title and the proposed
  title, the source technology, and the basis for any distinct Petalo name.
- Serve a production build at `/petalo/` and exercise desktop and phone labels, actual search, existing routes,
  clipboard commands, the seven-item floorplan index and the complete three-column workflow.
- In isolated shadcn consumers install the new and old items, compare the installed body, build and render each,
  and check standalone base component installation and a fresh init. Verify built Storybook and usage guidance.
- Run the shared-path verification from AGENTS.md and record the candidate results.

## Independent review follow-up

See [E2ab](E2ab-fiori-docs-naming-return.md). Its added owners are `wizard-page` and `empty-states`.
Added shared paths are `tests-storybook/docs.spec.ts`, `docs/plan/tasks/done/E2ab-fiori-docs-naming-return.md`,
`docs/plan/returns/done/E2ab.md` and `docs/plan/returns/E15.md`.
