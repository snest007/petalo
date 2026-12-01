# P2a acceptance return

Calendar and DatePicker passed card acceptance on `codex/P2a`.
This archived return records card acceptance and the merge-candidate checks.

## Verified DatePicker changes

- Use `DatePicker.js:btnCancelLabel` and `TIMEPICKER_CANCEL_BUTTON` for the
  phone footer. The Danish reference says “Afbryd”. Preserve the public
  `cancelLabel` override.
- Follow `DateTimeInput.js:_placeholder` and clear the example while the field
  contains a value. On both implementations the native placeholder property
  becomes empty on entry and restores its example after clearing.
- The four native name and description mappings reach the input in LTR and
  RTL. Record that proof and the verified default text owners. The DatePicker
  accessibility audit moved from 19 to 6 gaps and localization from 36 to 25.
  The DateRangePicker localization count also drops by one because its
  phone footer uses a separate Calendar cancel key.
- The complete tree capture removed 42 stale DatePicker entries. Other
  entries kept their existing fingerprints. The clear button controlled by
  native `DatePicker.showClearIcon` is an absent feature.
- Follow `DatePicker.js:ariaLabelText`, `pickerAccessibleName` and
  `_headerTitleText` for the dialog name and visible phone title. The field
  can be named with `aria-labelledby`, `aria-label` or an associated label.
  The explicit `pickerLabel` and `phoneHeaderText` overrides take precedence.
  Petalo updates the open dialog after a label edit. The SAP desktop dialog
  retained its initial name during the live edit probe. The verified phone
  title moves the DatePicker accessibility audit from 6 to 5 gaps.
- Verify all three visible desktop state messages (negative, critical,
  information) in the real popup and the focused input description, with both
  default text and a custom replacement. The SAP field also prefixes the
  description with its state type. Record the three verified message keys in
  the accessibility audit, reducing the gap count from 5 to 2.
- Verify that the selected day and the four calendar header buttons form
  the same desktop Tab loop, including reverse wrap and outside-click
  dismissal. `Popover.js:isModal` is false here. `Popup.js:_ariaModal`
  nevertheless returns `true` for the dialog role, and the focus sentinels
  in `PopupTemplate.js` wrap the Tab sequence independently of modality.
- The three DatePicker phone cases now also compare the actual visible
  dialog roots. Each test writes `date-picker-dialog-tree.json` in its
  Playwright output directory, with both composed trees and their direct
  differences. It asserts that both captures begin with one modal dialog.
  The whole-page comparison still checks the covered input, trigger and
  announcements against the existing baseline.
- Follow `Input.js:hasValueStateMessage` and
  `DateTimeInput.js:ariaValueStateHiddenText` for positive state. The
  localized success type and optional custom message belong to the field
  description. There is no visible success message. An explicit `null`
  still suppresses the message channel and consumer description references
  are retained. Paired desktop, phone RTL and German, Chinese and Arabic
  tests verify the channel. The accessibility text audit drops from two
  gaps to one and the localization audit drops from 25 to 24.
- The default popup name follows `DatePicker.js:pickerAccessibleName` and
  the English `DATEPICKER_POPOVER_ACCESSIBLE_NAME` resource. Named fields
  expose `Enter date for {0}` and unnamed fields expose `Enter date for`.
  The explicit `pickerLabel`, `texts.pickerLabel` and provider precedence
  are covered by the live tests. The three phone fixture pairs assert the
  name in both accessibility channels. This closes the remaining
  DatePicker accessibility text gap.
