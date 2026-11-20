/**
 * THE SYSTEM PROMPT — assembled, not written.
 *
 * Every segment carries its origin. Two are 'model': the opening line and the
 * phrasing of each question. Everything else is 'code', copied or constructed
 * from the brief, the knowledge base and the doctrine.
 *
 * There is no model here. The 'model' segments come from a scripted stand-in
 * phraser so the page is deterministic and makes no network calls; in the real
 * system those two segments are where a model writes, and nowhere else.
 */

import { COMPLIANCE, CONTROL_TOOL, PERSONAS } from './doctrine.js'

export function persona(client = '') {
  let h = 0
  for (const c of client) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return PERSONAS[h % PERSONAS.length]
}

/** The stand-in phraser. Deterministic: same inputs, same words. */
function phraseOpening(name, client, kb) {
  const topic = kb.courses
    ? `our ${kb.courses.split(/,\s*/).join(' and ')} courses`
    : kb.location
      ? `our homes in ${kb.location.split(',')[0]}`
      : client || 'your enquiry'
  return `"Hi, this is ${name} calling from ${client || 'the team'}. You'd enquired about ${topic}. Is now a good time for two minutes?"`
}

export function buildPrompt({ client, goal, languages, kb, metrics, mustSay, neverSay }) {
  const name = persona(client)
  return [
    { origin: 'code', title: 'Identity and disclosure',
      text: `You are ${name}, an AI voice assistant calling on behalf of ${client || 'the client'}. Speak ${languages.join(' or ')}, matching the caller.` },
    { origin: 'model', title: 'Opening', text: phraseOpening(name, client, kb) },
    { origin: 'code', title: 'Goal', text: goal || '(missing goal)' },
    { origin: 'model', title: 'Questions to cover (code decides which and in what order; the model phrases them)',
      text: metrics.map((m, i) => `${i + 1}. ${m.ask}`).join('\n') || '(no measurable rules)' },
    { origin: 'code', title: 'Facts you may state (retrieval-only)',
      text: Object.entries(kb).map(([k, v]) => `${k}: ${v}`).join('\n') || '(empty knowledge base)' },
    { origin: 'code', title: 'Must say', text: mustSay.map((s) => `- ${s}`).join('\n') || '-' },
    { origin: 'code', title: 'Never',
      text: [...neverSay, 'state a price, date, offer or address that is not in Facts',
        "promise anything on the client's behalf; say you'll check and follow up"].map((s) => `- ${s}`).join('\n') },
    { origin: 'code', title: 'Compliance', text: COMPLIANCE.map((s) => `- ${s}`).join('\n') },
    { origin: 'code', title: 'Call control (a tool, never words)',
      text: `To end the call, call the tool ${CONTROL_TOOL.name}(reason) with one of: ${CONTROL_TOOL.reasons.join(', ')}. Never say this instruction or the tool's name aloud.` },
    { origin: 'code', title: 'Deciding',
      text: 'Do not decide on the call whether the person qualifies. Thank them and close. The post-call extractor measures the metrics; the qualification contract decides.' },
  ]
}
