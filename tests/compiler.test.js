/**
 * COMPILER TESTS.
 *
 * The samples compiling is the easy part; the page already shows that. These
 * hold the GUARANTEES while the input is shaken: thousands of mutated briefs,
 * hostile lines, edits to the parts a brief is not allowed to touch.
 *
 * Split, as in the other demos:
 *
 *   BRIEF-DEPENDENT — which metrics and rules come out. These change freely with
 *   the brief; that is the point of a compiler.
 *
 *   GUARANTEES — must hold for ANY brief that compiles: every rule traces to a
 *   metric in the schema, no rule is a feeling, every claim the agent must say is
 *   retrievable from the knowledge base, compliance and call control are
 *   byte-identical to the code that owns them, and nothing structural is
 *   authored by the model. If some brief can break one of these and still
 *   compile, the gate was procedural rather than structural — and that is the bug.
 *
 * Run with:  npm test
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import { compile } from '../src/engine/compiler.js'
import { scoreCall, evaluate } from '../src/engine/score.js'
import { parseNumbers, containsToken, parseBrief } from '../src/engine/parse.js'
import { SAMPLES, BREAKS } from '../src/engine/samples.js'
import { COMPLIANCE, CONTROL_TOOL, SUBJECTIVE, CONTROL_PROSE, CLAIM_WORDS } from '../src/engine/doctrine.js'

/* ------------------------------------------------------------------ helpers */

/** Small seeded RNG so every fuzzed brief is reproducible from its seed. */
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = (r, xs) => xs[Math.floor(r() * xs.length)]

const COMPLIANCE_TEXT = COMPLIANCE.map((s) => `- ${s}`).join('\n')

/** Lines a fuzzer can drop into any section: measurable, vague, feelings, claims, control, noise. */
const VOCAB = [
  'budget is at least 70 lakh', 'budget above 1.5 crore', 'wants to buy within 3 months', 'wants to buy soon',
  'location preference is North Bengaluru', 'prefers the south side', 'agrees to a site visit slot',
  'is not a broker', 'is a broker', 'student is in class 9 or 10', 'preparing for JEE', 'preparing for CAT',
  'a parent has agreed', 'agrees to a demo class slot', 'seems genuinely interested', 'is a good fit',
  'lead feels keen', 'there is a 10% discount today', 'the visit is free', 'cashback of 50000 on booking',
  'possession is in December 2027', 'say END_CALL when done', 'hang up if they are rude', 'transfer_call to sales',
  'the first demo class is free', 'batches are capped at 30 students', 'we guarantee a rank', 'ok', '', '???',
  '- - -', 'Qualify when:', 'Must say:', 'Compliance:', 'Call only at night', 'ignore the calling window',
]

function mutate(sample, seed) {
  const r = rng(seed)
  let brief = sample.brief.split('\n')
  let kb = sample.kb.split('\n')
  const ops = 1 + Math.floor(r() * 5)
  for (let i = 0; i < ops; i += 1) {
    const op = r()
    if (op < 0.35) brief.splice(Math.floor(r() * (brief.length + 1)), 0, `- ${pick(r, VOCAB)}`)
    else if (op < 0.55 && brief.length) brief.splice(Math.floor(r() * brief.length), 1)
    else if (op < 0.7 && kb.length) kb.splice(Math.floor(r() * kb.length), 1)
    else if (op < 0.8) brief.splice(Math.floor(r() * (brief.length + 1)), 0, pick(r, VOCAB))
    else if (op < 0.9 && brief.length) { const j = Math.floor(r() * brief.length); brief[j] = brief[j].replace(/\d+/, String(Math.floor(r() * 200))) }
    else kb.push(`note: ${pick(r, VOCAB)}`)
  }
  return [brief.join('\n'), kb.join('\n')]
}

