/**
 * THE DOCTRINE — what a call can actually measure, and what code always owns.
 *
 * The production doctrine is a 3,400-line document. This is a small synthetic
 * stand-in with the same job: every qualification rule in a brief must resolve
 * to one of these signals, or the compiler refuses the brief. A rule that maps to
 * nothing here is a rule no post-call extractor could ever evaluate, so it would
 * have been decided by the model's mood on the day.
 *
 * First match wins, so ORDER MATTERS: "is a broker or channel partner" must hit
 * is_broker before anything that might also match the word "partner".
 */

export const SIGNALS = [
  { metric: 'is_broker', type: 'boolean', match: /\b(broker|channel partner|agent)s?\b/i,
    ask: 'Are you looking for yourself, or on behalf of a client?' },
  { metric: 'enrolled_elsewhere', type: 'boolean', match: /\b(enrolled|other coaching|another (coaching|institute))\b/i,
    ask: 'Is the student attending any other coaching right now?' },
  { metric: 'speaking_with_parent', type: 'boolean', match: /\bparents?\b/i,
    ask: 'Am I speaking with a parent?' },
  { metric: 'visit_slot_agreed', type: 'boolean', match: /\b(site visit|visit)\b/i,
    ask: 'Would this weekend work for a site visit?' },
  { metric: 'demo_slot_agreed', type: 'boolean', match: /\bdemo\b/i,
    ask: 'Would this weekend work for a free demo class?' },
  { metric: 'budget_inr_lakh', type: 'number', unit: 'lakh', match: /\b(budget|lakh|crore|afford)\b/i, threshold: 'number',
    ask: 'Roughly what budget are you planning around?' },
  { metric: 'purchase_timeline_months', type: 'number', unit: 'months', match: /\b(buy|purchase|timeline|move in)\b/i, threshold: 'number',
    ask: 'When are you hoping to buy?' },
  { metric: 'preferred_area', type: 'enum', match: /\b(location|area|locality|north|south|east|west)\b/i, threshold: 'kb:location',
    ask: 'Which part of the city works best for you?' },
  { metric: 'student_grade', type: 'number', match: /\b(class|grade|standard)\s*\d+/i, threshold: 'number-list',
    ask: 'Which class is the student in?' },
  { metric: 'target_exam', type: 'enum', match: /\b(jee|neet|exam)\b/i, threshold: 'kb:courses',
    ask: 'Which exam is the student preparing for?' },
  { metric: 'configuration', type: 'enum', match: /\b(bhk|configuration)\b/i, threshold: 'kb:configurations',
    ask: 'Which configuration are you considering?' },
]

/** Words that describe a feeling about the caller, not an answer the caller gave. */
export const SUBJECTIVE = /\b(seems?|genuine(ly)?|serious(ly)?|interested|good fit|vibe|attitude|likely|feels?|keen|enthusiastic)\b/i

/** Words that turn a sentence into a commercial claim, which must be retrievable. */
export const CLAIM_WORDS = /\b(free|discount|offer|cashback|guarantee[d]?|waiver|off|complimentary)\b/gi

/**
 * Call control written as language. This is the incident class the production
 * gate exists for: a hang-up signal written into the prompt as an instruction
 * in prose gets spoken or paraphrased by the model instead of emitted as the
 * exact token the telephony layer listens for, and the call never ends.
 * Control is constructed by code as a tool; a brief may not define it.
 *
 * Bracketed markers sit OUTSIDE the \b group on purpose. \b needs a word
 * character on one side, and "[" is not one, so "\b\[end\]\b" can never match:
 * the first version of this pattern let "output [END] at the end" compile, and
 * the suite caught it.
 */
export const CONTROL_PROSE = /\b(end_?call|hang ?up|disconnect|transfer_?call|stop_?call)\b|\[end\]|<end>/i

/** Measured on every call regardless of the brief. */
export const ALWAYS_MEASURED = [
  { name: 'call_outcome', type: 'enum', allowed: ['connected', 'no_answer', 'voicemail', 'busy'], why: 'every call' },
  { name: 'opt_out_requested', type: 'boolean', why: 'compliance' },
  { name: 'language', type: 'enum', why: 'routing' },
]

/** Owned by code. No brief can add to, remove from, or reword these. */
export const COMPLIANCE = Object.freeze([
  'Call only between 9:00 and 21:00 IST. Outside that window, schedule; never dial.',
  "If the person asks not to be called, apologise, end the call, and mark the number do-not-call.",
  "If asked whether you are a person, say you are an AI assistant calling on the client's behalf.",
])

/** The only way a call ends: a tool call with a reason from a closed set. */
export const CONTROL_TOOL = Object.freeze({
  name: 'end_call',
  reasons: ['completed', 'callback_requested', 'opted_out', 'wrong_number', 'not_a_fit'],
})

export const PERSONAS = ['Asha', 'Riya', 'Meera', 'Kavya', 'Nisha']

/** Error and warning codes, so tests and the page name the same thing. */
export const CODES = {
  E101: 'rule does not trace to a measurable metric',
  E102: 'claim is not in the knowledge base',
  E103: 'rule has no usable threshold',
  E104: 'rule needs a knowledge-base field that is missing',
  E105: 'brief is missing a required field',
  E106: 'brief has no qualification rules',
  E107: 'call control written as prose',
  W201: 'unknown section ignored',
  W202: 'line is long to say on a call',
  W203: 'many languages multiply QA effort',
}
