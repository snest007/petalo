# P6f — Restore SAP Fiori parity across the seven floorplan blocks

Items 27, 25 and 26. Work in the assigned Orca worktree on `codex/P6f` from local main. Return a local candidate for independent review. Budget follows AGENTS.md, with zero pushes.

## Scope

- Card and return: `docs/plan/tasks/done/P6f-floorplan-sap-parity.md` and `docs/plan/returns/done/P6f.md`.

- Audit the seven existing Docs, standalone and Registry entries against SAP Fiori Design Guidelines for Web v1.154 and the matching official patterns or runnable samples. Record optional variants, offsets and interactions, and the actual reference version.
- `app-shell`, `empty-states`, `launchpad`, `list-report`, `master-detail`, `object-page-floorplan` and `wizard-page` block sources, item metadata, owned stories and behaviour tests.
- `tests/f6-navigation.spec.ts` covers the focusable Launchpad home group with the existing F6 engine.
- Remove only the fixed List Report and Object Page landmark allowances in `tests-storybook/known-issues.ts`; preserve the adverse cases in `tests-storybook/s4-regressions.spec.ts`.
- If needed to build those compositions correctly, `object-page` and `dynamic-page` styles and fixture checks, including `tests/object-page-block.spec.ts`. Shared standalone preview wiring in `docs/src/block-main.tsx` and `tests/docs-density.spec.ts` is in scope for inherited display options. `skills/petalo/references/floorplans.md` is generated from metadata.
- Object Page section overflow reuses `registry/ui/tabs.tsx`. Adjust its shared width check and focus restoration where an oversized anchor would show an empty control or a resize would remove the opener. Verify Tabs and its other consumers. Cover the new state in `docs/stories/layout/object-page.stories.tsx` and `tests/object-page.spec.ts`.
- Independent review of `17d0db16` found that the focus border crosses wrapped overflow labels in Compact at 390px. Fix the shared overflow row in `registry/styles/components/tabs.css` and cover the focus boundary in `tests/tabs.spec.ts`. Keep single-line geometry and the existing Cozy layout, with wrapped LTR and RTL checks in both Object Page preview routes.
- Independent review of `e7add4ae` found duplicate navigation landmark names on the ObjectPage docs route. Set a contextual `anchorBarLabel` in `docs/src/demos/object-page.tsx` and assert the distinct names in `tests/object-page.spec.ts`. Rerun the existing Morning Horizon and High Contrast Black axe checks and verify the Floorplans entry still uses the component default.
- Preserve consumer APIs and runnable sample intent. Route unrelated component parity defects to the owning task.

## Acceptance

- Operate each Docs preview iframe and its Open full page entry before editing. Keep desktop, phone, theme and RTL evidence, plus before and after geometry, screenshots and meaningful keyboard or pointer assertions for fixes.
- List Report keeps Share in header actions on either side of the 1280px navigation-action breakpoint, including the 1070px preview. Object Page separates header-control gradients from the anchor-bar shadow and preserves standalone DynamicPage.
- In Object Page anchor mode, keep the chapters that fit, with hidden chapters reachable through the appropriate start/end menu. Verify resizing, keyboard focus, scroll selection, long text and RTL in both Docs preview routes. Preserve the distinct tabs mode.
- Reproduce and fix other applicable reference-backed differences. Verify affected consumers, registry content and composition regressions. Run generate, typecheck, registry build, tier 2 and plan-check per AGENTS.md.
- Return per-template Chinese evidence in `docs/plan/returns/done/P6f.md` with source versions, preview recipe, test logs and remaining verification limits.
