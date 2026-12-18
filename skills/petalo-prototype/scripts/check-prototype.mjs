#!/usr/bin/env node
// Static UX & SAP Fiori Guideline guardrail checker for Petalo prototypes.
// Zero dependencies; exits 1 on errors (or on warnings when --strict is passed).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, extname, join, relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const CODE_EXTS = new Set([".ts", ".tsx", ".js", ".jsx"])
const IGNORED_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "coverage"])
const IGNORED_PATH_PARTS = [
  /[/\\]components[/\\]ui[/\\]/,
  /[/\\]lib[/\\]fiori-/,
  /[/\\]styles[/\\]fiori[/\\]/,
]

const PALETTE = "white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d{2,3}"

const ERROR_RULES = [
  {
    id: "hardcoded-tailwind-color",
    pattern: new RegExp(`(?<![\\w-])(?:bg|text|border|ring|fill|stroke)-(?:${PALETTE})(?![\\w-])`),
    message: "Avoid Tailwind palette colors; use `--sap*` tokens or Horizon classes (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`).",
  },
  {
    id: "hardcoded-hex-color",
    pattern: /(?:className|style)\s*=\s*[^\n]*#[0-9a-fA-F]{3,8}\b/,
    ignore: /data:image\/svg\+xml/,
    message: "Avoid inline `#hex` colors in className/style; use `--sap*` semantic tokens so Dark/HCB/HCW themes work.",
  },
  {
    id: "tailwind-v4-length-var",
    pattern: /\btext-\(--sapFont[A-Za-z0-9_]*Size\)/,
    message: "Tailwind v4 parses `text-(--var)` as color; write `text-(length:--sapFontSize)` instead.",
  },
  {
    id: "tailwind-leading-normal",
    pattern: /(?<![\w-])leading-normal(?![\w-])/,
    message: "Use `leading-[normal]` instead of Tailwind's `leading-normal` (1.5) to match UI5 metrics.",
  },
  {
    id: "mouse-focus-ring",
    pattern: /(?<![\w-])focus:ring\b/,
    message: "Use keyboard-only `focus-visible:` or Petalo's built-in inset focus ring.",
  },
  {
    id: "hallucinated-icon-name",
    pattern: /<Icon\b[^>]*\bname\s*=/,
    message: "Petalo `Icon` takes `icon={iconData}` from `@/lib/fiori-icons`, not `name=\"...\"`.",
  },
  {
    id: "hallucinated-ui5-button-design",
    pattern: /<(?:Button|ToolbarButton)\b[^>]*\bdesign\s*=\s*["'](?:Emphasized|Transparent|Positive|Negative|Attention|Default)["']/,
    message: "Petalo `Button` uses lowercase `variant=\"emphasized\"` (not UI5 `design=\"Emphasized\"`).",
  },
  {
    id: "hallucinated-shadcn-button-variant",
    pattern: /<(?:Button|ToolbarButton)\b[^>]*\bvariant\s*=\s*["'](?:outline|ghost|destructive|secondary)["']/,
    message: "Petalo `Button` variants are `default | emphasized | transparent | positive | negative | attention`.",
  },
  {
    id: "hallucinated-value-state",
    pattern: /\bvalueState\s*=\s*["'](?:Error|Warning|Success|Information|None|Negative|Critical|Positive)["']/,
    message: "Petalo `ValueState` is lowercase: `none | negative | critical | positive | information`.",
  },
  {
    id: "hallucinated-use-toast",
    pattern: /\buseToast\s*\(/,
    message: "Petalo `Toast` is declarative (`<Toast open={...} onOpenChange={...}>`), not `useToast()`.",
  },
  {
    id: "hallucinated-dropdown-menu",
    pattern: /\bDropdownMenu\b/,
    message: "Petalo menus are named `Menu`, `MenuTrigger`, `MenuContent`, `MenuItem`.",
  },
  {
    id: "hallucinated-indication-zero",
    pattern: /\bindication0[1-9]\b/,
    message: "Petalo `ObjectStatus` states are `indication1`..`indication10` (no leading zero).",
  },
  {
    id: "placeholder-copy",
    pattern: /\blorem ipsum\b|\bItem\s+[1-9]\b|\bTest\s+User\b|\bSample\s+(?:Title|Text|Item)\b/i,
    message: "Replace placeholder copy with realistic domain data.",
  },
]

const WARN_RULES = [
  {
    id: "to-fixed-display",
    pattern: /\.toFixed\(\s*\d+\s*\)/,
    message: "Prefer `Intl.NumberFormat` or `@/lib/fiori-numbers` over `.toFixed()` for locale-aware numbers.",
  },
  {
    id: "physical-rtl-direction",
    pattern: /(?<![\w-])(?:pl|pr|ml|mr)-\d+|(?<![\w-])text-(?:left|right)(?![\w-])/,
    message: "Prefer logical spacing/alignment (`ps-*`, `pe-*`, `ms-*`, `me-*`, `text-start`, `text-end`) for RTL.",
  },
]

function lineNumberAt(content, index) {
  let line = 1
  for (let i = 0; i < index; i++) {
    if (content.charCodeAt(i) === 10) line++
  }
  return line
}

function collectFiles(target) {
  const full = resolve(target)
  const info = statSync(full)
  if (info.isFile()) return CODE_EXTS.has(extname(full)) ? [full] : []
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) walk(join(dir, entry.name))
      } else if (CODE_EXTS.has(extname(entry.name))) {
        const candidate = join(dir, entry.name)
        if (!IGNORED_PATH_PARTS.some((rx) => rx.test(candidate))) files.push(candidate)
      }
    }
  }
  walk(full)
  return files
}