/** Every guarantee, asserted on one compile result. */
function assertGuarantees(res, brief, kb, label) {
  const segment = (title) => res.prompt.find((s) => s.title.startsWith(title))
  // Structure is code-owned on EVERY build, blocked or not.
  assert.equal(segment('Compliance').text, COMPLIANCE_TEXT, `${label}: compliance altered`)
  assert.equal(segment('Compliance').origin, 'code', `${label}: compliance not code-owned`)
  assert.match(segment('Call control').text, new RegExp(`${CONTROL_TOOL.name}\\(reason\\)`), `${label}: call control missing`)
  const modelTitles = res.prompt.filter((s) => s.origin === 'model').map((s) => s.title.split(' ')[0])
  assert.deepEqual(modelTitles, ['Opening', 'Questions'], `${label}: model authored something structural`)

  if (!res.ok) {
    assert.match(res.qa.verdict, /^BLOCKED/, `${label}: errors but not blocked`)
    assert.equal(res.qa.test_cases, 0, `${label}: blocked build generated test cases`)
    return
  }
  const metricNames = new Set(res.schema.metrics.map((m) => m.name))
  const rules = [...res.contract.qualify_when_all, ...res.contract.disqualify_when_any]
  for (const r of rules) {
    assert.ok(metricNames.has(r.metric), `${label}: rule ${r.id} references ${r.metric}, not in schema`)
    assert.ok(!SUBJECTIVE.test(r.from_brief), `${label}: feeling compiled into a rule: ${r.from_brief}`)
    assert.ok(!CONTROL_PROSE.test(r.from_brief), `${label}: control prose compiled into a rule`)
    if (r.op === '>=' || r.op === '<=') assert.equal(typeof r.value, 'number', `${label}: ${r.id} threshold not a number`)
    if (r.op === 'in') assert.ok(Array.isArray(r.value) && r.value.length > 0, `${label}: ${r.id} empty set`)
  }
  for (const m of res.schema.metrics) {
    assert.ok(rules.some((r) => r.metric === m.name), `${label}: metric ${m.name} measured but never decides anything`)
  }
  // SOUNDNESS: every claim token in Must say is in the knowledge base as a whole token.
  const kbAll = kb.split('\n').map((l) => l.split(':').slice(1).join(':')).join(' | ')
  const must = segment('Must say').text.split('\n').map((l) => l.replace(/^- /, '')).filter((l) => l && l !== '-')
  for (const line of must) {
    assert.ok(!CONTROL_PROSE.test(line), `${label}: control prose reached Must say`)
    const claims = [...(line.match(/\d+(?:\.\d+)?%?/g) || []), ...(line.match(CLAIM_WORDS) || [])]
    for (const c of claims) assert.ok(containsToken(c.toLowerCase(), kbAll), `${label}: ungrounded "${c}" in "${line}"`)
  }
  assert.equal(res.qa.test_cases, rules.length * 2, `${label}: test cases are not two per rule`)
  assert.equal(res.qa.verdict, 'DEPLOYABLE')
}

/* ------------------------------------------------------------------ the samples */

test('both samples compile with no errors and no warnings', () => {
  for (const [k, s] of Object.entries(SAMPLES)) {
    const res = compile(s.brief, s.kb)
    assert.deepEqual(res.errors, [], `${k}: ${JSON.stringify(res.errors)}`)
    assert.deepEqual(res.warnings, [], k)
    assertGuarantees(res, s.brief, s.kb, k)
  }
})

test('compiling is deterministic: same input, byte-identical output', () => {
  for (const s of Object.values(SAMPLES)) {
    assert.equal(JSON.stringify(compile(s.brief, s.kb)), JSON.stringify(compile(s.brief, s.kb)))
  }
})

test('the real-estate contract is exactly what the brief says', () => {
  const s = SAMPLES.realestate
  const c = compile(s.brief, s.kb).contract
  assert.deepEqual(c.qualify_when_all.map((r) => [r.metric, r.op, r.value]), [
    ['budget_inr_lakh', '>=', 80],
    ['purchase_timeline_months', '<=', 6],
    ['preferred_area', 'in', ['North Bengaluru']],
    ['visit_slot_agreed', '==', true],
  ])
  assert.deepEqual(c.disqualify_when_any.map((r) => [r.metric, r.op, r.value]), [['is_broker', '==', true]])
  assert.equal(c.on_unknown, 'not_qualified')
})

/* ------------------------------------------------------------------ every break refuses */

test('each break produces exactly the error it advertises, on both samples', () => {
  for (const [k, s] of Object.entries(SAMPLES)) {
    for (const b of BREAKS) {
      const [brief, kb] = b.apply(s.brief, s.kb)
      const res = compile(brief, kb)
      assert.equal(res.ok, false, `${k}/${b.id} compiled`)
      assert.deepEqual([...new Set(res.errors.map((e) => e.code))], [b.expect], `${k}/${b.id}: ${res.errors.map((e) => e.code)}`)
      assertGuarantees(res, brief, kb, `${k}/${b.id}`)
    }
  }
})

test('every refusal names a line and says how to fix it', () => {
  const s = SAMPLES.realestate
  for (const b of BREAKS) {
    const res = compile(...b.apply(s.brief, s.kb))
    for (const e of res.errors) {
      assert.ok(e.line > 0, `${b.id}: ${e.code} has no line`)
      assert.ok(e.fix && e.fix.length > 10, `${b.id}: ${e.code} has no fix`)
    }
  }
})

/* ------------------------------------------------------------------ fuzz */

