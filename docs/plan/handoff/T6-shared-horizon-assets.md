# T6 · Petalo Kit shared assets handoff

The UI base is `b4e25762f0d90fe0f1cb742a87f26adeb1174f95`. The Kit base is
`afd618714fbfa7d0a2d57a7bbc6aa5e38d8a3730`. This card changes the shared
generators and two package definitions, along with evidence and attribution.
The Registry continues to expose its established components and install targets.

The token and component CSS generators write the package assets first.
The Registry copies the same CSS into its current file targets. The icon
generator emits named ESM with declarations for npm and equivalent TypeScript
for copy installation. Horizon values and density parameters come from the
pinned SAP dependencies. Theme extraction now includes the first declaration,
`--sapBrandColor`, in each theme. The card entry selects the card family
parameters and semantic token groups, including referenced variables.

## Reproduce

Use Node 24, pnpm 10.26.2 and Kit commit `c755498` for the integrated replay.
The original T6 measurement below used Kit `6df1f95c`.
From the UI worktree:

```sh
pnpm install --frozen-lockfile
pnpm generate && pnpm typecheck && pnpm registry:build
pnpm shared:pack
shasum -a 256 .integration/shared/*.tgz
node scripts/plan-check.mjs
```

In an independent checkout of the Kit commit, run:

```sh
pnpm install --frozen-lockfile
pnpm typecheck && pnpm eval && node scripts/check-public-types.mjs
pnpm build
cmp apps/mcp-card/dist/index.html packages/mcp-card-server/dist/card.html
wc -c apps/mcp-card/dist/index.html
cd examples/python-mcp-server
uv sync --locked
uv run --locked python -c 'import asyncio; from app.mcp_server import create_mcp_server; r = asyncio.run(create_mcp_server().call_tool("render_sap_card", {"card_type": "object"})); print(r.model_dump_json(by_alias=True, exclude_none=True))' > kit-object.json
```

Back in the UI worktree:

```sh
KIT_CLEAN="/absolute/path/to/independent/kit"
node scripts/verify-shared-assets.mjs \
  "$KIT_CLEAN/apps/mcp-card/dist/index.html" \
  "$KIT_CLEAN/packages/theme-fiori/vendor" \
  .integration/Kit-Phase2-T6 "$KIT_CLEAN/examples/python-mcp-server/kit-object.json"
VISUAL_ONLY=button-default,object-status,sapui5-button-default pnpm test:summary \
  tests/visual.spec.ts tests/visual-sapui5.spec.ts tests/object-status.spec.ts \
  tests/usage-guidance.spec.ts --workers=2
```

The runner copies the two tarballs into a fresh Vite project, installs
Button and ObjectStatus using shadcn 4.23.0 and builds both the Registry
copy and the local packages. It compares the installed UI CSS with the
package files, the warning SVG geometry and computed styles in Chromium.
The actual Python tool result initializes the integrated Kit HTML in an offline MCP Apps iframe.
The matrix sets the public `data-theme` and `data-density` attributes,
including the order card's explicit density. The runner applies the same
Tailwind-generated width utility to the Kit card and checks the resolved
width. The screenshots show the Kit card at its original width.

## Package identity

| Archive | SHA-256 |
|---|---|
| `petalo-fiori-css-0.1.0.tgz` | `66768574bf2da9fd1d807bf796ddf6df9af5e8718d73a5104fb42a3ee94630fd` |
| `petalo-fiori-icons-0.1.0.tgz` | `59da842fd2134353b5b580e04b443acd5b9989599dd85621aba2e0ef28ac3664` |

The Kit frozen install reads the identical tarballs from
`packages/theme-fiori/vendor/`. Both packages contain their Apache-2.0
LICENSE and SAP NOTICE. Kit packages its corresponding notices alongside
the MCP HTML in `dist/`.

## Integrated asset verification

