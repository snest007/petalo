# H16b — Restore MessageView modal announcements and Docs headings

Continue on `codex/H16` in the H16 author worktree after merging local `main`. The
[independent return](../../returns/done/H16b.md) records the frozen revision and reproductions. Budget two local hypotheses
per failing check, about two hours and zero pushes. This follow-up owns the View's live-region placement, the live
Docs examples, and focused evidence for those paths.

## Review findings

1. A native `<dialog>` opened with `showModal()` exposes its implicit dialog role. Opening a MessageView detail
   appends the polite announcement to `body`, outside the modal accessibility tree. Adding an explicit role on
   the same host routes the announcement inside the dialog. The View's `closest()` lookup only checks role attributes.
   Compare the pinned `InvisibleMessage.js:registerInvisibleMessageRegion` behavior inside active modals and keep
   the existing named-role host path.
2. On the live `/#/message-view` route, opening details in the primary example creates an H2 inside the H2
   `Example` section. Opening details in the headerless example creates an H2 inside the H3 `Customise` section.
   Both use the same hardwired level. The adjacent styled example already uses H4 under `Customise`. The three
   detail Storybook canvases correctly use H2 under their own H1.

## Acceptance

- In a fresh consumer that requests only `@petalo/message-view`, open a native `<dialog>` via `showModal()` with
  its implicit role and activate a row. Verify that Back takes focus and that the same active polite announcement
  is present in the dialog DOM and in its Chromium accessibility subtree. Exercise the role-based host as well.
  Keep the existing filtering, stable-ID Back focus, headerless return path, reduced motion and RTL behavior.
- Verify the actual Docs route interactive heading levels. Use H3 under `Example` and H4 under `Customise` while
  retaining H5 visual sizing. Keep default paired fixture semantics and Storybook's own heading outline.
- Add focused regressions for the affected paths. Recheck the owning audit evidence, WCR AX and 2% pixel parity.
  Follow H16's required builds and Tier 2, record the install and test evidence, and complete the H16 and H16b
  handoff for independent review before H17 composition.
