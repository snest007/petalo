// A small lexer for presentation only. Preserve source whitespace and let React escape tokens.
const token = /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<string>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(?<tag><\/?[\w.:\-]+)|(?<attribute>\b[\w:\-]+(?=\s*=\s*(?:["'{])))|(?<keyword>\b(?:import|export|from|default|function|return|const|let|if|else|type|interface|new|extends|async|await|true|false|null|undefined|as)\b)|(?<punctuation>[{}()[\]<>.,;=|])/g

export function HighlightedCode({ code }: { code: string }) {
  const segments: React.ReactNode[] = []
  let offset = 0
  for (const match of code.matchAll(token)) {
    const index = match.index
    const kind = Object.keys(match.groups!).find((key) => match.groups![key] !== undefined)
    segments.push(code.slice(offset, index), <span key={index} data-syntax={kind}>{match[0]}</span>)
    offset = index + match[0].length
  }
  segments.push(code.slice(offset))
  return <code>{segments}</code>
}
