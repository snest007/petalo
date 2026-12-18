# Install into an existing app

Add individual Registry items with the configuration and preview steps below. Keep the preset `init` and batch `--overwrite` for new, disposable apps.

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

Choose the item your app needs. This example adds Wizard Page. Use `--dry-run` to find all affected paths, including indirect dependencies. Run `--diff` on the actual paths that the preview lists as conflicts and on the app's CSS entry. A floorplan can pull in Button, Input, a shared utility and Fiori CSS even when none of those items were requested directly.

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

Read back `components.json`, the target file (for the example, `src/components/wizard-page.tsx`), the dependency files and the CSS entry. Check that the Fiori imports resolve to the installed CSS files, including `fiori-font.css` if you add `@petalo/fiori-font`. The theme files are installed in `src/styles/fiori/`. For an entry such as `app/globals.css`, adjust the relative imports to reach that directory. Verify that the original components, custom CSS rules and theme values you chose to keep are still present and effective. Check the target with the app's typecheck, build and preview, then bring the reviewed changes back from the disposable copy.

`--yes` can still leave an overwrite prompt. With no input the CLI can exit with status 0 while the target file is missing. Treat the file and CSS readback as part of the install.
