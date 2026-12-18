# Empty-Directory Bootstrap Recipe (Phase 0)

Use this recipe when the user drops a PRD, sketch, or prompt into an **empty folder** (or a project that has not initialized `@petalo` yet). Everything below mirrors Petalo's verified consumer install harness (`scripts/smoke-install.mjs`) and runs non-interactively without hanging on CLI prompts.

## 1. Detect workspace state first

- **Already initialized** (`components.json` contains `@petalo` and `src/styles/fiori/` exists): skip scaffolding; only run `npx -y shadcn@latest add @petalo/<name> ... --yes` for items missing from the IA Brief.
- **Existing Vite / Next.js app** (`package.json` exists, no `@petalo`): verify React 19, Tailwind CSS v4, and `@/*` path alias in root `tsconfig.json`, then jump to step 3 (`shadcn init`). *(Next.js note: if your CSS entry is `app/globals.css`, move `src/styles/fiori/` next to it or fix the `@import` paths.)*
- **Empty directory** (no `package.json`, or only PRD / design files): run steps 2–4 below.

## 2. Create minimal Vite + React 19 + Tailwind v4 files

Write these 6 minimal files instead of running an interactive `create-vite` wizard:

**`package.json`**
```json
{
  "name": "petalo-ux-prototype",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "typecheck": "tsc --noEmit",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview"
  }
}
```

**`tsconfig.json`** *(keep `@/*` in root `tsconfig.json` — the shadcn CLI validates aliases here)*
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "types": ["vite/client"],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
```

**`vite.config.ts`**
```ts
import path from "node:path"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
})
```

**`index.html`**
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Petalo UX Prototype</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**`src/index.css`**
```css
@import "tailwindcss";
```

**`src/main.tsx`**
```tsx
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
```

## 3. Install dependencies & initialize `@petalo` (non-interactive)

Prefer `pnpm` when available (fall back to `npm install` if `pnpm` is missing):

```bash
pnpm add react@19 react-dom@19
pnpm add -D vite @vitejs/plugin-react tailwindcss@4 @tailwindcss/vite@4 typescript@5.9 @types/react@19 @types/react-dom@19 @types/node
npx -y shadcn@latest init https://snest007.github.io/petalo/r/petalo.json --yes
```

## 4. Add Review Bar baseline + SAP 72 font + IA-chosen items in one command

Always include `@petalo/fiori-font` (SAP `72` font for authentic Horizon typography in UX reviews), the baseline items needed by `PrototypeReviewBar` and the 5-state contract (`button`, `icons`, `label`, `segmented-button`, `select`, `message-strip`, `toast`, `illustrated-message`), plus the floorplans and controls chosen in Phase 1:

```bash
npx -y shadcn@latest add \
  @petalo/fiori-font \
  @petalo/button @petalo/icons @petalo/label @petalo/segmented-button @petalo/select \
  @petalo/message-strip @petalo/toast @petalo/illustrated-message \
  @petalo/app-shell @petalo/list-report @petalo/object-page-floorplan \
  --yes --overwrite
```

- **Default English + Language toggle**: default the prototype UI to English (`en-US`, Petalo's built-in default texts). When the designer also needs Chinese/German/Arabic review, add `@petalo/i18n-zh-CN`, `@petalo/i18n-de`, or `@petalo/i18n-ar` and toggle `<FioriLocaleProvider locale={locale} texts={locale === "zh-CN" ? zhCN : undefined}>` from `PrototypeReviewBar`.
- **Fonts (production handoff note)**: `@petalo/fiori-font` loads SAP `72` from jsDelivr so UX review screens match SAP Fiori Horizon 1:1. Remind the team during production handoff that the `72` font files are SAP-licensed (not Apache-2.0) — remove the `@import "./styles/fiori/fiori-font.css";` line if their production target is not SAP-licensed.
- **Brand mark**: copy Petalo's 4-petal mark (`public/petalo-mark.svg`) into the prototype's `public/` directory (or pass it via `logoSrc`) instead of keeping a placeholder SVG rectangle in `ShellBarBranding`.

## Cold-start pitfalls to avoid

- **Never run `npx tailwindcss init`**: that is Tailwind v3; Petalo requires Tailwind v4 with `@tailwindcss/vite` and `@import "tailwindcss";`.
- **Never omit `--yes` on `shadcn`**: interactive prompts hang headless coding agents.
- **Never scatter `@/*` only inside `tsconfig.app.json`**: `shadcn init` checks root `tsconfig.json`.
- **If `registry` network access is blocked**: report the block clearly to the user instead of fabricating fake Petalo components from scratch.
