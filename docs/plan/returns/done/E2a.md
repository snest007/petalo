# E2a — Local candidate for Item 31

Base `c677fc4182d3567794c456dca8f0772f6459da78` is the deployed main revision. The author branch is
`codex/E2a-fiori-docs-naming`. See the [card](../../tasks/done/E2a-fiori-docs-naming.md) for file scope.

The local worktree evidence is in `.integration/fiori-docs-naming/REPORT.md`. `SAP-NAMES.md` in the same folder
records each published and candidate title, official source and rationale. `docs-browser.log` covers all 99
component routes and the production Docs and Storybook paths. `consumer.log` records separate new and legacy
shadcn installs, typed builds and three-column renders. A standalone base component install and fresh base init
also passed. The old floorplan implementation and the new canonical file are byte-identical.

The initial full Main run passed 2434 tests and failed the two Action Sheet outside-click checks. Their heading
locator still used the original title. Updating it to Action Sheet preserved the click and dismissal assertion.
The final targeted run repeated the affected Main suites twice with 172 passed, 0 failed and 0 flaky.
Full Storybook passed 4935 tests, and smoke passed 13 Main and 35 Storybook tests, all with 0 failures and
0 flaky tests. Typecheck, Registry generation, the Docs and Storybook builds, skill routing and plan checks passed.

GitHub Pages deployment and independent integration review are outside this local candidate.
