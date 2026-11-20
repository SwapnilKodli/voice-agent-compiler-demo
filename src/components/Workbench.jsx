import React, { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import { BREAKS } from '../engine/samples.js'
import { parseBrief, parseKB } from '../engine/parse.js'
import Artifacts from './Artifacts.jsx'

/**
 * The editor, the five-stage pipeline, and the refusals.
 *
 * The stages light left to right on each compile and halt at the stage that
 * refused, inverted, in the same language the other demos use for a refusal.
 * Every stage's text is readable at frame one; the staging draws the eye and
 * never gates reading.
 */

const HOP = 160
const reduced = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Which stage a refusal belongs to: the earliest stage that could have caught it. */
function haltStage(errors) {
  if (!errors.length) return null
  const codes = new Set(errors.map((e) => e.code))
  if (codes.has('E105') || codes.has('E106')) return 0
  if (['E101', 'E103', 'E104', 'E107'].some((c) => codes.has(c))) return 1
  return 4
}

export default function Workbench({ brief, kb, onBrief, onKb, build, onCompile }) {
  const r = build.result
  const haltAt = haltStage(r.errors)
  const lastNode = haltAt ?? 4
  const [reached, setReached] = useState(4)
  const timers = useRef([])

  useEffect(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    if (reduced() || build.run === 0) { setReached(lastNode); return undefined }
    setReached(0)
    for (let i = 1; i <= lastNode; i += 1) timers.current.push(setTimeout(() => setReached(i), i * HOP))
    return () => timers.current.forEach(clearTimeout)
  }, [build, lastNode])

  const parsed = parseBrief(brief)
  const facts = Object.keys(parseKB(kb)).length
  const authored = (parsed.sections['qualify when'] || []).length + (parsed.sections['disqualify when'] || []).length
  const modelSegs = r.prompt.filter((s) => s.origin === 'model').length

  const stages = [
    ['Parse', 'brief + knowledge base', `${authored} rules · ${(parsed.sections['must say'] || []).length} must-say · ${facts} facts`],
    ['Doctrine', 'trace every rule to a metric', `${r.stats.rules} of ${authored} traced`],
    ['Phrase', 'model writes words (stand-in)', `${modelSegs} segments: opening + questions`],
    ['Construct', 'code builds structure', `${r.stats.metrics} metrics · compliance · end_call`],
    ['Gate', 'deploy or refuse', r.ok ? `deployable · ${r.qa.test_cases} test cases` : `blocked · ${r.errors.length} error${r.errors.length > 1 ? 's' : ''}`],
  ]

  const breakIt = (b) => {
    const [nb, nk] = b.apply(brief, kb)
    onBrief(nb)
    onKb(nk)
    onCompile(nb, nk)
  }

  return (
    <div className="bench">
      <div className="bench-in">
        <label className="field-k" htmlFor="brief">Brief <span className="faint">plain language</span></label>
        <textarea id="brief" className="editor" spellCheck={false} autoComplete="off"
          value={brief} onChange={(e) => onBrief(e.target.value)} />
        <label className="field-k" htmlFor="kb">Knowledge base <span className="faint">the only facts the agent may state</span></label>
        <textarea id="kb" className="editor short" spellCheck={false} autoComplete="off"
          value={kb} onChange={(e) => onKb(e.target.value)} />
        <p className="field-k" style={{ marginTop: 'var(--s2)' }}>Break it</p>
        <div className="chips">
          {BREAKS.map((b) => (
            <button key={b.id} className="chip" onClick={() => breakIt(b)}>{b.label}</button>
          ))}
        </div>
        <button className="btn solid" onClick={() => onCompile()} style={{ alignSelf: 'flex-start' }}>
          <Play size={13} strokeWidth={1.8} aria-hidden="true" /> Compile
        </button>
      </div>

      <div className="bench-out">
        <div className="pipe" aria-label="compiler stages">
          {stages.map(([k, title, body], i) => (
            <div key={k} className="pipe-node" data-reached={reached >= i} data-halt={haltAt === i && reached >= i}>
              <p className="pipe-k">{String(i + 1).padStart(2, '0')} · {k}</p>
              <p className="small" style={{ marginBottom: 6 }}>{title}</p>
              <p className="body muted">{body}</p>
            </div>
          ))}
        </div>

        <p className="micro mono build-line">
          {build.run > 0 ? `compile #${build.run} · ` : 'sample · '}
          <strong>{r.qa.verdict}</strong>
          {r.ok ? ` · ${r.stats.rules} rules → ${r.stats.metrics} metrics` : ' · nothing ships until every rule is measurable'}
        </p>

        {(r.errors.length > 0 || r.warnings.length > 0) && (
          <ul className="refusals">
            {r.errors.map((e, i) => (
              <li key={`e${i}`} data-refusal="true">
                <span className="mono micro">{e.code}{e.line ? ` · line ${e.line}` : ''}</span>
                <span>{e.msg}</span>
                <span className="fix">{e.fix}</span>
              </li>
            ))}
            {r.warnings.map((w, i) => (
              <li key={`w${i}`}>
                <span className="mono micro">{w.code}{w.line ? ` · line ${w.line}` : ''}</span>
                <span>{w.msg}</span>
              </li>
            ))}
          </ul>
        )}

        <Artifacts result={r} />
      </div>
    </div>
  )
}
