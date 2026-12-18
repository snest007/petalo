#!/usr/bin/env node
// Static UX guardrail checker for Petalo prototypes.
// Zero dependencies; exits 1 on errors (or on warnings when --strict is passed).
import { readdirSync, readFileSync, statSync } from "node:fs"
import { extname, join, relative, resolve } from "node:path"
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
