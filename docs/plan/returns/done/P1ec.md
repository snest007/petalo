# P1ec — Choice control form validation and keyboard parity

The author candidate fixes the three keyboard sequences and native required
RadioGroup validation. It remains on `codex/P1e` in `.worktrees/P1e`.
P1e, P1eb and P1ec stay open pending independent review.
The tested runtime was `d79e78b6d73be1a9a1c512359c0090d206eb5287` and the
initially merged main was `cac3928d1b88803e19a33b79546ab0b4c6efb6c8`.
Main advanced to `bec7ef610fcb910baafc2a829de597356bf308ee` during verification.
That documentation-only change was merged into the candidate. The handoff commit
adds this note. Main's Backlog, P1dc and P1eb review notes, and
Input/InputIcon implementation match the candidate. E15 remains open.

## Changes and evidence

- RadioGroup refreshes validation when child-only renders insert or remove
  options, and uses its existing input click path when checked state changes.
  A real submit from the enclosing native form with the German locale provider
  now fires `invalid` with the exact UI5 text, “Wählen Sie eine dieser Optionen aus.”
  A real submit from an externally associated native form fires `invalid` with
  “Choose a delivery option.” from the explicit text prop. Both had fired
  Chromium's default English message before the fix. The regression verifies
  blocked submission, focus on the native validation input, selection via
  Space and Enter, FormData, successful submission, reset, and removal of a
  selected child.
- Checkbox and RadioGroupItem ignore Shift+Enter, matching UI5
  `CheckBox.js:_onkeydown` and `RadioButton.js:_onkeydown` through `Keys.js:isEnter`.
  Switch cancels a held Space when Escape is pressed, following
  `Switch.js:_onkeydown/_onkeyup`. Paired tests use real keyboard events and
  verify focus and subsequent plain activation. Existing checks cover
  read-only, disabled, RTL, callbacks, form data and pointer states.
- The P1e removals remain 96 Checkbox, 254 RadioGroup and 38 Switch records.
  The 11 approved P6 records are the exact `f0da7e9e` removals already
  applied as `cf0023fc`. The other 12,900 tree baseline records remain
  identical, in order, including the 3,403 remaining P6 records.
- The four OpenUI5 VariantManagement dialogs retain their actual checkbox AX
  roles, names, label relations, checked states and keyboard paths. The
  20 raw OpenUI5 captures match independent P6 evidence. All 32 dialog pixel
  cells match dimensions and differ by at most 1.3289%. Static Checkbox,
  RadioGroup and Switch pixels match exactly across 513 cells, and all six
  RadioGroup focus, hover and held-pointer cells match exactly in Morning
  Horizon and High Contrast Black. All 114 owned LTR and RTL trees pass.

## Author gate

Frozen install, generation, typecheck, Registry build and plan check passed.
The scope preflight called for full verification because the candidate carries
shared fixture and tree tooling. Targeted gates exercised Input and InputIcon,
the Checkbox consumers, choice control stories, locale and RTL, and the
VariantManagement dialogs. Chromium ran headless with zero retries.

| Run | Passed | Failed | Flaky | Skipped |
| --- | ---: | ---: | ---: | ---: |
| Choice control regressions | 32 | 0 | 0 | 0 |
| Targeted Main | 526 | 0 | 0 | 0 |
| Targeted Storybook | 859 | 0 | 0 | 0 |
| Unfiltered Main | 2,339 | 1 | 0 | 0 |
| LTR accessibility replay, one worker | 1 | 0 | 0 | 0 |
| Unfiltered Storybook | 4,817 | 0 | 0 | 0 |
| Main smoke | 13 | 0 | 0 | 0 |
| Storybook smoke | 35 | 0 | 0 | 0 |

The unfiltered Main run timed out at 300 seconds in
`all Web Component accessibility trees ltr` with seven workers. The focused
run passed that matrix in 2.4 minutes. A serial replay passed all 901 LTR
captures with zero capture, allowance or baseline errors and matched the
comparison lines for every already completed capture. This accounts for all
1,416 expected trees across the full Main run and the replay. The only
unfiltered Main run remains failed. The next unfiltered run belongs to Tier 3.
There were zero pushes or remote CI runs. Ports 4750, 4751 and 4752 were
released. The refs, complete logs, exact owners and pixel reports are indexed
in `.integration/P1ec/REPORT.md`.

## Independent review and return

Returned the P1e/P1eb/P1ec candidate `b822e6bf52e1fbebd228202f72e8cf93858f57a8`
against `bec7ef610fcb910baafc2a829de597356bf308ee`. The exact staged index
tree `36bf5ae91f625e40808dacfe0a6c5d25eed9910f` is retained in the isolated
review worktree. The implementation remains on `codex/P1e`; all three cards
remain open.

The independent reviewer passed 2,823 scripted checks with zero failures,
flakes, skips or retries. Real form submission after a child-mounted first
radio used the German message or explicit override before interaction.
The three specified keyboard parity repairs passed in LTR and RTL. All four
OpenUI5 dialogs passed their focus, keyboard, tree and 32 pixel comparisons,
with a maximum pixel difference of 1.3289%. The reviewer confirmed the 388
P1e removals, the exact 11 approved P6 removals and the unchanged record
values and order of the 12,900 survivors.

The author unfiltered Main run retains one timeout at the 300-second limit
with seven workers. The 12 interrupted LTR cases belong to UserSettingsDialog,
ViewSettingsDialog and Wizard. The one-worker exact-runtime replay completed
all 901 LTR captures and matched every completed comparison. Together the
runs covered 1,416 distinct expected captures. This supports sensitivity to
runner load, with the bottleneck unconfirmed. The clean unfiltered Main gate
is outstanding. [P1ed](../../tasks/done/P1ed-choice-controls-full-main.md) tracks it
for the next scheduled Tier 3 verification.

A supplemental comparison also found that pressing and releasing Shift while
Space is held cancels UI5 Switch activation on the final Space release.
Both the pre-P1ec React control and the candidate toggle. This chord is
recorded as a separate existing parity gap; P1ec's specified Escape
cancellation passes.

The full independent report, logs and probe sources are under
`/Users/qiang/orca/workspaces/Shadcn-Fiori/review-P1ec/.integration/P1ec-review/`.
No reviewer unfiltered runs, pushes or remote CI runs were performed.
