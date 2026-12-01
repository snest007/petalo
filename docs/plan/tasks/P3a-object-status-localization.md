# P3a — ObjectStatus OpenUI5 localization parity

The owner separated ObjectStatus from [P3](done/P3-parity-data.md) on 2026-12-01.
Run after the P3 implementation return and with E4 and E5 merged. Use a separate
worktree from current local main. Schedule P3a and other work on the P3 audit
rows serially. ObjectStatus keeps its existing `P3` ownership in the audits.

## Review findings

- OpenUI5 `sap.m.ObjectStatus.js` delegates the value-state name to
  `sap.ui.core.ValueStateSupport.js`. The installed German OpenUI5 bundle
  translates `VALUE_STATE_WARNING` as “Warnung liegt vor”. The pinned Web
  Components bundle uses “Warnung ausgegeben” for the same key.
  `scripts/build-i18n-packs.mjs` loads the OpenUI5 bundle first, leaving the
  Web Components value in the generated Petalo pack.
- The P3 paired probe also exposed English casing from the installed
  `sap.m/messagebundle_en.properties` for the icon name. Verify the owning
  locale bundle before recording the English default.
- The ObjectStatus localization baseline lists 26 gaps and marks four
  value-state keys implemented. The live comparison exposed a mismatch in
  one of those channels. Use the native source and paired tests to verify
  each reachable channel and document absent OpenUI5 features.

## Scope

- Address ObjectStatus using its owned UI, Registry item, styles, fixtures,
  demo, stories and specs. Preserve its existing native attributes, text
  overrides and keyboard contract.
- Allow changes to `scripts/build-i18n-packs.mjs` and
  `scripts/i18n-audit.mjs` for source-specific ObjectStatus keys. Keep existing
  raw-key behavior for Web Components and existing text providers. Use the
  installed OpenUI5 bundle for the ObjectStatus default translation when its
  source differs. Use the existing component text prop as the first override.
- Regenerate language packs in `registry/i18n/`. Update ObjectStatus rows
  only in the audit docs and baselines. Preserve existing record ownership
  and cite the native source for each documented deviation or absent feature.

## Acceptance

- A real OpenUI5 pairing verifies the ObjectStatus name, icon text, value
  state and active/inactive behavior in English, German, Simplified Chinese
  and Arabic. Cover RTL, keyboard activation and explicit text overrides.
- The generated German pack still gives existing Web Components consumers
  “Warnung ausgegeben” and gives ObjectStatus “Warnung liegt vor”.
  Existing language-pack entries retain their values. Verify deterministic
  generation and the existing provider interface.
- Pass the affected UI5 visual and accessibility checks, audit ratchets and
  the applicable verification tier in AGENTS.md. Record evidence in the
  P3a return. Start with the retained paired proof in the P3 worktree.