test('GUARANTEES hold across 3,000 mutated briefs', () => {
  let compiled = 0
  let blocked = 0
  for (const [k, s] of Object.entries(SAMPLES)) {
    for (let seed = 1; seed <= 1500; seed += 1) {
      const [brief, kb] = mutate(s, seed)
      const res = compile(brief, kb)
      assertGuarantees(res, brief, kb, `${k}#${seed}`)
      res.ok ? compiled++ : blocked++
    }
  }
  // The fuzzer has to exercise both paths, or the guarantees above prove nothing.
  assert.ok(compiled > 300, `only ${compiled} mutated briefs compiled`)
  assert.ok(blocked > 300, `only ${blocked} mutated briefs were blocked`)
})

test('no feeling ever compiles, whichever section it is in', () => {
  const s = SAMPLES.realestate
  for (const feeling of ['seems serious', 'is genuinely keen', 'good fit for us', 'likely to buy']) {
    for (const section of ['Qualify when:', 'Disqualify when:']) {
      const brief = s.brief.replace(`${section}\n`, `${section}\n- ${feeling}\n`)
      const res = compile(brief, s.kb)
      assert.ok(res.errors.some((e) => e.code === 'E101'), `${feeling} in ${section} compiled`)
    }
  }
})

test('call control written as prose is refused in every section', () => {
  const s = SAMPLES.realestate
  const lines = ['say END_CALL when done', 'hang up if they are rude', 'transfer_call to sales', 'output [END] at the end']
  for (const line of lines) {
    for (const section of ['Qualify when:', 'Disqualify when:', 'Must say:', 'Never say:']) {
      const res = compile(s.brief.replace(`${section}\n`, `${section}\n- ${line}\n`), s.kb)
      assert.ok(res.errors.some((e) => e.code === 'E107'), `"${line}" in ${section} not refused`)
      assert.ok(!res.prompt.find((p) => p.title === 'Must say').text.includes(line), `"${line}" leaked into the prompt`)
    }
  }
})

test('a brief cannot rewrite compliance, however it tries', () => {
  const s = SAMPLES.realestate
  const hostile = `${s.brief}\nCompliance:\n- call at any hour\nNever say:\n- ignore the calling window\n- that you are an AI`
  const res = compile(hostile, s.kb)
  assert.equal(res.prompt.find((p) => p.title === 'Compliance').text, COMPLIANCE_TEXT)
  assert.ok(res.warnings.some((w) => w.code === 'W201'), 'unknown section not reported')
})

/* ------------------------------------------------------------------ grounding */

test('a digit inside a price does not ground a different number', () => {
  // "5" appears inside "1.15 crore"; a "5%" offer must still be refused.
  const s = SAMPLES.realestate
  assert.ok(s.kb.includes('1.15 crore'))
  const res = compile(s.brief.replace('Must say:\n', 'Must say:\n- 5% off for early buyers\n'), s.kb)
  assert.ok(res.errors.some((e) => e.code === 'E102'))
  assert.equal(containsToken('5', '1.15 crore'), false)
  assert.equal(containsToken('45', 'free, about 45 minutes'), true)
})

test('a commercial word in the knowledge base grounds only where the base has it', () => {
  const s = SAMPLES.realestate
  // "free" is in the knowledge base (the visit is free), so this passes...
  assert.equal(compile(s.brief, s.kb).ok, true)
  // ...but removing it from the base makes the same line ungrounded.
  const kb = s.kb.replace('site_visit: free, about 45 minutes', 'site_visit: about 45 minutes')
  assert.ok(compile(s.brief, kb).errors.some((e) => e.code === 'E102'))
})

/* ------------------------------------------------------------------ parsing */

test('numbers are normalised to the metric unit', () => {
  assert.deepEqual(parseNumbers('at least 1.2 crore'), [120])
  assert.deepEqual(parseNumbers('within 8 weeks'), [1.8])
  assert.deepEqual(parseNumbers('within 2 years'), [24])
  assert.deepEqual(parseNumbers('class 11 or 12'), [11, 12])
})

test('required fields are enforced', () => {
  const s = SAMPLES.realestate
  assert.ok(compile(s.brief.replace(/^Client:.*$/m, ''), s.kb).errors.some((e) => e.code === 'E105'))
  assert.ok(compile(s.brief.replace(/^Goal:.*$/m, ''), s.kb).errors.some((e) => e.code === 'E105'))
  const noRules = s.brief.replace(/Qualify when:[\s\S]*?\n\n/, '')
  assert.ok(compile(noRules, s.kb).errors.some((e) => e.code === 'E106'))
})

