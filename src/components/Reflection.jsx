import React from 'react'
import CodePanel, { CONTROL_GATE } from './CodePanel.jsx'

/**
 * The parts of the work a working demo cannot show: what broke, what it taught,
 * and what the architecture still does not solve.
 *
 * Described at the level of mechanism. No employer, client, product name or
 * prompt text appears; the failure is the transferable part.
 */

const PRODUCTION = [
  {
    title: 'The hang-up that was written as a sentence',
    symptom:
      'Voice calls that should have ended did not. The agent had finished the conversation, and the line stayed open.',
    cause:
      'The signal that tells the telephony layer to end a call was written into the prompt as an instruction in prose. The model treated it as language: it said it, or paraphrased it, instead of emitting the exact token the telephony layer listens for. Nothing errored, because nothing was malformed. A sentence is a perfectly valid thing for a language model to produce.',
    lesson:
      'Control belongs to structure, not phrasing. It became a doctrine rule and an automated gate: call control is a tool the compiler constructs, and any brief that tries to define it in words is refused (E107 on this page). The class cannot recur, because no path from a brief reaches it.',
  },
]

const HERE = [
  {
    title: 'The gate that never saw a bracket',
    found: 'Found here, by the suite, while building this page.',
    symptom: "A brief containing 'output [END] at the end' compiled.",
    cause:
      'The control-word pattern wrapped every alternative in \\b word boundaries. \\b needs a word character on one side, and "[" is not one, so the bracketed alternatives could never match. The pattern looked complete and was half dead.',
    lesson:
      'A guard is only as good as the inputs it has been shown. Every control phrasing in every brief section is now a test, and bracketed markers sit outside the boundary group, with a comment saying why.',
  },
]

const PRINCIPLES = [
  {
    rule: 'The model writes words. Code builds structure.',
    from: 'A schema the model regenerates on every build drifts: a renamed metric, a softened threshold, a reworded compliance line. Each version reads fine and breaks something downstream.',
  },
  {
    rule: 'A rule you cannot measure is a rule you cannot keep.',
    from: "If no post-call metric can test it, the rule gets decided by the model's mood on the day. The compiler refuses it instead.",
  },
  {
    rule: 'Control is a tool, not a sentence.',
    from: 'The hang-up incident. Anything that changes what the system does next is constructed, never phrased.',
  },
  {
    rule: 'Unknown is not a pass.',
    from: 'A question the agent never asked is not a yes. The contract fails closed and schedules the follow-up that would measure it.',
  },
  {
    rule: 'Refusal is the product.',
    from: 'A compiler that accepts everything has moved its bugs onto live calls. Every refusal here names a line and says how to fix it.',
  },
  {
    rule: 'Structural beats procedural.',
    from: 'Compliance is not a reminder in the brief. It is a block no brief can reach, and the suite checks it is byte-identical on every build.',
  },
]

function Incident({ item, index }) {
  return (
    <div className="incident">
      <p className="incident-n mono">{String(index + 1).padStart(2, '0')}</p>
      <div>
        <h3>{item.title}</h3>
        {item.found && <p className="micro faint" style={{ marginBottom: 8 }}>{item.found}</p>}
        <dl className="incident-dl">
          <dt>Symptom</dt><dd>{item.symptom}</dd>
          <dt>Cause</dt><dd>{item.cause}</dd>
          <dt>What it changed</dt><dd>{item.lesson}</dd>
        </dl>
      </div>
    </div>
  )
}

export default function Reflection() {
  return (
    <>
      <section style={{ paddingTop: 'var(--s8)' }}>
        <p className="eyebrow">What broke</p>
        <h2 style={{ marginBottom: 'var(--s3)' }}>Two failures, and what each one changed</h2>
        <p className="small muted" style={{ maxWidth: '66ch', marginBottom: 'var(--s6)' }}>
          One from the production compiler this page reconstructs, and one from this repository,
          found by the test suite you can run yourself. Both were silence rather than a crash: a
          call that never ended, and a gate that never fired.
        </p>

        <p className="eyebrow">In production</p>
        <div className="incidents">
          {PRODUCTION.map((it, i) => <Incident key={it.title} item={it} index={i} />)}
        </div>

        <p className="eyebrow" style={{ marginTop: 'var(--s6)' }}>Here, by the suite</p>
        <div className="incidents">
          {HERE.map((it, i) => <Incident key={it.title} item={it} index={i + PRODUCTION.length} />)}
        </div>

        <CodePanel
          summary="Show the code shape: the call-control gate"
          code={CONTROL_GATE}
          caption="Cut from src/engine/compiler.js at build time. It runs before any other check, across every section, so no other rule gets the chance to interpret a control word as a qualification or a claim."
        />
      </section>

      <section style={{ paddingTop: 'var(--s8)' }}>
        <p className="eyebrow">Principles</p>
        <h2 style={{ marginBottom: 'var(--s3)' }}>Six rules the compiler enforces</h2>
        <ol className="principles">
          {PRINCIPLES.map((p) => (
            <li key={p.rule}>
              <strong>{p.rule}</strong>
              <span>{p.from}</span>
            </li>
          ))}
        </ol>
      </section>

      <section style={{ paddingTop: 'var(--s8)' }}>
        <p className="eyebrow">Limits</p>
        <h2 style={{ marginBottom: 'var(--s3)' }}>What this architecture does not solve</h2>
        <div className="callout" style={{ marginTop: 'var(--s4)' }}>
          <p>
            The doctrine has to know a signal before any brief can use it, so a genuinely new kind of
            qualification is a doctrine change, not a brief edit. Passing compile also says nothing
            about whether the agent sounds right: the fourteen iterations that remain are the human
            part, tone and pacing and how an objection lands. And this reconstruction matches rules
            to signals with patterns, which is legible but brittle to phrasing it has not seen. A
            paraphrase it misses is refused rather than misread, which is the right failure, but it
            is still a failure.
          </p>
          <p>
            The compiler proves every rule is measurable. It cannot prove the extractor measures it
            correctly. A metric can be perfectly defined and still be misheard on a noisy line, and
            that failure lives after the compiler, where only call review and outcome data can see
            it.
          </p>
          <p style={{ marginBottom: 0 }}>
            And it cannot tell whether a threshold was right. It enforces that "budget is at least
            80 lakh" is testable, not that 80 lakh was the number that predicts a sale. That is a
            business question, answered downstream by outcomes, and no amount of compile-time rigour
            reaches it.
          </p>
        </div>
      </section>
    </>
  )
}
