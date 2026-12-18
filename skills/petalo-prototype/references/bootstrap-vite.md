# Bootstrap or Extend a Petalo Prototype (Phase 0)

Use this recipe with React 19 and Tailwind CSS v4. The empty-directory steps mirror Petalo's consumer install harness (`scripts/smoke-install.mjs`).

## 1. Detect workspace state first

- **New, disposable Vite app** (empty directory or only PRD / design files): run steps 2–4 below. The one-shot `init` installs the preset's full component bundle and can replace files and theme values. The batch `--overwrite` in step 4 is for this fresh scaffold only.
- **Existing app**: skip steps 2–4 and use [Install into an existing app](#install-into-an-existing-app). Check `components.json` to distinguish an app without shadcn, a shadcn app without `@petalo`, and an app with `@petalo` already configured.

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

## 3. Install dependencies & initialize `@petalo` in the new app

Prefer `pnpm` when available (fall back to `npm install` if `pnpm` is missing):

```bash
pnpm add react@19 react-dom@19
pnpm add -D vite @vitejs/plugin-react tailwindcss@4 @tailwindcss/vite@4 typescript@5.9 @types/react@19 @types/react-dom@19 @types/node
npx -y shadcn@latest init https://snest007.github.io/petalo/r/petalo.json --yes
```

## 4. Add the Review Bar baseline, SAP 72 font and IA-chosen items to the new app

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

## Install into an existing app

Use the app's existing React 19 and Tailwind v4 setup. Check its CSS entry and the TypeScript and bundler aliases before adding files. Keep a restorable copy of the current files, including local edits. If a preview shows a collision or changes to customized CSS, do the install in a disposable copy of the app with its original config, package manifest, lockfile and source files. Install its dependencies with the app's package manager.

### Configure the registry

- **No `components.json`**: create it directly. This example uses `@/*` mapped to `./src/*` and `src/index.css` as the active CSS entry. Adjust the paths to match the app.

  ```json
  {
    "$schema": "https://ui.shadcn.com/schema.json",
    "style": "new-york",
    "rsc": false,
    "tsx": true,
    "tailwind": { "config": "", "css": "src/index.css", "baseColor": "neutral", "cssVariables": true },
    "aliases": {
      "components": "@/components",
      "ui": "@/components/ui",
      "utils": "@/lib/utils",
      "lib": "@/lib",
      "hooks": "@/hooks"
    },
    "registries": { "@petalo": "https://snest007.github.io/petalo/r/{name}.json" }
  }
  ```

- **`components.json` without `@petalo`**: add `"@petalo": "https://snest007.github.io/petalo/r/{name}.json"` to the existing `registries` object, creating that object if needed. Keep the other entries, aliases and Tailwind settings.
- **`components.json` with `@petalo`**: retain the existing registry entry and configuration. Inspect the installed files to identify missing items. The registry entry alone does not install components.

### Preview and add a missing item

Choose an item from the IA Brief. This example adds Wizard Page. Use `--dry-run` to find all affected paths, including indirect dependencies. Run `--diff` on the actual paths that the preview lists as conflicts and on the app's CSS entry. A floorplan can pull in Button, Input, a shared utility and Fiori CSS even when none of those items were requested directly. Use the same workflow for the other missing items, including the Review Bar dependencies and `@petalo/fiori-font` listed in step 4.

```bash
npx -y shadcn@latest add @petalo/wizard-page --dry-run
npx -y shadcn@latest add @petalo/wizard-page --diff src/components/ui/button.tsx
npx -y shadcn@latest add @petalo/wizard-page --diff src/components/ui/input.tsx
npx -y shadcn@latest add @petalo/wizard-page --diff src/styles/fiori/fiori.css
npx -y shadcn@latest add @petalo/wizard-page --diff src/index.css
```

With no conflicts, install the item with the command below. If the preview shows a conflict whose local file is already compatible with Petalo, run the command in a terminal and answer **No** to keep that file and continue installing the missing ones. The CLI can still update the CSS entry after you decline a file overwrite.

To merge a conflict, or to install without a terminal prompt, work in the disposable copy. Move the files marked `overwrite` to a backup outside that copy, then run the same command. Leave the CSS entry in place so the CLI can add imports. Compare the installed files and CSS entry with the saved originals and merge the needed changes while keeping local styles and behaviour. For incompatible component APIs, keep the original component in a separate module and update its existing callers to use that module. Let the new Petalo components use the installed version. If the intent of a conflict is still open, keep the original files and leave the install pending until that specific change is resolved.

```bash
npx -y shadcn@latest add @petalo/wizard-page --yes
```

Read back `components.json`, the target file (for the example, `src/components/wizard-page.tsx`), the dependency files and the CSS entry. Check that the Fiori imports resolve to the installed CSS files, including `fiori-font.css` when you add `@petalo/fiori-font` for the review prototype. The theme files are installed in `src/styles/fiori/`. For an entry such as `app/globals.css`, adjust the relative imports to reach that directory. Verify that the original components, custom CSS rules and theme values you chose to keep are still present and effective. Check the target with the app's typecheck, build and preview, then bring the reviewed changes back from the disposable copy.

`--yes` can still leave an overwrite prompt. With no input the CLI can exit with status 0 while the target file is missing. Treat the file and CSS readback as part of the install.

## Cold-start pitfalls to avoid

- **Never run `npx tailwindcss init`**: that is Tailwind v3; Petalo requires Tailwind v4 with `@tailwindcss/vite` and `@import "tailwindcss";`.
- **Never scatter `@/*` only inside `tsconfig.app.json`**: `shadcn init` checks root `tsconfig.json`.
- **If `registry` network access is blocked**: report the block clearly to the user instead of fabricating fake Petalo components from scratch.
