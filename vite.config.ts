import { readFile } from "node:fs/promises"
import { fileURLToPath, URL } from "node:url"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig, normalizePath } from "vite"
import { aliases } from "./vite.aliases"
import { extractDemoCode } from "./docs/src/site/code-extract"

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const demos = normalizePath(r("docs/src/demos/"))

export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  root: "docs",
  publicDir: r("public"),
  plugins: [react(), tailwindcss(), {
    name: "petalo-docs-demo-source",
    enforce: "pre",
    async load(id) {
      const [file, query] = id.split("?", 2)
      if (!file.startsWith(demos) || !file.endsWith(".tsx") || !new URLSearchParams(query).has("petalo-example")) return
      this.addWatchFile(file)
      const source = await readFile(file, "utf8")
      return `export default ${JSON.stringify(source)}\nexport const example = ${JSON.stringify(extractDemoCode(source))}`
    },
  }],
  resolve: { alias: aliases },
  build: {
    outDir: r("dist"),
    emptyOutDir: true,
    rollupOptions: { input: { main: r("docs/index.html"), ui5: r("docs/ui5.html"), wcr: r("docs/wcr.html"), block: r("docs/block.html") } },
  },
  server: { port: 5173 },
})
