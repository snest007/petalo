# H6a — Calendar exact verification closeout

H6a continued on `codex/H6` after the [H6 return](H6.md). The three
discrepancies were at the phone header arrow and the weekend and selected
day-cell edges. Their pre-H6 and H6 coordinates, sizes and computed styles
matched. The earlier pre-H6 same-build control reproduced small pixel
differences. The new control captured each of the three cases 16 times in
each pairing of builds, for 144 comparisons. All were equal.

The exact proof now runs one pair of pages at a time and compares the same
full viewport for phone cases, with the same clock and theme. It matched all
768 of 768 screenshots and accessible trees with exact equality. Calendar and
the three date fields needed no production changes in the follow-up. The
earlier month and year cell name protection and text precedence patches are
in the exact and full-suite builds.

## Branch verification

- Node 24 and pnpm 10. Generation, typecheck and Registry build passed. The
  accessibility audit showed zero increased counts.
- All 4,781 Storybook checks passed without flakes or skips. Shared paths
  selected the full suite once for this round.
- The full main run passed 2,154 checks and failed one old ownership
  assertion. `table-loading` already resolved to P3b, while the test still
  expected P3. Local main `1b95659` corrected the expectation. All 21
  normalization checks passed on the corrected tip with zero flakes or skips.
- Final smoke passed 13 main and 35 Storybook checks with zero failures,
  flakes or skips. The docs route loaded without console errors.
- The Calendar-only Registry consumer compiled strictly and passed 16 live
  examples with axe and RTL. It verified the expected five development
  warnings for hostile host props. The all-block installation strictly
  compiled and rendered 7 blocks and 93 components. The port-isolated run
  used a temporary copy of the standard script with only its two port
  constants changed.
- CI pushes were zero. The full checks, exact proof, raster controls, source
  data and installer logs are under `.worktrees/H6/.integration/H6a/`.

The original Calendar surface and field forwarding are documented in
[the production API](../../../spikes/calendar-composition/README.md#h6-production-surfaces).
H6b retains activated-date detail and the custom week-number policy.

## Independent integration verification

The candidate used `20c68df` on local main `dfd2edb` in
`.worktrees/review-H6a`. Fresh generation, typecheck, Registry and docs
builds passed. The repeated pre-H6 comparison matched 768 exact screenshots
and 768 accessible trees. The main review passed 383 tests, including the
Calendar and date-field behavior, UI5 pixels, accessibility matrices,
extension ownership, localization and Registry guidance. Storybook passed
298 scoped checks. Smoke passed 13 main and 35 Storybook checks and the docs
route. All review runs had zero failures, flakes or skips.

The candidate keeps the original default parity threshold and P-card
baseline fingerprints. The verification changes no production Calendar or
date-field code from the branch's accepted tip.
