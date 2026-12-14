# E2ab — Repair catalog search and floorplan titles after review

Item 31 follow-up on `codex/E2a-fiori-docs-naming`, based on the independently reviewed
`89d162c6636fd471ae1d1105ae6e1018c9d25880`. The delivery point is a local candidate
for independent replay. See [E2a](E2a-fiori-docs-naming.md) for the original naming scope.

## Review findings

- Complete legacy queries for Tabs (IconTabBar) and Master-Detail (Flexible Column Layout) returned no results.
  ObjectPage selected the floorplan before the component. Exact Registry queries could include another install item.
- Wizard and Empty States had separate title sources across the website and Storybook. Use SAP v1.154
  [Wizard Floorplan](https://www.sap.com/design-system/fiori-design-web/v1-154/ui-elements/wizard) and
  [Empty States](https://www.sap.com/design-system/fiori-design-web/v1-154/foundations/best-practices/global-patterns/designing-for-empty-states).
- The independently installed compatibility package, canonical block and base layout passed. Rebuild the
  Registry and compare their payloads with the verified artifacts.

## Acceptance

- At 1440px and 390px, verify exact aliases and Registry names, partial typing, selection and Enter routing.
  Keep both ordinary Object Page results available by category.
- Verify both floorplan titles on the homepage, directory, details and Storybook, including existing routes,
  install commands and Storybook IDs.
- Capture failing tests on the original candidate and focused passes after the fix. Run targeted Docs,
  Floorplan and Storybook suites and production builds. Record the independent Main fixture readiness
  timeout in [E15](../../returns/E15.md). Reserve the next complete run for independent review.

## Files

`docs/src/site/CommandSearch.tsx`, `docs/src/registry-metadata.ts`, `docs/src/site/HomePage.tsx`,
`tests/docs-naming.spec.ts` and `tests-storybook/docs.spec.ts`. Search aliases and titles are metadata changes
for `tabs`, `object-page`, `flexible-column-layout-floorplan`, `wizard-page` and `empty-states`.
Storybook title changes are limited to the latter two. Record scope and test results in the plan and return notes.
