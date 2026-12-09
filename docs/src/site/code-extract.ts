import { parseSync, Visitor } from "vite"

// Run in the Vite config. The browser receives the extracted text, never the parser.
export function extractDemoCode(source: string): { code: string; fallback: boolean } {
  const fallback = { code: source, fallback: true }
  const { errors, program } = parseSync("demo.tsx", source, { preserveParens: true })
  const registration = program.body.at(-1)
  if (errors.length || registration?.type !== "ExportDefaultDeclaration" || source.slice(registration.end).trim()) return fallback
  const call = registration.declaration
  if (call.type !== "CallExpression" || call.callee.type !== "Identifier" || call.callee.name !== "defineDemo" || call.arguments.length !== 1) return fallback
  const [metadata] = call.arguments
  if (metadata.type !== "ObjectExpression") return fallback

  // Computed keys and spreads can supply or replace Demo at runtime.
  const properties = metadata.properties
  if (properties.some((property) => property.type === "SpreadElement" || property.computed)) return fallback
  const renderers = properties.filter((property) => property.type === "Property"
    && (property.key.type === "Identifier" && property.key.name === "Demo" || property.key.type === "Literal" && property.key.value === "Demo"))
  if (renderers.length !== 1) return fallback
  const [renderer] = renderers
  if (renderer.type !== "Property" || renderer.method || renderer.kind !== "init") return fallback
  const value = renderer.value

  const wrapperImport = program.body.find((node) => node.type === "ImportDeclaration" && node.source.value === "./types"
    && node.specifiers.length === 1 && node.specifiers[0].type === "ImportSpecifier"
    && node.specifiers[0].local.name === "defineDemo"
    && node.specifiers[0].imported.type === "Identifier" && node.specifiers[0].imported.name === "defineDemo")
  const prefix = (wrapperImport
    ? source.slice(0, wrapperImport.start) + source.slice(wrapperImport.end, registration.start).replace(/^\r?\n/, "")
    : source.slice(0, registration.start)).trimEnd()

  let entry = `export default ${source.slice(value.start, value.end)}`
  if (value.type !== "Identifier") {
    if (value.type !== "ArrowFunctionExpression" || value.params.length || value.async || value.typeParameters || value.returnType) return fallback

    // A new module binding can collide with a declaration or capture a reference in retained code.
    const name = "Example"
    let nameInUse = false
    const checkName = (node: { name: string; start: number }) => {
      const retained = node.start < registration.start || (node.start >= value.body.start && node.start < value.body.end)
      nameInUse ||= retained && node.name === name
    }
    new Visitor({ Identifier: checkName, JSXIdentifier: checkName }).visit(program)
    if (nameInUse) return fallback

    const body = source.slice(value.body.start, value.body.end)
    const expression = value.body.type === "ParenthesizedExpression" ? body : `(\n    ${body}\n  )`
    const block = value.body.type === "BlockStatement" ? body : `{\n  return ${expression}\n}`
    entry = `export default function ${name}() ${block}`
  }

  const code = `${prefix}\n\n${entry}\n`
  return parseSync("example.tsx", code, { showSemanticErrors: true }).errors.length ? fallback : { code, fallback: false }
}