- Per the [owner decision](../../decisions.md#2026-11-30--update-six-retained-datepicker-phone-fingerprints),
  update the two stored fingerprints per phone case. Recomputing each new
  line with the previous name reproduced its exact old fingerprint. The
  retained mismatch identities, count and all other fingerprints matched.
  The six old and new hashes are in
  `.integration/P2a/date-picker-name-approved-baseline.log`.
- Pair the actual closed textboxes for the empty and populated fixtures on
  desktop and phone in LTR and RTL. Both sides receive the same explicit
  name and description reference. The paired textbox trees match, including
  the resolved description and reference target. The DOM value and example
  also match. Use `date-picker-*-closed-tree.json` in the Playwright output
  to inspect the input and opener independently. Pointer activation opens
  the same named dialog on both sides.
- In the whole-fixture comparison, give the ordinary empty and populated
  SAP fixtures the same `Date` label as Petalo. `DatePickerInputTemplate.js`
  nests the real textbox inside `DateTimeInput`. Apply the existing exact
  form-host and wrapper checks to pair that textbox in LTR and RTL.
  `DatePicker.js:_iconMode` and `Icon.js:effectiveAriaHidden` make the SAP
  desktop icon decorative. Its two unnamed, focus-only shells stay in the
  raw capture. The live test checks the icon mode, `aria-hidden` on its SVG
  and pointer activation. Petalo's named `Open Picker` button still appears
  in both comparison channels with its existing fingerprints.
- The complete six-matrix capture retired 68 comparison records: 16 for
  the empty field and 18 for the populated field in each direction. The
  two opener records per case remain, and all 16,798 retained records have
  the same identity, owner and fingerprint. The before/after checks are in
  `.integration/P2a/date-picker-closed-matrix-pruned-check.log`.
- Pair the complete read-only fixture. `DatePickerInputTemplate.js` omits
  the opener when `readonly`. The fixture uses the same `Date` name on both
  sides and unwraps the exact unnamed form and layout hosts. The actual
  textbox remains focusable and exposes `readonly: true`. Ordinary typing
  leaves the date intact on both implementations. The six-matrix capture
  found 23 stale comparison records per direction and verified every
  retained fingerprint. See `.integration/P2a/date-picker-readonly-pruned-check.log`.
- Pair the disabled textboxes directly with the same accessible name and
  description reference. Both expose `disabled: true`, refuse focus and
  have no accessible `Open Picker` button. SAP's whole-fixture capture
  still contains two unnamed icon shells with `disabled: true` and
  `focusable: true`. The existing focus-shell guard rejects that state
  combination, so the whole-fixture baseline still records those nodes.
- A separate read-only shortcut probe found that PageUp changes the date
  on both implementations. F4 opens a SAP dialog while Petalo keeps it
  closed. `DatePicker.js:_onkeydown` handles these keys without a read-only
  check on the SAP side. The closed-state capture and the typing test keep
  those shortcut differences outside their assertions. See
  `.integration/P2a/date-picker-readonly-shortcuts.json`.
- Port `DateTimeInput.js:ariaValueStateHiddenText` and
  `Input.js:valueStateTypeMappings` for the DatePicker description. The
  error, warning and information prefixes are component-overridable and
  resolve from the SAP locale pack by default. The field retains the prefix
  while open. A closed desktop field adds its default or custom message,
  while a closed touch field adds only a custom message. Success retains
  its type and an optional closed-field custom message. `null` suppresses
  both channels. The visible hint and calendar header use the plain
  message. `PickerField` builds the separate description only when opted in
  by DatePicker and retains consumer description references and direct
  description text. A DOM-text observation also covers live changes to a
  custom React message without rendering it a second time in the
  description. The shared device helper follows `Device.js:isDesktop` for
  Windows touch devices. Verified three inherited text keys and reduced the
  DatePicker localization gap count from 24 to 21.

## Verification

First checkpoint: generate, typecheck, Registry and Storybook build passed. The two scoped
behavior and desktop/phone visual runs passed 60 tests. The complete tree
matrix and audit checks passed 124 tests. The two scoped Storybook runs
passed 164 tests. Smoke passed 13 main and 35 Storybook tests. All finished
with zero failures, flakes, skips and retries.

Popup checkpoint: generate, typecheck, Registry and Storybook build passed.
The live name and phone title checks passed 7 tests. The scoped tree and
audit checks passed 121 tests. The two scoped Storybook runs passed 164 tests.
The first regression run passed 129 tests and failed one repeat of the SAP
placeholder case. The test now waits for `DatePicker.js:_onInputChange` to
commit each edit on blur and checks the committed native value before the
next interaction. The isolated check passed six repeats without retries.

After the test fix, the two scoped behavior and desktop/phone visual runs
passed 130 tests. Smoke passed 13 main and 35 Storybook tests. The final
scoped runs had zero failures, flakes, skips and retries.

Popup behavior follow-up: generate, typecheck, Registry and Storybook
build passed. The new message checks initially used DOM text on the SAP
header and missed slotted content. Reading the composed accessibility
banner verified all three checks. The paired focus and message tests
passed 4, the two scoped behavior and visual runs passed 90, the scoped
tree and audit tests passed 9, the two scoped Storybook runs passed 164,
and smoke passed 13 main and 35 Storybook tests. Final runs had zero
failures, flakes, skips and retries.

Phone dialog capture follow-up: generate, typecheck and Registry build
passed. Two runs of the phone matrix and normalizer passed 136 tests.
Smoke passed 13 main and 35 Storybook tests. Both repeats produced the
three paired dialog files with 57, 73 and 57 raw difference lines for
the ordinary, negative and unnamed cases respectively. Final runs had
zero failures, flakes, skips and retries.

Success description follow-up: generate, typecheck, Registry and Storybook
build passed. The paired success tests reproduced Petalo's incorrect default
description, then passed after the fix. The first scoped regression had
one SAP empty-placeholder failure because Backspace left the old value.
The test now waits for the inner field's focused render and checks the
whole selection before sending the key. Final scoped runs passed 96
behavior and visual tests, 9 tree and audit tests, 164 Storybook tests,
and 48 smoke tests. There were zero failures, flakes, skips and retries.

Approved popup name follow-up: generate, typecheck, Registry and Storybook
build passed. The first capture passed the four live name tests and showed
exactly two changed fingerprints in each of the three phone whole-page
cases. After the approved update, the two scoped runs passed 98 behavior
and visual tests, the tree and audit run passed 9 tests, the two scoped
Storybook runs passed 164 tests, and smoke passed 13 main and 35 Storybook
tests. Final runs had zero failures, flakes, skips and retries.

Closed input follow-up: generate, typecheck, Registry and Storybook build
passed. The focused run passed four tests after using a visually hidden
description target in the new pairing fixture. The final two scoped runs
passed 106 behavior and visual tests and produced 16 matching textbox
reports. Tree and audit passed 9 tests, the two scoped Storybook runs
passed 164, and smoke passed 13 main and 35 Storybook tests. Final runs
had zero failures, flakes, skips and retries. The existing tree and audit
baselines matched. Full main and Storybook runs remain part of P2a
acceptance. CI pushes used: zero.

Whole-fixture pairing follow-up: generate, typecheck, Registry and Storybook
build passed. The first full capture covered 1,295 cases in six matrices.
The two desktop matrix tests flagged only the 68 stale records described
above. After pruning them, the full matrix and audit run passed 124 tests.
The direct pairing passed 4 tests, the two scoped behavior and visual runs
passed 106, the two scoped Storybook runs passed 164, and smoke passed 13
main and 35 Storybook tests. The final runs had zero failures, flakes,
skips and retries. Full main and Storybook runs and CI pushes used for this
follow-up: zero.

Read-only and disabled follow-up: generate, typecheck, Registry and
Storybook build passed. The focused run passed 5 checks, including the
paired disabled/read-only tests and the live state and shortcut probes.
The full 1,295-case matrix run passed 50 checks and flagged only the 46
stale read-only records in its two desktop checks. After pruning, those
two checks passed with the DatePicker filter, and the complete capture
matched all 16,752 retained records. The two scoped behavior and visual
runs passed 110 tests, the two scoped Storybook runs passed 164, and smoke
passed 13 main and 35 Storybook tests. Final runs had zero failures,
flakes, skips and retries. Full main and Storybook runs and CI pushes
used for this follow-up: zero.

Value-state description follow-up: generate, typecheck and Registry build
passed. The first focused run passed 10 checks and failed the SAP phone
custom-message assertion because the header projects its text through a
slot. The composed accessibility snapshot showed the expected text. With
the slot-aware assertion, all 11 focused checks passed, including English
defaults and overrides, phone RTL, and the German, Chinese and Arabic
description targets. The complete matrix and audit passed 124 checks,
covering 1,295 fixtures and all 16,752 retained tree fingerprints. Final
focused and matrix runs had zero failures, flakes, skips and retries.

The isolated `review-p2-p2a-state` worktree combined this patch with P2
`4dfac5f` and preserved both approved fingerprint decisions. Generate,
typecheck and Registry build passed. Two scoped runs across DatePicker,
DateRangePicker, DateTimePicker and TimePicker passed 278 behavior and
pixel tests. The PickerField and phone tree checks passed 60. The two
scoped DatePicker and PickerField Storybook runs passed 272. Smoke passed
13 main and 35 Storybook tests, and the Storybook build. All joint runs
had zero failures, flakes, skips and retries. The summaries are in
`.integration/P2a/date-picker-state-joint-*.log`. Full main and Storybook
runs and CI pushes used for this follow-up: zero.

## Closed value-state matrix comparison

The four closed value-state fixtures render the real default description
and use the same `Date` input name in Petalo and the pinned SAP reference. `PickerField`
places the offscreen description immediately after its textbox so the
description is read before the opener. The exact wrapper normalization
preserves the description text and relation, the date, the `invalid` state
and the opener. Direct desktop tests cover pointer activation and F4.

The 1,295-case capture shows identical input and description nodes in both
channels for all eight cases. The sole remaining difference is Petalo's
named desktop `Open Picker` button. Its current node contents are identical
to the previous capture in both channels. After matching the adjacent
description, the button is at `/snapshot/2` and `/ax/0/children/2`.
The baseline removes exactly 186 old P2a records and replaces
the opener differences with those 16 `extra-node` identities. All 16,566
retained identities, fingerprints and their relative order match. DatePicker moved from
434 to 264 records. Exact hashes are in
`.integration/P2a/date-picker-state-matrix-pair-verified-delta.log`.

The [owner approved this exact Rule 9 replacement](../../decisions.md#2026-11-30--replace-closed-datepicker-state-comparison-records).
The isolated `review-p2a-closed-state-matrix` candidate also tested the
previously approved P2 TimePicker change. The P2a baseline uses its own
TimePicker fingerprint. The reviewed patch and verification logs are in
`.integration/P2a/date-picker-state-matrix-pair-*`.

Generate, typecheck and Registry build passed. The complete matrix and
audit with the old baseline passed 122 checks and flagged only the two
desktop ratchet checks. Rechecking all 1,295 captures against the P2a-only
proposal found no unmatched records. The combined candidate passed 304
checks in two scoped runs across the four pickers, including DatePicker
desktop and phone pixels, 49 DatePicker desktop and phone matrix checks,
272 scoped Storybook checks, and 13 main and 35 Storybook smoke checks.
The scoped regressions had zero failures, flakes, skips and retries. Full
main and Storybook runs and CI pushes: zero.

On `codex/P2a`, the approved patch passed generate, typecheck and Registry
build. A fresh run of the full accessibility matrix, both audits and the
DatePicker behavior, desktop and phone visual specs passed 176 checks
with zero failures, flakes, skips and retries. All 1,295 captured cases
matched the 16,582 baseline records and their fingerprints. The exact
baseline diff preserved all 16,566 retained records in their original order.

## Disabled DatePicker interaction

The LTR and RTL regression tabs forward and backward between controls
around the disabled picker. A real pointer click at the icon's center
leaves the dialog closed on both sides. The disabled input keeps its
date. `DatePicker.css.js` and `Input.css.js` set `pointer-events: none`
on the SAP disabled hosts.

SAP's two icon hosts accept the browser's programmatic focus method.
`InputTemplate.js` assigns `tabindex=-1` to `.ui5-input-icon-root`, and
`DatePickerInputTemplate.js` gives the slotted icon the same attribute.
The browser can focus each host individually. Enter and Space leave the
picker closed. Pressing F4 from either host opens a visible SAP calendar
through `DatePicker.js:_onkeydown`. Petalo retains focus on the preceding
control when the same programmatic focus call targets its disabled icon
hosts. The related read-only shortcut probe is documented above.

The first exploratory capture queried the hidden Petalo icon as an AX
root, which Chromium omitted. Capturing the whole fixture and testing
focus against the DOM produced both LTR and RTL reports. The checked-in
interaction test passed alongside the disabled and read-only textbox
checks, 4 passes with zero failures, flakes or skips. The probe evidence
is in `.integration/P2a/date-picker-disabled-interaction-{ltr,rtl}.json`.

The whole-fixture comparison uses the `Date` name on both disabled
textboxes. The existing form
host check unwraps the duplicate disabled metadata on the UI5 form host
and retains the real textbox's `disabled` state. Both named textbox
captures match in LTR and RTL. The only residual comparison line in each
direction is the same SAP subtree with the two programmatically focusable
disabled icon hosts. Its serialized contents match the old record
exactly. The path moves from `/ax/0/children/0/children/0/children/1` to
`/ax/0/children/1` after matching the textbox.

The [approved Rule 9 replacement](../../decisions.md#2026-12-01--replace-disabled-datepicker-comparison-records)
removes 46 old P2a records and records
the same disabled subtree at its new comparison path once per direction.
All 16,536 retained records keep their order and fingerprints. The
DatePicker count dropped from 264 to 220. The reviewed fixture patch and
baseline are in `.integration/P2a/date-picker-disabled-*`.

The candidate passed generate, typecheck and Registry build. Its complete
capture ran all six matrices and both audits. The old baseline flagged only
the two expected desktop checks, and replaying all 1,295 cases against the
proposal matched every record. Two live scoped runs passed 128 matrix,
interaction and visual tests. Two scoped Storybook runs passed 164 and
smoke passed 13 main plus 35 Storybook checks. The final runs had zero
failures, flakes, skips and retries. Full main and Storybook runs and CI
pushes for this follow-up: zero.

The approved fixtures and baseline passed generate, typecheck and
Registry build on `codex/P2a`. The fresh six-matrix capture, both audits,
DatePicker behavior and both visual specs passed 178 checks with zero
failures, flakes, skips and retries. All 1,295 captured cases matched the
16,538 baseline records and their fingerprints.

## Desktop DatePicker popup focus and modality

Paired live captures covered the populated and negative cases in LTR and
RTL. The desktop dialog name and selected calendar day match. Tab and
Shift+Tab wrap within the calendar on both sides. The first background
button click both invokes the outside action and dismisses the popup.
Programmatic focus can move to the outside button on both sides. Petalo
dismisses the popup on that focus change, while the SAP popup stays open.

`Popover.js:isModal` returns the `modal` property, which is false for the
SAP desktop picker. `Popup.js:_ariaModal` returns `true` for the dialog
role, and `PopupTemplate.js` exposes it even in this non-modal case.
Preserve Petalo's non-modal declaration to reflect the reachable
background. The live regression checks both reported values and actions.
The four pairs are in `.integration/P2a/desktop-*-modality.json`.

An initial combined test intermittently could not reopen the SAP desktop
popup with F4 immediately after an outside click. Waiting for `open=false`
alone did not resolve the RTL runs. The tests now exercise outside click
and programmatic focus in independent fixtures. Both directions and the
disabled interaction checks passed 12 tests over two runs with zero
failures, flakes, skips and retries. Typecheck also passed.

## DatePicker phone dialog regions

DatePicker adds named Header, Content and Footer regions to the
existing phone dialog containers. `DialogTemplate.js`, `PopupTemplate.js`
and `Dialog.js` determine the structure and SAP text keys. DatePicker
provides the names through `texts.phoneHeaderRegion`,
`texts.phoneContentRegion` and `texts.phoneFooterRegion`. Shared
`PickerField` and `ResponsivePopover` forward and render the optional names.

The paired live tests check English, German, Simplified Chinese and Arabic
RTL. A Petalo test checks consumer overrides. These checks verify the title
in Header, the date grid and negative message in Content, and Cancel in
Footer. SAP starts on Previous Month and Petalo starts on the active day.
Both support focusing a day and cancelling with the original value
intact. The [initial focus change](#datepicker-phone-initial-focus)
aligns the opening focus with SAP.

The whole-page comparison pairs the Petalo dialog with the leading SAP
alert, so it stores differences that include the changed region wrappers.
The direct dialog captures check the actual semantics on both sides.
All 42 other phone cases have identical captured trees and differences.
Removing only the new roles and names during a temporary replay restores
all original fingerprints in the three DatePicker cases.

The [approved update](../../decisions.md#2026-12-01--update-retained-datepicker-phone-region-fingerprints)
covers `date-picker-phone`, `date-picker-phone-negative`
and `date-picker-phone-default-title` in Phone LTR. Per case it removes
four stale records at `/snapshot/0/children/4` through `/7` and refreshes
five retained fingerprints at `/ax/0/children/0` and
`/snapshot/0/children/0` through `/3`. This removes 12 stale records,
refreshes 15 fingerprints and adds zero identities. The DatePicker tree
count dropped from 220 to 208 and the localization gap count from 21
to 18. The source patch, baseline patch and capture logs are under
`.integration/P2a/date-picker-phone-regions-*`.

Generate, typecheck and Registry build passed. The six tree matrices and
both audits passed 124 checks, with all 1,295 cases and all 16,526
fingerprints matched against the proposal. The two scoped interaction and
pixel runs passed 138 checks. The two scoped Storybook runs passed 266.
Smoke passed 13 main and 35 Storybook checks. The isolated run with P2's
phone keyboard changes passed 112 tests, including all 45 phone cases,
and preserves the approved TimePicker fingerprint. An additional 277
phone popup, ResponsivePopover and popup tab tests passed in that
worktree. All runs in this paragraph had zero failures, flakes, skips and
retries. Full main runs, full Storybook runs and CI pushes for this
follow-up were zero.

The approved implementation and baseline passed generate, typecheck,
Registry build and plan validation on `codex/P2a`. The fresh run passed
186 tree, audit, interaction and visual checks with zero failures,
flakes, skips or retries. All 1,295 captured cases matched the 16,526
baseline records and fingerprints.

## DatePicker phone initial focus

DatePicker focuses the phone dialog's first available control
and keeps Calendar's day autofocus on desktop. The UI5 phone
Dialog cannot resolve `DateComponentBase.js:initialFocusId` across the
picker's shadow roots. `Popup.js:applyFocus` then uses the first
focusable control. DatePicker opts in through the shared `PickerField`.
The focus pass includes links supplied in a custom validation message.

Paired tests verify icon activation in English, German, Simplified
Chinese and Arabic RTL, and keyboard activation with F4 or Alt+Down in
LTR and RTL. The first calendar control is Previous Month when available and
the month chooser when the lower date bound disables Previous Month.
Shift+Tab and Tab wrap between the first control and Cancel. Activating
Cancel moves focus out of the dialog, leaves the input blurred on phone,
and preserves the input value.

The complete 45-case phone capture flags only one retained record in
each of `date-picker-phone`, `date-picker-phone-negative` and
`date-picker-phone-default-title`. The three `extra-node` fingerprints
at `/ax/0/children/0` move the `focused` property from the active day to
Previous Month inside the existing dialog subtree. The old baseline
passes again in a temporary replay that focuses just the old day cell.
All snapshots and all 42 other phone cases have identical captured
trees and differences. The [approved update](../../decisions.md#2026-12-01--update-retained-datepicker-phone-focus-fingerprints)
refreshes those three fingerprints with zero record additions or
removals. The source patch, baseline
patch and evidence are under `.integration/P2a/date-picker-phone-focus-*`.

The final candidate passed typecheck, Registry build, and 130 scoped
interaction and visual tests over two runs. It passed 47 phone checks
with all 45 captured cases and 843 phone fingerprints matching the
proposal. The two scoped Storybook runs passed 266 checks and smoke
passed 48. The final P2 joint candidate passed 108 DatePicker, PickerField
and phone tree tests, plus 124 checks across six tree matrices and both
audits. All 1,295 joint captures matched 16,526 baseline fingerprints.
The earlier joint phone popup consumer run passed 249 checks. These
runs had zero failures, flakes, skips and retries. Full main runs,
full Storybook runs and CI pushes for this follow-up were zero.

The approved change passed generate, typecheck, Registry build and plan
validation on `codex/P2a`. The fresh run passed 112 phone tree,
interaction and visual checks with zero failures, flakes or skips.
All 45 captured phone cases and 843 fingerprints matched the reviewed
candidate.

## DatePicker desktop validation header

`DatePickerPopoverTemplate.js:valueStateTextHeader` places the value
state in the desktop popover's header slot. `PopoverTemplate.js:beforeContent`
renders a native `header`, which Chromium exposes as a banner inside the
dialog. The test page with an application banner recorded duplicate and
non-unique banner violations (`landmark-no-duplicate-banner` and
`landmark-unique`) in UI5 and in an initial Petalo port of that markup.
Using UI5's `section[role="dialog"]` host also reproduced both violations.

DatePicker uses a native `header` with `role="group"` inside its
desktop popup so its validation text and consumer links stay together
and the application keeps one banner. DatePicker opts in through shared
`PickerField` and `PickerPopoverBody`. The shared phone surface still
places validation text in the Content region.

The paired live tests cover negative, critical and information messages
in LTR and RTL, the success state's absent header, and a consumer link
inside a negative message. The link keeps its name and destination,
the selected day receives opening focus, and Escape restores the
input's focus and value. The application-banner check reproduces the
two landmark violations in the pinned SAP reference and passes in Petalo.
The direct comparison preserves and checks the dialog's message and link
while asserting each side's observed role.
The SAP link's composed tree is under the banner, while the link host
is in the fixture's light DOM. The live test checks both locations.

The full Web Components capture covers 1,062 cases. Only
`date-picker-popover-negative` changes in LTR and RTL. The React pixel
fixture compares its pinned content to SAP's dialog, so its snapshot
still has a difference at `/snapshot/0/role` when the message moves
from text to group. The AX data matches the old reference root's
group role, resolving both old `/ax/0/role` differences. In each
direction the [approved update](../../decisions.md#2026-12-01--group-the-datepicker-desktop-validation-header)
refreshes one retained fingerprint and deletes
one stale record. It adds no identities. A replay with the original
plain container restores the former trees and fingerprints.
The source patch, baseline patch and logs are under
`.integration/P2a/date-picker-desktop-header-*`.

The candidate passed generate, typecheck, Registry build and plan
validation. Two scoped tree, interaction and pixel runs passed 142
checks. Two scoped Storybook runs passed 266, and smoke passed 48.
The joint P2 candidate passed 254 picker and phone consumer checks
and 124 checks across six tree matrices and both audits. All 1,295 joint
captures match the 16,524 baseline fingerprints. These final runs had
zero failures, flakes, skips and retries. Full main runs, full
Storybook runs and CI pushes for this follow-up were zero.

The approved change passed generate, typecheck, Registry build and plan
validation on `codex/P2a`. The fresh run passed 63 DatePicker tree,
interaction and desktop visual checks with zero failures, flakes or
skips. All 20 desktop cases and 154 fingerprints matched the reviewed
capture.

## DatePicker calendar icon

`DatePicker.js:_iconMode` makes the desktop icon decorative and keeps the
touch icon interactive. `Icon.js:effectiveAriaHidden` hides the desktop
SVG from the accessibility tree. DatePicker opts into that desktop
semantics in shared `PickerField`. The desktop icon keeps its pointer
action and Open/Close Picker tooltips. Tab reaches the date input and
continues to the next control. F4 or Alt+Down on the input opens the
calendar. The selected date takes focus and Escape restores the input.
These behaviors were verified against the actual SAP field in LTR and RTL.

The native desktop wrapper has `tabindex=-1` and can receive scripted
focus. The source probe observed F4 opening from that shell and Enter
and Space leaving the popup closed. Petalo's desktop keyboard target
is the date input.
The existing comparison checks the exact two unnamed native focus-only
shells. The first direct desktop capture tried to bind Chromium AX to
Petalo's hidden icon. The paired test now checks the icon's empty
semantic snapshot and captures its containing field.

Touch phone and tablet still expose a named icon. The iPad Mini probe
and regression check its name and pointer action. The SAP tablet shell
accepts scripted focus. Phone opener focus is tracked in the P2 checkpoint.
The tablet wrapper's scripted focus remains a separate difference. The
joint P2 review candidate verifies phone Enter, Space, modified keys, Tab
and focus pixels for the installed source and preserves P2's approved
TimePicker fingerprint. The 280 joint checks include the phone tree,
PickerField, DatePicker, phone popups, and the Toolbar consumer.

The complete six-matrix capture checked all 1,295 cases against the
previous baseline. Only the expected two desktop tests flagged stale
opener records. All six enabled closed DatePicker states matched on
both sides in LTR and RTL. The owning prune deletes 24 P2a records
and retains every other identity, fingerprint and position. DatePicker
goes from 206 to 182 entries and the shared total goes from 16,524 to
16,500. The source patch, capture, probe and prune logs are under
`.integration/P2a/date-picker-opener-*`.

The combined desktop test sequence failed twice waiting for a popup
after exercising several actions on the same fixture. Each action now
starts with a fresh closed fixture and verifies the focus before opening
and after Escape. Three focused rounds passed 21 checks with zero
failures, flakes, skips and retries.

The branch passed generate, typecheck, Registry build, and plan
validation. Its six tree matrices and both audits passed 124 checks.
All 1,295 cases matched the 16,500 baseline fingerprints. The scoped
tree, interaction, pixel and Wizard Page consumer runs passed 156 checks
over two rounds. The scoped Storybook runs passed 266 checks and smoke
passed 48. The final runs had zero failures, flakes, skips and retries.
Full main runs, full Storybook runs and CI pushes were zero.

## DatePicker live desktop popup and selection announcements

The desktop popup tree cases now open the actual populated and negative
DatePickers with F4 in LTR and RTL. The old pixel fixture compared a bare
Calendar with the SAP popover shell. Its pixel coverage remains in
`tests/visual.spec.ts`. The live tree checks the dialog name, selected-day
focus, the native nonmodal setting and its reported modal attribute.
It checks the Petalo fallback focus target and the validation region
roles. The named allowances cover the exact focus guards and generic
wrappers, the known SAP modal and validation-header differences, and
the invalid shortcut from `CalendarHeaderTemplate.js`.

`DayPicker.js:_updateSelectedDates` and `InvisibleMessage.js:announce`
deliver “Selected” through the containing modal or document outlet.
On desktop, DatePicker now leaves that outlet connected when selection
closes the popup. On phone, the first hypothesis flushed the Calendar
update synchronously, but a mutation observer still saw the outlet
detached before delivery, including on Playwright’s default retry. The
second hypothesis commits the announcement and queues the phone close
as a microtask. The follow-up runs specify zero retries. The paired regression sees
the announcement while the phone modal outlet is connected on both
sides. Desktop regressions cover keyboard selection in LTR and pointer
selection in RTL. The phone and desktop regressions and the standalone
Calendar announcement checks passed 13 tests with no failures or flakes.

The complete capture includes 1,295 cases in all six matrices. The only
old-baseline failures were 64 stale records in each Web Components
direction, all from the two real popup cases. The P2a prune removes
exactly these 128 records, moves DatePicker from 182 to 54 entries and
leaves the other 16,372 entries and fingerprints intact. The comparison
replays cleanly against the pruned baseline.

The localization audit confirms 17 inherited keys are unreachable in
DatePicker. The custom value-state link is slotted into DateTimeInput,
whose DOM query for interactive shortcut targets returns no links. The
paired native probe found no shortcut hint and no focus move for
Ctrl+Alt+F8. DatePicker's only localization gap is the recorded
absent feature `DatePicker.showClearIcon` (`INPUT_CLEAR_ICON_ACC_NAME`).
The accessibility audit remains at zero gaps. The registry item declares
the direct `react-dom` import. Shared edits cover the Calendar
announcement hook, the desktop tree matrix's fixture pairing, and the
owning audit tooling. Source patches, captures, the delta proof and
verification logs are under `.integration/P2a/date-picker-popup-announcement/`.

The primary branch passed generation, typecheck, Registry build, plan
validation and the accessibility audit ratchet. Two scoped main runs
passed 492 checks, including desktop and phone pixels and picker
consumers. Two scoped Storybook runs passed 278 checks. Smoke passed
13 main and 35 Storybook checks, with the docs console check clean.
These final runs had zero failures, flakes or skips. The main and
Storybook scoped runs specified zero retries. Full main runs, full
Storybook runs and CI pushes were zero for this checkpoint.

## Approved disabled DatePicker exception and scope split

The [owner exception](../../decisions.md#2026-12-01--keep-disabled-datepicker-closed-on-f4)
applies only to the two unnamed native icon hosts in the disabled desktop case.
The comparer verifies the exact two-node AX subtree, including both disabled
and focusable states, before removing it from the comparison. It still compares
the disabled textbox and retains the raw native capture. The paired regression
checks Tab, pointer, script focus and the F4 behavior on both sides in LTR and RTL.
No runtime component changes were needed.

The initial six-matrix run flagged exactly the two stale disabled records.
The separate phone fixture inventory needed explicit free preview ports after the
default port returned a page without the fixture runtime. The complete capture and
replay verify all 1,295 cases and all 16,370 remaining identities and fingerprints.
P2a has 52 tree records after the authorized prune.

The scope split retags 441 DateRangePicker and 566 DateTimePicker entries as
P2a2. It preserves all 1,007 fingerprints, both components' audit counts and
the other 15,365 tree records before the disabled prune. The localization audit
and its owner test track both cards. P2a2 starts after P2a merges. Both cards
must merge before H6 because H6 changes all three date pickers.

Typecheck, Registry build, both audit checks and plan validation passed.
Two repeat-scoped runs passed 32 desktop tree, disabled interaction and
pixel checks with zero failures, flakes, skips or retries. Full main and
Storybook suite runs and CI pushes were zero for these two approvals.
Logs are under `.integration/P2a/split-disabled/`.

## DatePicker phone tree closeout

The three phone fixtures now pair the live modal roots exposed by
`ResponsivePopoverTemplate.js`. SAP's whole-page snapshot starts
with an idle global alert while Petalo's starts with the dialog.
Positional comparison of those roots produced the remaining 52 records.

The test saves both unmodified body trees and checks the surrounding
controls separately. SAP exposes the covered textbox and Close Picker
button along with two idle global alerts. The test checks their names,
value, states, description relation and live attributes. Petalo's modal
hides the background from the accessibility tree. The backing DOM checks
the name, value, popup role, validation description and Close Picker
button. Both sides verify the dialog name, modal state and initial focus
on Previous Month.

The modal comparison retains Header, Content, Footer, validation text,
Calendar, Cancel and the assertive selection outlet. The fixture
allowances verify the exact native focus guards, Cancel form and text
wrappers, negative-state icon wrapper and empty polite outlet before
normalization. `Popup.js:_registerInvisibleMessageRegion` allocates
the polite and assertive outlets. `DayPicker.js:_updateSelectedDates`
uses the assertive outlet, which the existing selection regression
observes while connected. The Calendar year shortcut correction checks
the same invalid `Shift + F4` value as the desktop case.
The comparer checks Radix's focus fallback and the native dialog's
absence of a root tabindex separately.

The fresh capture covered all 1,295 cases and 16,318 retained
fingerprints. The only old-baseline failures were stale P2a records:
17 in the named case, 17 in the default title and 18 in negative.
The scoped prune removes all 52. Calendar and DatePicker now have
zero owning tree records and zero accessibility audit gaps.
The only localization gap is the documented absent SAP feature
`DatePicker.showClearIcon` (`INPUT_CLEAR_ICON_ACC_NAME`).
The full capture and repeat-scoped logs are under
`.integration/P2a/phone-closeout/` and `test-results/`.

## Final verification

- Generate, typecheck, Registry build, Storybook build and both audit ratchets passed.
- Two focused rounds passed 12 phone-dialog, selection announcement and disabled interaction checks.
- Full main passed 2,123 checks. Full Storybook passed 4,760 checks.
  Two scoped Calendar and DatePicker Storybook runs passed 278 checks.
  These runs had zero failures, flakes, skips and retries.
- Six matrices matched 16,318 retained fingerprints across 1,295 cases
  after the prune. Two additional AnalyticalTable RTL cases in the full
  run also had zero tree differences.
- Full main and full Storybook each ran once in this closeout. CI pushes
  were zero. The verification budget uses the full-suite fallback for
  shared files. The card and this note were left in place for reviewer archival.

## Integration verification

The reviewer role was carried out in the same project chat using a fresh
integration worktree based on local main at `a659290`. P2a at `d2e0e67`
supplies the reviewed source, tests and baselines. Integration adds the
archive moves, link repairs and the transition to P2a2 in the Backlog.

The separate joint rehearsal at `8303eb6` passed 260 phone and picker
tests and 124 tree and audit checks with P2's phone opener. The integration
candidate includes P2a only. It retained all unrelated baseline records
and fingerprints and transferred the 1,007 range and date-time picker
records to P2a2 as approved.

The integration candidate passed generate, typecheck, Registry build and
plan validation with zero errors. Tree, normalization, customization,
audit and Registry guidance checks passed 273 tests. Six matrices matched
16,318 fingerprints across 1,295 cases. Two scoped rounds passed 704 main
and 278 Storybook checks. Smoke passed 13 main and 35 Storybook checks.
All runs had zero failures, flakes or skips. This integration used no
additional full-suite runs or CI pushes. Local logs are under
`.integration/integrate-p2a/` in the reviewer worktree.

The [P2a2 card](../../tasks/done/P2a2-parity-range-datetime-pickers.md) owns
DateRangePicker and DateTimePicker. Both parity cards precede H6.