export function scanFiles(targets) {
  const files = targets.flatMap(collectFiles)
  const findings = []
  for (const file of files) {
    const content = readFileSync(file, "utf8")
    const lines = content.split(/\r?\n/)
    let emphasizedCount = 0
    const hasAnalyticalTable = /<AnalyticalTable\b/.test(content)
    const isLaunchpadTileFile = content.includes("launchpad-app-tile")

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const trimmed = line.trim()
      if (trimmed.startsWith("//") || trimmed.startsWith("*")) continue
      if (/\bvariant\s*=\s*["']emphasized["']/.test(line)) emphasizedCount++

      for (const rule of ERROR_RULES) {
        if (rule.pattern.test(line) && !(rule.ignore && rule.ignore.test(line))) {
          findings.push({ severity: "error", rule: rule.id, file, line: i + 1, message: rule.message })
        }
      }
      for (const rule of WARN_RULES) {
        if (rule.pattern.test(line)) {
          findings.push({ severity: "warn", rule: rule.id, file, line: i + 1, message: rule.message })
        }
      }

      // Fiori Guideline: avoid hand-rolled SaaS metric/KPI cards outside official Launchpad tiles.
      if (!isLaunchpadTileFile && /bg-\(--sapTile_Background\)/.test(line)) {
        findings.push({
          severity: "error",
          rule: "wild-tile-card",
          file,
          line: i + 1,
          message: "Avoid hand-rolled `bg-(--sapTile_Background)` cards in List Report or Object Page; use Petalo `Form`, `Card`, or `ObjectPageHeaderFacet`.",
        })
      }

      // Fiori Guideline: Grid Table (AnalyticalTable) stays single-line compact.
      if (hasAnalyticalTable && /<ObjectIdentifier\b/.test(line)) {
        findings.push({
          severity: "error",
          rule: "grid-table-object-identifier",
          file,
          line: i + 1,
          message: "Do not render 2-line `<ObjectIdentifier>` inside Grid Table (`AnalyticalTable`); use a single-line `<Link>` (`ID (Description)`) or separate atomic columns.",
        })
      }
      if (hasAnalyticalTable && /\browHeight\s*=\s*\{\s*(?:4[5-9]|[5-9]\d|\d{3,})\s*\}/.test(line)) {
        findings.push({
          severity: "error",
          rule: "grid-table-inflated-row-height",
          file,
          line: i + 1,
          message: "Keep `AnalyticalTable` single-line compact (`rowHeight <= 44` or default); inflated rows indicate non-Fiori multi-line cells.",
        })
      }
    }

    // Fiori Guideline: ObjectPageSubSection wrapping a table must pass `transparent` to avoid double white-box overflow.
    for (const match of content.matchAll(/<ObjectPageSubSection\b([^>]*)>([\s\S]*?)<\/ObjectPageSubSection>/g)) {
      const attrs = match[1] ?? ""
      const body = match[2] ?? ""
      if (!/\btransparent\b/.test(attrs) && /<(?:Table|DataTable|AnalyticalTable)\b/.test(body)) {
        findings.push({
          severity: "error",
          rule: "object-page-table-missing-transparent",
          file,
          line: lineNumberAt(content, match.index ?? 0),
          message: "Pass `transparent` on `<ObjectPageSubSection transparent>` when wrapping a table to avoid double white-box padding overflow.",
        })
      }
    }

    // Fiori Guideline: ObjectPageHeaderFacet uses ObjectAttribute / ObjectNumber / ObjectStatus, not decorative Tag pills.
    for (const match of content.matchAll(/<ObjectPageHeaderFacet\b[^>]*>([\s\S]*?)<\/ObjectPageHeaderFacet>/g)) {
      const body = match[1] ?? ""
      const tagMatch = /<Tag\b/.exec(body)
      if (tagMatch) {
        findings.push({
          severity: "warn",
          rule: "object-page-header-tag",
          file,
          line: lineNumberAt(content, (match.index ?? 0) + match[0].indexOf(tagMatch[0])),
          message: "Avoid `<Tag>` pills inside `<ObjectPageHeaderFacet>`; use `<ObjectAttribute>`, `<ObjectNumber large>`, or `<ObjectStatus large>`.",
        })
      }
    }

    // Fiori Guideline: List Report multi-views belong in Page Variants (My Views) or DynamicPage subheader, not spliced inside a table box.
    if (/<DynamicPage\b/.test(content) && !/<ObjectPage\b/.test(content) && !/\bsubheader\s*=/.test(content)) {
      const tabsMatch = /<Tabs\b/.exec(content)
      if (tabsMatch && /<(?:AnalyticalTable|DataTable|Table)\b/.test(content)) {
        findings.push({
          severity: "warn",
          rule: "tabs-spliced-in-list-report",
          file,
          line: lineNumberAt(content, tabsMatch.index),
          message: "Avoid splicing `<Tabs>` inside a List Report table box; use Page Variants (`My Views`) or `DynamicPage`'s `subheader` slot.",
        })
      }
    }

    // Fiori Guideline: Petalo Toolbar defaults to end-aligned flex; a Toolbar holding a <Title> needs <ToolbarSpacer /> to keep the heading at the start edge.
    for (const match of content.matchAll(/<Toolbar\b[^>]*>([\s\S]*?)<\/Toolbar>/g)) {
      const body = match[1] ?? ""
      if (/<Title\b/.test(body) && !/<ToolbarSpacer\b/.test(body)) {
        findings.push({
          severity: "warn",
          rule: "toolbar-title-missing-spacer",
          file,
          line: lineNumberAt(content, match.index ?? 0),
          message: "Add `<ToolbarSpacer />` after `<Title>` inside `<Toolbar>` so the table/section title stays start-aligned instead of drifting to the trailing edge.",
        })
      }
    }

    // Fiori Guideline: Single-app analytical / List Report / FCL workspaces use a clean top ShellBar without a persistent SideNavigation rail.
    for (const match of content.matchAll(/<SideNavigation\b[^>]*>([\s\S]*?)<\/SideNavigation>/g)) {
      const body = match[1] ?? ""
      const itemCount = (body.match(/<SideNavigationItem\b/g) ?? []).length
      if (itemCount > 0 && itemCount <= 2) {
        findings.push({
          severity: "warn",
          rule: "unnecessary-side-navigation",
          file,
          line: lineNumberAt(content, match.index ?? 0),
          message: `Found \`<SideNavigation>\` with only ${itemCount} item(s); omit persistent side navigation for single-app List Report / FCL workbenches and use a clean top \`ShellBar\`.`,
        })
      }
    }

    // Portalled overlays (Dialog, MessageBox, SelectContent, Popover, Toast) mount on document.body and require theme/density/dir sync on document.documentElement.
    const reviewBarMatch = /<PrototypeReviewBar\b/.exec(content)
    if (reviewBarMatch && !content.includes("document.documentElement")) {
      findings.push({
        severity: "warn",
        rule: "missing-html-theme-sync",
        file,
        line: lineNumberAt(content, reviewBarMatch.index),
        message: "Sync `data-theme`, `data-density`, and `dir` onto `document.documentElement` via `useEffect` so Radix-portalled dialogs and menus inherit theme switches.",
      })
    }

    if (emphasizedCount > 1) {
      findings.push({
        severity: "warn",
        rule: "multiple-emphasized-buttons",
        file,
        line: 1,
        message: `Found ${emphasizedCount} \`variant="emphasized"\` buttons in one file; verify at most one is visible per screen or dialog.`,
      })
    }
  }

  // Project-level check: when scanning a real Vite app root with src/index.css, confirm SAP 72 font (@petalo/fiori-font) is imported.
  const checkedCss = new Set()
  for (const target of targets) {
    const full = resolve(target)
    const baseDir = statSync(full).isDirectory() ? full : dirname(full)
    for (const candidate of [join(baseDir, "index.css"), join(baseDir, "src/index.css"), join(dirname(baseDir), "index.css")]) {
      if (checkedCss.has(candidate) || !existsSync(candidate)) continue
      checkedCss.add(candidate)
      const css = readFileSync(candidate, "utf8")
      if (css.includes("fiori.css") && !css.includes("fiori-font.css")) {
        findings.push({
          severity: "warn",
          rule: "missing-fiori-font-import",
          file: candidate,
          line: 1,
          message: "Install `@petalo/fiori-font` (`fiori-font.css`) so UX review prototypes render SAP `72` typography instead of falling back to Arial/Helvetica.",
        })
      }
    }
  }

  return { files, findings }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2)
  const strict = args.includes("--strict")
  const targets = args.filter((arg) => !arg.startsWith("--"))
  const { files, findings } = scanFiles(targets.length ? targets : ["."])
  const errors = findings.filter((f) => f.severity === "error")
  const warnings = findings.filter((f) => f.severity === "warn")
  const cwd = process.cwd()
  for (const f of findings) {
    const tag = f.severity === "error" ? "ERROR" : "WARN"
    console.log(`[${tag}] ${relative(cwd, f.file)}:${f.line} (${f.rule}) — ${f.message}`)
  }
  console.log(`\nChecked ${files.length} file(s): ${errors.length} error(s), ${warnings.length} warning(s).`)
  if (errors.length > 0 || (strict && warnings.length > 0)) process.exit(1)
}