On the merged candidate based on UI `cac3928d`, both archives matched Kit `c755498` byte for byte.
All 24 Registry, packed-UI and offline-Kit cases passed. The integrated card HTML measured 1,281,245 bytes
with SHA-256 `45181d66171b61916ca52d97bb83a71cf1779c9fc4e793062239fa7e97766185`.
The Kit card measured 660 px wide before the Tailwind override and 137 px after it. Cozy and Compact
body padding measured 16 and 12 px respectively. The measurements and 24 screenshots are in
`.integration/phase2-assets/` in the reviewer worktree. The independent Registry install built 93 components and rendered all
seven blocks. All six recorded consumer pages typechecked, built and rendered without errors.
See `.integration/phase2-consumer.log` and `.integration/phase2-usage.log`.

## Original T6 browser and artifact evidence

The headless matrix passed 24 rows across the Registry copy, packed UI and
offline Kit page. System light and dark also passed for the Kit HTML.
The 24 screenshots and computed styles are saved in
`.integration/Kit-Phase2-T6/`, with row data in `matrix.json`.

| Theme | Background token | Critical text | Keyboard focus |
|---|---|---|---|
| Horizon | `#f5f6f7` | `rgb(180, 79, 0)` | 2 px solid `rgb(0, 50, 165)` |
| Horizon Dark | `#12171c` | `rgb(255, 223, 114)` | 2 px solid `rgb(154, 211, 255)` |
| Horizon High Contrast Black | `#000` | `rgb(255, 171, 29)` | 2 px dotted white |
| Horizon High Contrast White | `#fff` | `rgb(92, 92, 0)` | 2 px dotted black |

The UI button measured 36/26 px high in Cozy/Compact. Kit card body bottom
padding measured 16/12 px. The warning icon path matched across all three
renderings. Kit's card width changed from 660 to 137 px with the generated
Tailwind utility. There were zero external browser requests. The Kit HTML
matched the packaged HTML at 1,326,807 B, 68,794 B above the baseline
and 246,057 B below the 1,572,864 B cap.
Of 704 SVG export names, 86 have paths found in the Kit HTML, including
same-geometry aliases with 76 distinct paths. ShellBar component rules and
parameters are shipped in the full UI entry.

## UI regression

- `generate`, `typecheck`, and `registry:build` passed. The Registry
  built 274 items. `plan-check` reported 0 errors and 38 existing branch
  warnings.
- The dedicated UI regression command above passed 34/34 with 0 flaky
  and 0 skipped. It covers Registry usage, ObjectStatus behavior,
  Web Component visual comparisons and OpenUI5 Button visual comparisons.
  See `.integration/Kit-Phase2-T6/targeted-regressions.log`.
- `pnpm test:smoke` passed in the isolated UI snapshot. The main smoke
  was 13/13 and Storybook smoke 35/35, with 0 flaky and 0 skipped.
  The Button route produced no console errors. See
  `.integration/Kit-Phase2-T6/smoke.log`.
- The shared-file preflight directed this card to the full suites.
- Full main suite (`pnpm test:summary --workers=6`) recorded 2,311 passed,
  2 failed and 6 flaky. The two page-wide axe scans timed out after 30 seconds
  in Horizon Dark and High Contrast White. The High Contrast Black routes
  for AnalyticalCardHeader, AnalyticalTable, Avatar, Bar and Breadcrumbs
  and the LTR Web Component accessibility-tree capture passed on retry.
  The two page-wide cases passed in a clean candidate snapshot with one
  worker and retries disabled. Full summary and replay are in
  `.integration/Kit-Phase2-T6/full-main.log` and `a11y-recheck.log`.

```sh
pnpm test:summary tests/a11y.spec.ts \
  --grep 'docs page has no axe violations \(sap_horizon_(dark|hcw)\)' \
  --workers=1 --retries=0
```

The full Storybook suite passed 4,811/4,811 with 0 flaky and 0 skipped.
See `.integration/Kit-Phase2-T6/full-storybook.log`.

```sh
pnpm storybook:build
pnpm test:summary -c playwright.storybook.config.ts --workers=4
pnpm test:smoke
```