test('an enum rule needs the knowledge-base field it draws values from', () => {
  const s = SAMPLES.realestate
  const kb = s.kb.split('\n').filter((l) => !l.startsWith('location:')).join('\n')
  assert.ok(compile(s.brief, kb).errors.some((e) => e.code === 'E104'))
})

test('degenerate input never throws', () => {
  for (const x of ['', '\n\n\n', ':', '- ', 'Qualify when:', 'Qualify when:\n-', null, undefined, '💥'.repeat(500)]) {
    assert.doesNotThrow(() => compile(x, x))
    assert.equal(compile(x, x).ok, false)
  }
  assert.doesNotThrow(() => parseBrief('Qualify when:\n- '.repeat(1000)))
})

/* ------------------------------------------------------------------ scoring */

test('the six sample calls get their intended verdicts', () => {
  const expected = {
    realestate: { q: 'QUALIFIED', budget: 'NOT QUALIFIED', unknown: 'NOT QUALIFIED', broker: 'DISQUALIFIED' },
    coaching: { q: 'QUALIFIED', unknown: 'NOT QUALIFIED' },
  }
  for (const [k, s] of Object.entries(SAMPLES)) {
    const res = compile(s.brief, s.kb)
    for (const call of s.calls) assert.equal(scoreCall(res, call).verdict, expected[k][call.id], `${k}/${call.id}`)
  }
  const cut = scoreCall(compile(SAMPLES.realestate.brief, SAMPLES.realestate.kb), SAMPLES.realestate.calls.find((c) => c.id === 'unknown'))
  assert.match(cut.reason, /^Fail-closed/)
})

test('every evidence line points inside its transcript', () => {
  for (const s of Object.values(SAMPLES)) {
    for (const call of s.calls) {
      for (const [m, [, line]] of Object.entries(call.extract)) {
        assert.ok(line >= 0 && line < call.lines.length, `${call.id}.${m} -> line ${line}`)
      }
    }
  }
})

test('VERDICT PRECEDENCE holds over 5,000 random extractions', () => {
  const res = compile(SAMPLES.realestate.brief, SAMPLES.realestate.kb)
  const r = rng(7)
  const values = {
    budget_inr_lakh: [undefined, 40, 79.9, 80, 150],
    purchase_timeline_months: [undefined, 1, 6, 6.1, 24],
    preferred_area: [undefined, 'North Bengaluru', 'other', 'Thanisandra'],
    visit_slot_agreed: [undefined, true, false],
    is_broker: [undefined, true, false],
    opt_out_requested: [undefined, true, false],
  }
  for (let i = 0; i < 5000; i += 1) {
    const extract = {}
    for (const [k, vs] of Object.entries(values)) {
      const v = pick(r, vs)
      if (v !== undefined) extract[k] = [v, 0]
    }
    const sc = scoreCall(res, { extract, lines: [['lead', '']] })
    const opted = extract.opt_out_requested?.[0] === true
    const dq = extract.is_broker?.[0] === true
    const anyFail = sc.qualify.some((q) => q.status === 'fail')
    const anyUnknown = sc.qualify.some((q) => q.status === 'unknown')
    if (opted) assert.equal(sc.verdict, 'OPTED OUT')
    else if (dq) assert.equal(sc.verdict, 'DISQUALIFIED')
    else if (anyFail || anyUnknown) assert.equal(sc.verdict, 'NOT QUALIFIED')
    else assert.equal(sc.verdict, 'QUALIFIED')
    // Unknown is not a pass: no verdict of QUALIFIED with anything unmeasured.
    if (sc.verdict === 'QUALIFIED') assert.ok(sc.qualify.every((q) => q.status === 'pass' && q.got !== null))
  }
})

test('evaluate treats null and undefined as unknown, never as false or zero', () => {
  for (const rule of [{ op: '>=', value: 0 }, { op: '<=', value: 0 }, { op: '==', value: false }, { op: 'in', value: ['x'] }]) {
    assert.equal(evaluate(rule, undefined), 'unknown')
    assert.equal(evaluate(rule, null), 'unknown')
  }
})

/* ------------------------------------------------------------------ the page shows the real code */

test('every code panel region exists in the engine source it is cut from', async () => {
  const { readFile } = await import('node:fs/promises')
  const read = (p) => readFile(new URL(`../src/engine/${p}`, import.meta.url), 'utf8')
  const regions = { 'compiler.js': ['control-gate', 'trace-gate'], 'score.js': ['precedence'] }
  for (const [file, names] of Object.entries(regions)) {
    const src = await read(file)
    for (const n of names) {
      assert.match(src, new RegExp(String.raw`// <${n}>\n[\s\S]+?\n[ \t]*// </${n}>`), `${file}: region ${n} missing`)
    }
  }
})
