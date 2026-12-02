# P1f — Slider and RatingIndicator parity

[P1f card](../../tasks/done/P1f-parity-slider-rating-indicator.md). Worktree `.worktrees/P1f`,
branch `codex/P1f`, base `acac3ae1`.

## Native comparisons

- `SliderScaleTemplate.js` keeps tick text in the accessibility tree and the
  single-value progress indicator out of the tab sequence. The React scale
  exposes the same tick text and programmatic progress state. The fixtures pair
  the same direct name, values and disabled state. Exact tree allowances unwrap
  anonymous scale and slot layout and the empty native hover area.
- `RangeSlider.js:_ariaHandlesText` chooses endpoint names in reading order.
  Range and handle names, values, tab order and RTL keyboard behavior are paired.
  `RangeSliderTemplate.js` exposes range width as the numeric value and both
  endpoints in its value text.
- `SliderTooltipTemplate.js` exposes the open display tooltip as sibling text.
  The React tooltip follows the same handle anchor. All nine paired open
  focus captures have matching dimensions and the worst pixel difference
  is 0.833 percent. The visible text and the slider value both update after
  the native direction's Arrow key.
- `SliderTooltipTemplate.js` and `Input.js:ariaValueStateHiddenText` supply F2
  help, an input name and the translated negative state type followed by its
  message. German, Simplified Chinese and Arabic tests pair invalid and corrected
  drafts with SAP and verify focus return. The localized React spinbutton accepts
  locale decimals and typed Arabic digits. Invalid drafts preserve the committed
  slider value. The linked React status message follows the state type.
- `RatingIndicator.js:_onkeydown` uses physical arrows in both directions and
  restricts modifier keys. Paired tests cover direct and referenced names,
  translated tooltip and required description, numeric value and value text.
  The React ID reference retains the live name association. The SAP shadow
  control resolves that same reference to an explicit label. The star icons
  belong to the aria-hidden star list. Storybook verifies component text overrides.

## Evidence and inventories

- The 22 final Slider and 20 final RatingIndicator LTR/RTL tree captures each
  have zero unexpected differences or allowance errors. Removed 186 stale P1f
  rows and kept all 13,675 other rows in their original order with their original
  fingerprints.
- Accessibility audit gaps went from 15 to zero. Localization audit gaps went
  from 27 to zero. One new localized error-type channel is owned by Slider,
  while 26 inherited channels are marked unrendered with owning source reasons.
  The ColorPicker audit keeps its previous gap and triage because its slider
  references expose only noneditable tooltips.
- Shared changes are the owner-specific audit records in `scripts/a11y-audit.mjs`
  and `scripts/i18n-audit.mjs` and the RatingIndicator RTL filter in
  `tests/a11y-tree.spec.ts`.

## Card verification

- Frozen install, generation, typecheck, locale regeneration, Registry build
  and audit ratchets passed on Node 24.12.0 and pnpm 10.26.2. The locale packs
  regenerated without changes. The shared audit and tree baseline paths
  selected the unfiltered main and Storybook verification gate.
- The final candidate's closed visual matrix compared 99 Slider cells at
  up to 0.786 percent and 90 RatingIndicator cells with zero differing
  pixels. All paired dimensions matched. Focused evidence captures and
  pixel reports are in `.integration/p1f/` of the retained worktree.
- The completed unfiltered main run on `e77f9984` passed 2,310 checks with
  two timeouts, zero flakes and zero skips. The two timed-out tests were the
  whole-docs axe scans in Morning and Evening Horizon. Both exceeded the
  original 30-second test budget while the docs page was rendered. The exact
  unchanged tests passed with one worker and zero retries in 13.8 and 13.6
  seconds. Independent phase probes measured readiness at 872 and 857 ms
  and axe scanning at 10,836 and 10,646 ms, with zero violations on both.
  See `full-main.log`, `all-docs-axe-serial.log` and
  `all-docs-axe-timing.json` in the evidence directory. An earlier full
  process was interrupted after 354 passes to incorporate the open tooltip
  finding. `full-main-interrupted.log` records the cancellation.
- The fresh Storybook build and its one unfiltered run passed all 4,811
  checks with zero failures, flakes or skips, using four workers and zero
  retries. See `full-storybook.log` and
  `test-results/summary-2026-12-02T07-06-56-114Z-26961.log`.
- The smoke run then passed 13 main and 35 Storybook checks plus the docs
  console probe, with zero failures, flakes or skips. See `smoke.log`.
  The card's GitHub push count and remote CI rerun count are both zero.

`plan-check` flags the two pre-archive locations for the ticked card and
handoff. Both remain in their active folders for the reviewer to archive.

The branch is ready for independent integration against current local main.
The reviewer archives this record and the card after verification.

## Independent integration verification

The independent reviewer staged `e77f9984` over `acac3ae1`. Fresh generation,
typecheck, Registry and the accessibility audit passed. The reviewer passed
111 focused main and tree checks, nine native visual batches and 172
Storybook checks. The exact two full-main axe exceptions passed serially
on both clean `acac3ae1` and the P1f candidate, without changing the tests.

The second candidate merged the same implementation over Form's integrated
`129a40e7`. The shared RTL fixture filter preserves both the Form and
RatingIndicator additions. The accessibility baseline removes exactly the
186 P1f entries from that base and preserves all 13,299 other records and
fingerprints in order. Fresh builds passed, followed by 112 main and
inventory checks, the same two serial docs axe checks, and 136 affected
Storybook checks including Form. All independent checks passed without
failed, flaky or skipped results. Restaging `b44ceaa0` and archiving
preserved the verified source blobs. Logs are under
`.worktrees/review-P1f/.integration/P1f/`.
