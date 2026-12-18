# Decisions

Owner decisions that change a rule or how cards run. [AGENTS.md](../../AGENTS.md) holds the core rules and this file
records their rationale and dates, newest first. Record findings for individual cards in their Review findings sections.

## 2026-12-18 — Align DynamicPageTitle height and alignment with SAPUI5 1.154

The owner selected SAPUI5 1.154 (`@openui5/themelib_sap_horizon@1.154.0` `sap_horizon/DynamicPageTitle.less`) as the
height and vertical alignment baseline for `DynamicPageTitle` over `@ui5/webcomponents-fiori@2.28.1`'s
`DynamicPageTitle-parameters.css`. UI5 Web Components 2.28 sets a fixed `4rem` `content-box` `min-height` plus `0.5rem`
top and bottom padding (`81px` total) without vertically centering the heading, which leaves ~32px of dead whitespace
beneath single-line title bars without a subheading (such as expanded List Report `VariantManagement`).

`registry/styles/components/dynamic-page.css` now uses `min-height: var(--fiori-x-toolbar-height)` (`2.75rem` Cozy /
`2rem` Compact, yielding ~61px Cozy and ~49px Compact including padding) with `justify-content: center` and
`align-self: center` on `.fiori-dynamic-page-title__heading` (dropping UI5 WC's `0.3125rem` top-padding workaround in
`registry/ui/dynamic-page.tsx`). Against the pinned UI5 Web Components reference, the title height shifts the
Compact LTR border in High Contrast Black and High Contrast White. Only `expanded`, `footer` and `no-pin` in those
themes use 3% in `tests/visual.spec.ts`. The six cells differ by 2.106%–2.153%. The other 48 use 2%, and all cells
require exact size parity.

## 2026-12-14 — Ship tabular input suggestions as one Registry item

Orca item 43 uses one text field with an anchored table of suggestions. The field displays the chosen record name
and the app receives its business key. The assisted sample sets the display and keyboard behavior. The key/value
sample supplies the stable selection identity. The component is independent of the Value Help Dialog.

OpenUI5 1.154.0 is the local table and responsive pop-in oracle. UI5 Web Components merge
`42f99b4a8a17eeaaaf53891a9de64c98ca9b1d77` supplies the local announcement and popup relationship design.
Petalo reuses its installed Input and popup primitives. [P1df](tasks/done/P1df-input-table-suggest.md)

## 2026-12-14 — Use SAP Fiori catalog labels in Docs

Item 31 uses the SAP v1.154 catalog title that matches the control Petalo references. Registry metadata owns
the display title. Technical names stay available through the component route, install command, React API and search.
The Flexible Column Layout example has a distinct Registry name because the basic layout already owns
`@petalo/flexible-column-layout`. The legacy item resolves the canonical example as a shadcn dependency and
provides the original install path through a re-export. [E2a](tasks/done/E2a-fiori-docs-naming.md)

The review follow-up records historical titles explicitly. Exact aliases take precedence over ordinary text
search, and namespaced install queries match exact install names before offering prefixes. Homepage floorplan
labels read the same metadata as the directory. [E2ab](tasks/done/E2ab-fiori-docs-naming-return.md)

## 2026-12-10 — Finish the Issue #1 use cases before replying

