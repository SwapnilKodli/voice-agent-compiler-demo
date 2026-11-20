/**
 * PARSING — plain language in, plain data out.
 *
 * The brief format is deliberately small: a few "Key: value" fields, then
 * bulleted sections. Anything the parser does not recognise is reported, never
 * silently interpreted, because a brief the author thinks says one thing and the
 * compiler reads as another is the worst outcome a compiler can produce.
 */

export const SECTIONS = ['qualify when', 'disqualify when', 'must say', 'never say']

export function parseBrief(text) {
  const out = { fields: {}, sections: {}, unknownSections: [] }
  let section = null
  String(text ?? '').split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim()
    if (!line) return
    const head = line.match(/^(qualify when|disqualify when|must say|never say):$/i)
    if (head) {
      section = head[1].toLowerCase()
      out.sections[section] = out.sections[section] || []
      return
    }
    if (/^[^-•*].*:$/.test(line)) { out.unknownSections.push({ text: line, line: i + 1 }); section = null; return }
    const bullet = line.match(/^[-•*]\s*(.+)$/)
    if (bullet && section) { out.sections[section].push({ text: bullet[1].trim(), line: i + 1 }); return }
    const kv = line.match(/^([A-Za-z ]+):\s*(.+)$/)
    if (kv && !section) out.fields[kv[1].trim().toLowerCase()] = kv[2].trim()
  })
  return out
}

/** "key: value" lines. Order is kept, because the facts block is copied verbatim. */
export function parseKB(text) {
  const kb = {}
  String(text ?? '').split(/\r?\n/).forEach((raw) => {
    const m = raw.match(/^\s*([a-z0-9_ ]+):\s*(.+)$/i)
    if (m) kb[m[1].trim().toLowerCase()] = m[2].trim()
  })
  return kb
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Whole-token containment. "5" must not be found inside "1.15 crore", or a
 * "5% discount" the client never approved would ground itself on a price.
 */
export function containsToken(needle, haystack) {
  return new RegExp(`(^|[^\\w.])${escapeRe(needle)}(?![\\w])`, 'i').test(haystack)
}

/** Numbers with units, normalised: crore -> lakh, weeks/years -> months. */
export function parseNumbers(text) {
  const nums = []
  const re = /(\d+(?:\.\d+)?)\s*(lakh|lac|crore|cr|months?|weeks?|years?)?/gi
  let m
  while ((m = re.exec(text)) !== null) {
    let v = parseFloat(m[1])
    const u = (m[2] || '').toLowerCase()
    if (u.startsWith('cr')) v *= 100
    if (u.startsWith('week')) v = Math.round((v / 4.345) * 10) / 10
    if (u.startsWith('year')) v *= 12
    nums.push(Math.round(v * 100) / 100)
  }
  return nums
}

export function comparator(text) {
  if (/\b(at least|minimum|min|above|more than|over|or more)\b|>=?/i.test(text)) return '>='
  if (/\b(at most|maximum|max|under|below|up to|less than|within|or less)\b|<=?/i.test(text)) return '<='
  return '=='
}

export function isNegated(text) {
  return /\b(not|no|never|isn't|doesn't|hasn't)\b/i.test(text)
}
