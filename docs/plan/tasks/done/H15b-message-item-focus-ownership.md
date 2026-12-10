# H15b — Preserve MessageItem title-link focus ownership

Continue on `codex/H15` in the H15 author worktree from the frozen H15 implementation.
The budget allows two hypotheses per failing check, about two hours, and zero pushes. The [independent H15 return](../../returns/done/H15.md#independent-review-and-return) contains the exact candidate and evidence.

## Review findings

The fresh Registry consumer installs only `@petalo/message-item` and renders two linked rows. F2 and F7 move from the control row to its title link. Passing `data-li-selection=""` through MessageItem leaves the attribute on the second row, where both keys leave focus on the row despite the link remaining visible.

`registry/ui/message-item.tsx` permits this attribute in `protectRowProps`. `registry/ui/list.tsx` excludes descendants of `[data-li-selection]` in `tabbablesIn`, which both focus paths use. Reserve the selection marker at the MessageItem root and apply its existing development warning. Keep ordinary consumer data attributes available.

## Scope and acceptance

- Own `registry/ui/message-item.tsx` and the MessageItem portion of its existing behavioral and shared customization proofs. Use the paired MessageItem fixtures if they need a linked hostile case. Keep List implementation, public row and selection types, styling and default visual/AX parity.
- Verify the owned marker is absent and warns in development. Repeat F2 and F7 from a linked row, verify focus reaches the link and returns, and verify identity, consumer styling and ordinary data attributes survive. Include LTR and RTL. Rebuild the fresh consumer and repeat the hostile and control rows alongside the same-title, details callback and inactive-row checks.
- Pass scoped Tier 2 with zero failures and zero flakes and confirm the affected WCR accessibility pairs. Tick H15 and H15b in the completion commit.
