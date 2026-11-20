/**
 * THE COMPILER — brief + knowledge base -> four artifacts, or a refusal.
 *
 * The line it holds: the language model may write words (how a question sounds),
 * but code constructs every structure — metric names, types, allowed values,
 * thresholds, rules, the facts block, compliance and call control. Structure is
 * never generated, so it cannot drift between builds.
 *
 * It refuses, with a named error, anything the post-call extractor could not
 * test: a feeling instead of an answer (E101), a promise the knowledge base does
 * not carry (E102), a metric with no threshold (E103/E104), and call control
 * written as prose (E107). Refusal is the product. A brief that compiles is a
 * brief whose every rule can be checked against a transcript.
 */

import { SIGNALS, SUBJECTIVE, CLAIM_WORDS, CONTROL_PROSE, ALWAYS_MEASURED } from './doctrine.js'
import { parseBrief, parseKB, parseNumbers, comparator, isNegated, containsToken } from './parse.js'
import { buildPrompt } from './prompt.js'
import { buildQA } from './qa.js'

export function compile(briefText, kbText) {
  const brief = parseBrief(briefText)
  const kb = parseKB(kbText)
  const kbAll = Object.values(kb).join(' | ')
  const errors = []
  const warnings = []
  const err = (code, line, msg, fix) => errors.push({ code, line, msg, fix })
  const warn = (code, line, msg) => warnings.push({ code, line, msg })

  const client = brief.fields.client
  const goal = brief.fields.goal
  const languages = (brief.fields.languages || 'English').split(/,\s*/).filter(Boolean)
  if (!client) err('E105', null, 'The brief has no Client line.', "Add a line like 'Client: Aster Grove residences'.")
  if (!goal) err('E105', null, 'The brief has no Goal line.', "Add a line like 'Goal: Book a site visit this week'.")
  brief.unknownSections.forEach((s) => warn('W201', s.line, `Section "${s.text}" isn't part of the brief format and was ignored.`))

  // Call control is checked across EVERY section first: it is never a rule, a
  // claim or a phrasing choice, so no other check should get to interpret it.
  // <control-gate>
  const allItems = Object.values(brief.sections).flat()
  const controlLines = new Set()
  allItems.forEach(({ text, line }) => {
    if (CONTROL_PROSE.test(text)) {
      controlLines.add(line)
      err('E107', line, `"${text}" writes call control as language.`,
        'Ending or transferring a call is a tool the compiler constructs (end_call with a reason). A model told to say a control word will eventually speak or paraphrase it, and the call never ends.')
    }
  })
  // </control-gate>

  const metrics = new Map()
  const qualify = []
  const disqualify = []

  // <trace-gate>
  const toRule = ({ text, line }, kind) => {
    if (controlLines.has(line)) return null
    if (SUBJECTIVE.test(text)) {
      err('E101', line, `"${text}" is a feeling, not something a call can measure.`,
        "Rewrite it as an observable answer, e.g. 'agrees to a site visit slot'.")
      return null
    }
    const signal = SIGNALS.find((s) => s.match.test(text))
    if (!signal) {
      err('E101', line, `"${text}" doesn't trace to any post-call metric in the doctrine.`,
        'Every rule must map to something the extractor can measure from the transcript.')
      return null
    }
    // </trace-gate>
    let op = '=='
    let value = true
    let allowed
    if (signal.type === 'boolean') {
      value = !isNegated(text)
    } else if (signal.threshold === 'number' || signal.threshold === 'number-list') {
      const nums = parseNumbers(text)
      if (!nums.length) {
        err('E103', line, `"${text}" names a metric (${signal.metric}) but no threshold.`,
          `Give a number, e.g. ${signal.unit === 'months' ? "'within 6 months'" : "'at least 80 lakh'"}.`)
        return null
      }
      if (signal.threshold === 'number-list' && nums.length > 1) { op = 'in'; value = nums }
      else { op = comparator(text); value = nums[0] }
    } else if (signal.threshold.startsWith('kb:')) {
      const key = signal.threshold.slice(3)
      if (!kb[key]) {
        err('E104', line, `"${text}" needs the knowledge-base field "${key}", which is missing.`, `Add "${key}: ..." to the knowledge base.`)
        return null
      }
      allowed = kb[key].split(/,\s*/).map((s) => s.trim()).filter(Boolean)
      const named = allowed.filter((a) => containsToken(a, text))
      if (!named.length) {
        err('E103', line, `"${text}" names no value the knowledge base knows.`, `Use one of: ${allowed.join(', ')}.`)
        return null
      }
      op = 'in'
      value = named
    }
    if (!metrics.has(signal.metric)) {
      metrics.set(signal.metric, {
        name: signal.metric,
        type: signal.type,
        ...(signal.unit ? { unit: signal.unit } : {}),
        ...(allowed ? { allowed: [...allowed, 'other'] } : {}),
        required: true,
        ask: signal.ask,
        source: 'post-call extraction',
      })
    }
    return { metric: signal.metric, op, value, rule: text, line, kind }
  }

  ;(brief.sections['qualify when'] || []).forEach((it) => { const r = toRule(it, 'qualify'); if (r) qualify.push(r) })
  ;(brief.sections['disqualify when'] || []).forEach((it) => { const r = toRule(it, 'disqualify'); if (r) disqualify.push(r) })
  if (!(brief.sections['qualify when'] || []).length) {
    err('E106', null, "The brief has no 'Qualify when:' rules.", 'Add at least one rule the call must establish.')
  }

  // Every number and commercial word in "Must say" must be retrievable from the
  // knowledge base as a whole token. The model may phrase a fact; it may never
  // source one.
  const mustSay = (brief.sections['must say'] || []).filter((m) => !controlLines.has(m.line))
  mustSay.forEach(({ text, line }) => {
    const claims = [...(text.match(/\d+(?:\.\d+)?%?/g) || []), ...(text.match(CLAIM_WORDS) || [])]
    const missing = [...new Set(claims.map((c) => c.toLowerCase()))].filter((c) => !containsToken(c, kbAll))
    if (missing.length) {
      err('E102', line, `"${text}" states ${missing.map((m) => `"${m}"`).join(', ')}, which the knowledge base doesn't contain.`,
        'The model may only say facts it can retrieve. Add the fact to the knowledge base or remove the line.')
    }
    if (text.split(/\s+/).length > 25) warn('W202', line, `"${text.slice(0, 40)}…" is long to say on a call (over 25 words).`)
  })
  if (languages.length > 3) warn('W203', null, `${languages.length} languages: each one multiplies QA effort.`)

  const neverSay = (brief.sections['never say'] || []).filter((m) => !controlLines.has(m.line)).map((x) => x.text)
  const ok = errors.length === 0

  const schema = {
    agent: client || '(missing client)',
    version: '1.0',
    metrics: [...metrics.values()],
    always_measured: ALWAYS_MEASURED.map((m) => (m.name === 'language' ? { ...m, allowed: languages } : m)),
  }
  const contract = {
    qualify_when_all: qualify.map((r, i) => ({ id: `Q${i + 1}`, metric: r.metric, op: r.op, value: r.value, from_brief: r.rule })),
    disqualify_when_any: disqualify.map((r, i) => ({ id: `D${i + 1}`, metric: r.metric, op: r.op, value: r.value, from_brief: r.rule })),
    on_unknown: 'not_qualified',
    on_opt_out: 'end_call_and_mark_do_not_call',
    decided_by: 'code, after the call, from extracted metrics',
  }
  const prompt = buildPrompt({ client, goal, languages, kb, metrics: [...metrics.values()], mustSay: mustSay.map((m) => m.text), neverSay })
  const words = prompt.reduce((n, s) => n + s.text.split(/\s+/).length, 0)
  const qa = buildQA({ ok, errors, warnings, brief, qualify, disqualify, mustSay, words, prompt })

  return {
    ok, errors, warnings, schema, contract, prompt, qa,
    stats: { rules: qualify.length + disqualify.length, metrics: metrics.size, words },
  }
}
