import React, { useMemo } from 'react'
import compilerSource from '../engine/compiler.js?raw'
import scoreSource from '../engine/score.js?raw'

/**
 * The code-shape panel.
 *
 * Collapsed by default via a native <details>, so keyboard and screen readers
 * work without a line of JS. Highlighting is hand-rolled and monochrome (weight
 * and opacity, never hue): a highlighter library would be a dependency, and most
 * fetch a theme, which breaks the zero-network rule.
 *
 * The sources below are NOT copies. They are cut at build time from the engine
 * files this page runs, between // <name> and // </name> markers, so the panel
 * cannot drift from the code. tests/compiler.test.js fails if a marker goes missing.
 */

const KEYWORDS = new Set([
  'export', 'function', 'const', 'let', 'for', 'of', 'if', 'else', 'return', 'continue',
  'null', 'true', 'false', 'new', 'class', 'import', 'from',
])

function tokenise(src) {
  const out = []
  const re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|('[^']*'|"[^"]*"|`[^`]*`)|([A-Za-z_$][\w$]*)|(\s+)|([^\sA-Za-z_$]+)/g
  let m
  while ((m = re.exec(src)) !== null) {
    if (m[1]) out.push({ t: 'com', v: m[1] })
    else if (m[2]) out.push({ t: 'str', v: m[2] })
    else if (m[3]) {
      const next = src[re.lastIndex]
      if (KEYWORDS.has(m[3])) out.push({ t: 'kw', v: m[3] })
      else if (next === '(') out.push({ t: 'fn', v: m[3] })
      else out.push({ t: 'id', v: m[3] })
    } else out.push({ t: 'id', v: m[4] ?? m[5] })
  }
  return out
}

/** The text between // <name> and // </name>, with the common indent removed. */
export function region(source, name) {
  const m = source.match(new RegExp(`// <${name}>\\n([\\s\\S]*?)\\n[ \\t]*// </${name}>`))
  if (!m) return `// region "${name}" not found`
  const lines = m[1].split('\n')
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length))
  return lines.map((l) => l.slice(indent)).join('\n')
}

export const CONTROL_GATE = region(compilerSource, 'control-gate')
export const TRACE_GATE = region(compilerSource, 'trace-gate')
export const PRECEDENCE = region(scoreSource, 'precedence')

export default function CodePanel({ summary, code, caption }) {
  const tokens = useMemo(() => tokenise(code), [code])
  return (
    <details className="code">
      <summary>{summary}</summary>
      <pre>
        <code>
          {tokens.map((tk, i) =>
            tk.t === 'id' ? tk.v : <span key={i} className={`tok-${tk.t}`}>{tk.v}</span>,
          )}
        </code>
      </pre>
      <p className="code-cap">{caption}</p>
    </details>
  )
}
