export function extractDemoCode(source: string): { code: string; fallback: boolean } {
  const fallback = { code: source, fallback: true }
  const registration = /^export default defineDemo\(\{([\s\S]*)\}\)\s*$/m.exec(source)
  if (!registration || source.slice(registration.index + registration[0].length).trim()) return fallback

  const metadata = registration[1]
  // Named renderers can appear anywhere in the registration. Inline bodies are
  // the final property so nested JSX, comments and template strings stay intact.
  const named = /(?:^|,|\n)\s*Demo:\s*([\w$]+)\s*(?:,|$)/.exec(metadata)
  const inline = /(?:^|,|\n)\s*Demo:\s*\(\)\s*=>\s*([\s\S]+)$/.exec(metadata)
  const body = inline?.[1].trim().replace(/,$/, "").trimEnd()
  const prefix = source.slice(0, registration.index)
    .replace(/^import\s+\{\s*defineDemo\s*\}\s+from\s+["']\.\/types["'];?\r?\n/m, "")
    .trimEnd()

  const renderer = named?.[1] ?? (/(?:^|,|\n)\s*Demo\s*(?:,|$)/.test(metadata) ? "Demo" : null)
  if (renderer) return { code: `${prefix}\n\nexport default ${renderer}\n`, fallback: false }
  if (body?.startsWith("{") && body.endsWith("}")) {
    return { code: `${prefix}\n\nexport default function Example() ${body}\n`, fallback: false }
  }
  if (body && ((body.startsWith("(") && body.endsWith(")")) || (body.startsWith("<") && body.endsWith(">")))) {
    const expression = body.startsWith("(") ? body : `(\n    ${body}\n  )`
    return { code: `${prefix}\n\nexport default function Example() {\n  return ${expression}\n}\n`, fallback: false }
  }
  return fallback
}