The owner approved the message family for the form-footer workflow and a DynamicDateRange consumer example for the
complete calendar quarter. A named quarter option in the example meets the request through the published extension
point. The approved scope covers the 15 existing use cases through their actual Petalo APIs and retains the five
earlier deferrals as final dispositions for this round. See the [delivery cards](README.md#issue-1-delivery-and-release)
and [22-item ledger](issue-1-closeout.md) for ownership, restart conditions and public evidence. The coordinator
arranges one Issue reply after all 22 rows have their final evidence.

## 2026-12-10 — Schedule Orca work by dependencies and machine load

The owner approved overlapping independent work in Orca. The November 3 open-thread limit came from the host
used at the time. The [November 23 workflow](#2026-11-23--parallel-sessions-with-one-reviewer-runmd-integrationmd-rewritten)
kept implementation and review in isolated worktrees, and the [December serial workflow](#2026-12-01--advance-serial-cards-from-one-project-chat)
kept a project's next authorized step in the same chat. Both work patterns fit a coordinator that sizes a batch
around file ownership, real prerequisites and test load.

[RUN.md](RUN.md#coordinating-in-orca) records when to supervise or hand off and when evidence is needed before
starting a dependent Task. [INTEGRATION.md](INTEGRATION.md) ties review and publication to exact revisions.
Free ports address server conflicts. Staggering heavy checks also reduces contention on the same machine. The
[Wave P limit](README.md#wave-p--accessibility-and-localization-parity-backlog-ratchet) and the existing
[acceptance and retry rules](../../AGENTS.md#verification-budget) continue to apply.

## 2026-12-07 — Maintain the published component library on demand

The owner closed the Petalo UI component-library phase on the published December 7 revision
[`4ed6c114`](https://github.com/snest007/petalo/commit/4ed6c114aa49db0d7c78acc4f4d3452cb06e57ca). The release
passed all 12 CI jobs on the first run. Pages built and deployed it, and a fresh consumer installed 93 components
and rendered all 7 page templates. A separate consumer installed Select, built in strict TypeScript and selected an
option in the browser. [CI](https://github.com/snest007/petalo/actions/runs/47727593941) · [Pages and public installation](https://github.com/snest007/petalo/actions/runs/47727593988)

Future work starts with a concrete need in a consuming application, an explicit SAP compatibility requirement, or
evidence relevant to an open investigation. The [Backlog](README.md#status-updated-at-each-milestone) records
the triggers for P, X, S5 and E15. The owner deferred P1de. Use the saved [Input candidate and reproductions](returns/P1dd.md#independent-review-and-return)
if work resumes, and check the installed release separately before attributing candidate behavior to it.

Maintenance keeps the existing [verification budget](../../AGENTS.md#verification-budget). Check the changed
component and its actual consumers, including the affected keyboard paths, accessible names and announcements,
values, date and number formats, and right-to-left behavior. Shared changes and milestones use the broader checks
specified there. Keep the UI5 accessibility and localization baselines for regression checks. Prioritize historical
differences when they affect the reported use case.

## 2026-12-03 — Make a successful native reset the Input edit boundary

The owner approved these rules after the [P1dc independent review](returns/P1dc.md#independent-review-and-return):

- Escape uses the actual post-reset field value as its new revert point,
  including when focus stays in Input throughout the reset.
- When Clear is enabled, its visibility and Tab stop follow the live field
  value, including when Clear was hidden during reset and enabled again.
  An empty field has no Clear Tab stop.
- Reset emits only its reset notification. The first real edit after it, by
  typing or keyboard Clear, calls `onChange` and `onValueChange` exactly once
  each, including when the edit repeats the previous edit and ordinary React
  input tracking suppresses the change callback.

The ordinary Reset button cases passed in P1dc; independent composition probes
found that Clear, the confirmation value and edit callbacks could still carry
state across a reset. [P1dd](tasks/P1dd-input-reset-edit-boundary.md) covers the
three acceptance paths and is queued for separate scheduling.

## 2026-12-02 — Split the P1 parity work by component group

The owner approved closing P1 with SegmentedButton, Label, SplitButton and
ButtonBadge. P1b owns the focused NumericInput value-state popup. P1c–P1i
carry the remaining groups in the [Backlog ownership map](README.md#wave-p--accessibility-and-localization-parity-backlog-ratchet).
The move changes only ownership. Keep existing difference identities and
fingerprints and the localization gaps and implemented keys. The Button
probe transfers to P1c with its per-owner review and combined-candidate List
check. X1–X6 follow the new owners listed in the extension contract.

## 2026-12-02 — Start the List and Tree extension rollout

The owner scheduled [X12 List](tasks/done/X12-list-extension.md) followed by
[X13 Tree](tasks/done/X13-tree-extension.md) after P3b. P1 can advance against its
own files during this rollout. List uses Button for its detail action, so a
P1 Button change requires a List check on the latest integration candidate.
The [approved contract](../extension-contract.md) sets the tiers and
requires a consumer-backed reason for each additional content or layout API.

## 2026-12-01 — Split the remaining data parity work into P3b

The owner approved [P3b](tasks/done/P3b-parity-list-tree-tables-uploads.md) after P3
reached its size limit. P3 closes Timeline, ObjectNumber and ObjectIdentifier.
P3b takes List, Tree, Table, DataTable and UploadCollection with their existing
records and fingerprints. P3a remains the ObjectStatus follow-up.

## 2026-12-01 — Track ObjectStatus localization separately from P3

The owner selected [P3a](tasks/done/P3a-object-status-localization.md) after the paired
ObjectStatus probe exposed different German translations for the same OpenUI5 and
Web Components key. Resolve the shared generator behavior in P3a so the
ObjectStatus counterpart gets its own source text and existing Web Components
keep their translations. P3 and P3a share the current P3 audit ownership.

## 2026-12-01 — Advance serial cards from one project chat

The owner approved using one project chat to advance serial work and see progress. During P2a2, the run ended at the
DateRangePicker checkpoint. The owner had to prompt it to start DateTimePicker, the next step already listed in the
update. The serial workflow makes that checkpoint a progress update and gives each run an explicit delivery point.
P2a demonstrated review and integration from a separate worktree in the same chat. See the
[serial workflow](RUN.md#serial-work) and the [P2a integration record](returns/done/P2a.md#integration-verification).

## 2026-12-01 — Keep disabled DatePicker closed on F4

The owner approved an exact rule 9 exception for the two disabled icon
hosts in the Web Components LTR and RTL `date-picker-disabled` fixtures.
`InputTemplate.js` and `DatePickerInputTemplate.js` give those hosts
`tabindex=-1`. `DatePicker.js:_onkeydown` can open the calendar on F4
after script focus reaches either disabled host. Petalo keeps the field
closed. The comparer checks the complete excluded shape and retains the
textbox comparison. The paired interaction tests retain pointer, Tab
and script-focus coverage. This replaces the earlier baseline retention
decision for the two records.

## 2026-12-01 — Split range and date-time picker parity into P2a2

The owner approved moving DateRangePicker and DateTimePicker from P2a to
[P2a2](tasks/done/P2a2-parity-range-datetime-pickers.md) after P2a exceeded size L.
P2a retains Calendar and DatePicker. The two components transfer with all
1,007 existing tree records, audit counts and fingerprints. H6 still
follows parity for every picker it changes. Both cards must merge first.

## 2026-12-01 — Group the DatePicker desktop validation header

The owner approved a desktop validation header with `role="group"`.
`PopoverTemplate.js:beforeContent` renders the SAP header, which Chromium
exposes as a banner. A page with an application banner reproduces the
duplicate and non-unique banner violations. Group the validation
message inside the DatePicker dialog and keep its contents accessible.

The approval also covers one retained `/snapshot/0/role` fingerprint
update and one stale `/ax/0/role` deletion in
`date-picker-popover-negative` in each Web Components direction. No
records are added. See the [P2a evidence](returns/done/P2a.md#datepicker-desktop-validation-header).

## 2026-12-01 — Update retained DatePicker phone focus fingerprints

The owner approved three existing P2a fingerprint updates in Phone LTR.
The whole-page comparison stores the Petalo dialog as an `extra-node`
at `/ax/0/children/0` in `date-picker-phone`,
`date-picker-phone-negative` and `date-picker-phone-default-title`.
Each stored subtree moves the `focused` property from the active day
to Previous Month, matching SAP for these three fixtures. A replay that
focuses only the former day cell restores all three original fingerprints.
The update adds and removes zero records. See the
[P2a evidence](returns/done/P2a.md#datepicker-phone-initial-focus).

## 2026-12-01 — Update retained DatePicker phone region fingerprints

The owner approved refreshing 15 existing P2a records and removing 12
stale records in Phone LTR after DatePicker gained named Header, Content
and Footer regions. The whole-page tree pairs the Petalo dialog with the
leading SAP alert, so its stored differences include the region wrappers.
Direct captures compare the actual dialog regions, and a replay with only
the new roles and names removed restores every original fingerprint.
The approval covers `date-picker-phone`, `date-picker-phone-negative` and
`date-picker-phone-default-title`. In each case the refreshed paths are
`/ax/0/children/0` and `/snapshot/0/children/0` through `/3`. The stale
paths are `/snapshot/0/children/4` through `/7`. The update adds zero
identities. See the [P2a evidence](returns/done/P2a.md#datepicker-phone-dialog-regions).

## 2026-12-01 — Replace disabled DatePicker comparison records

The owner approved replacing 46 old P2a records with two `missing-node`
records in `date-picker-disabled`, one at `/ax/0/children/1` in each Web
Components direction. Each retains the same SAP subtree with both disabled,
programmatically focusable icon hosts. The exact replacement follows
matching the textbox. See the [P2a evidence](returns/done/P2a.md#disabled-datepicker-interaction).

## 2026-11-30 — Replace closed DatePicker state comparison records

The owner approved replacing 186 old P2a records with 16 `extra-node`
records for the same desktop `Open Picker` button. The matched textbox and
state description expose the button at its own position in both captures.
This exception covers `/snapshot/2` and `/ax/0/children/2` in
`date-picker-negative`, `date-picker-critical`, `date-picker-positive` and
`date-picker-information` in the Web Components LTR and RTL matrices. See
the [P2a evidence](returns/done/P2a.md#closed-value-state-matrix-comparison).

## 2026-11-30 — Update six retained DatePicker phone fingerprints

The owner approved updating six existing P2a records to ship the SAP default dialog name. The phone body
capture pairs the Petalo dialog with SAP's leading page alert and serializes the Petalo dialog in one AX
subtree. Both recorded differences carry the old name even though the actual dialog pair now matches.
The approval covers `/snapshot/0/name` and `/ax/0/children/0` in `date-picker-phone`,
`date-picker-phone-negative` and `date-picker-phone-default-title`. The body ratchet and direct dialog
name assertions run together. See the [P2a evidence](returns/done/P2a.md).

## 2026-11-25 — Preserve accessible controls in DynamicDateRange editors

The owner approved keeping the amount spinbutton, named step buttons, visible-label associations for
amount, unit and From/To, and the Date/Time switch name. The pinned UI5 editors expose an unnamed
amount textbox, icon hosts and unassociated labels. Apply rule 9 exact, source-backed comparisons
only in the matching [H9e](tasks/done/H9e-dynamic-date-range-parity.md) fixtures. Compare values, states,
text and unaffected nodes, and verify keyboard, focus and announcements in the open editors. Shared
picker production changes need separate review. The full Tier 2 gate still applies.

## 2026-11-23 — New-component cards may record structural accessibility-tree differences

See rule 9 and New-component accessibility acceptance in [AGENTS.md](../../AGENTS.md#definition-of-done-every-card).
**Why:** in wave H nearly every new-component card produced one or two follow-up cards (H1b, H2b, H2c, H7b, H9b, H9c),
and almost all of the remaining failures were the same kind: whether Chrome keeps or drops an unnamed layout wrapper
in the accessibility tree, or open-popup pixels on the shared reference page. Two fix attempts rarely settle these,
and they don't change what assistive technology announces. The build-out phase needs a card to end in one round.
**What still has to hold in the card:** behaviour, keyboard (LTR/RTL), axe, and every role, name, description, state,
text and relationship UI5 exposes. Only purely structural differences and open-popup pixel cells may be recorded, owned
by the component's P card, which removes them later (the baseline still only shrinks after that).
**Tooling:** E11 adds the command that records them and the check that both sides carry the same semantic content.

## 2026-11-23 — Register new components before acceptance

H8 needed a second card after inventory gaps surfaced late. Register new components in the same card before final
runs. E10 preflights the registrations before Playwright so an omission surfaces quickly.

## 2026-11-23 — Ports are the scripts' job, not the prompt's

**Why:** parallel card sessions on one machine collided on fixed ports (a leftover server on 4311 cost a full run), and
the a11y baseline only matched on the port it was recorded with. The baseline fingerprint is now port-independent;
E11 makes the test scripts pick free ports themselves, so prompts and AGENTS.md don't carry a port table.

## 2026-11-23 — Review findings live in the card, not in the prompt

**Why:** findings pasted into prompts were lost when a session ended and made prompts long. The reviewer writes them
into the follow-up card's "Review findings" section on main; the card session merges main and reads them there. The
prompt to continue a card is one line (see RUN.md).

## 2026-11-23 — Parallel sessions with one reviewer (RUN.md, INTEGRATION.md rewritten)

**Why:** the owner runs one agent session per card plus one orchestrating/reviewing session (Claude or Codex,
interchangeably). The earlier "one session spawns sub-agents" orchestration was retired. RUN.md and INTEGRATION.md
describe the current flow and are agent-neutral. Keep the main checkout separate because an earlier card left an
uncommitted draft and stray branch there.

## 2026-11-20 — Build out components first; CI is a reminder; tiered verification

New components (wave H) come before polish (P, X, S5) while the library is young. Users run Windows and macOS,
and the owner and agents develop on macOS. Linux CI supplies a second platform with keyboard behaviour closer
to Windows. E8 set up tier 1 for the working loop, tier 2 for card acceptance and tier 3 for milestones.
[INTEGRATION.md](INTEGRATION.md#6-milestone-and-publishing) holds the CI and publishing rules.

## 2026-11-18 — Browsers stay out of the owner's way

The owner works on the same machine. Visible windows interrupt their work by appearing in front, taking focus
or staying open. Playwright and probes run headless, and manual reviews use a background browser.
Screenshots, traces and error contexts provide evidence without taking focus.

## 2026-11-17 — Extensibility is a library contract

The owner approved the [extension contract](../extension-contract.md) through X0. The same day, parity and
documentation cards (E4, E5, P1–P6 including P2a, and S story cards) received an exception from full T1 until
the X rollout after the owning P card.

## 2026-11-02 — Calendars stay Gregorian-only

Wave F recorded the Gregorian-only decision in the README and backlog when it added the OpenUI5 reference harness.
Calendar and date pickers still follow the rest of the localization rules.
