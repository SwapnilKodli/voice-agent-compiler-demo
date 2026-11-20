import React, { useMemo, useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import { HonestyLabel, Readout } from './components/Common.jsx'
import BeforeAfter from './components/BeforeAfter.jsx'
import Workbench from './components/Workbench.jsx'
import CallScorer from './components/CallScorer.jsx'
import Reflection from './components/Reflection.jsx'
import CodePanel, { TRACE_GATE } from './components/CodePanel.jsx'
import { compile } from './engine/compiler.js'
import { SAMPLES } from './engine/samples.js'

/**
 * One brief, compiled on demand. Typing does not recompile: pressing Compile is
 * the moment the gate runs, which is the experience being demonstrated. The
 * page opens on a compiled sample so the first frame already shows every
 * artifact rather than an empty editor.
 */
export default function App() {
  const [sampleKey, setSampleKey] = useState('realestate')
  const [brief, setBrief] = useState(SAMPLES.realestate.brief)
  const [kb, setKb] = useState(SAMPLES.realestate.kb)
  const [build, setBuild] = useState(() => ({ result: compile(SAMPLES.realestate.brief, SAMPLES.realestate.kb), run: 0 }))

  const sample = SAMPLES[sampleKey]
  const dirty = useMemo(() => brief !== sample.brief || kb !== sample.kb, [brief, kb, sample])

  const runCompile = (b = brief, k = kb) => setBuild((prev) => ({ result: compile(b, k), run: prev.run + 1 }))

  const loadSample = (key) => {
    const s = SAMPLES[key]
    setSampleKey(key)
    setBrief(s.brief)
    setKb(s.kb)
    setBuild({ result: compile(s.brief, s.kb), run: 0 })
  }

  const r = build.result
  const announcement = build.run === 0
    ? `Sample loaded: ${sample.label}. ${r.qa.verdict}.`
    : `Compile ${build.run}: ${r.qa.verdict}.${r.errors[0] ? ` ${r.errors[0].code}: ${r.errors[0].msg}` : ''}`

  return (
    <>
      <a className="skip" href="#workbench">Skip to the compiler</a>
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      <div className="topbar">
        <span className="topbar-id">
          RevsBot: Voice-Agent Compiler <span>· demonstration build</span>
        </span>
        <span className="topbar-spacer" />
        <div className="topbar-meters">
          <Readout k="rules" v={r.stats.rules} />
          <Readout k="metrics" v={r.stats.metrics} />
          <Readout k="build" v={r.ok ? 'deployable' : 'blocked'} />
        </div>
        <div className="transport">
          <label className="sr-only" htmlFor="sample-pick">Sample brief</label>
          <select id="sample-pick" value={sampleKey} onChange={(e) => loadSample(e.target.value)}>
            {Object.entries(SAMPLES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
          <button data-primary="true" onClick={() => runCompile()}>
            <Play size={13} strokeWidth={1.8} aria-hidden="true" /> Compile
          </button>
          <button onClick={() => loadSample(sampleKey)} disabled={!dirty && build.run === 0}>
            <RotateCcw size={13} strokeWidth={1.8} aria-hidden="true" /> Reset
          </button>
        </div>
      </div>

      <main className="shell">
        <header className="hero">
          <div className="rule" />
          <h1>RevsBot: Voice-Agent Compiler</h1>
          <p className="thesis">
            A plain-language brief and a knowledge base go in. A deployable voice agent comes out:
            system prompt, metrics schema, qualification contract and QA report.
          </p>
          <p className="lede-claim">
            The language model writes words. Code builds every structure. And the compiler refuses
            any qualification rule it could not measure after the call. A production-ready agent
            used to take 42 iterations over 17 days; the same class now ships in 14 iterations in
            under 90 minutes.
          </p>
          <p className="small muted" style={{ maxWidth: '54ch', marginTop: 'var(--s4)', marginBottom: 0 }}>
            I designed and built this compiler, and its agents have handled 268,975 live calls. What
            follows is a reconstruction of its architecture on synthetic data. The demo is a
            rebuild; the thinking behind it is not.
          </p>
        </header>

        <section style={{ paddingTop: 'var(--s5)' }}>
          <p className="eyebrow">Why it exists</p>
          <h2 style={{ marginBottom: 'var(--s3)' }}>Bugs found at compile time, not on calls</h2>
          <BeforeAfter />
        </section>

        <section id="workbench" style={{ paddingTop: 'var(--s8)' }} tabIndex={-1}>
          <p className="eyebrow">Try it</p>
          <h2 style={{ marginBottom: 'var(--s3)' }}>Compile a brief, then break it</h2>
          <p className="small muted" style={{ maxWidth: '64ch', marginBottom: 'var(--s5)' }}>
            Edit anything, or use a chip to break the brief on purpose. Press Compile and watch where
            it stops. Refusals are drawn the same way everywhere on this page: inverted. Black
            means the compiler said no.
          </p>
          <Workbench
            brief={brief}
            kb={kb}
            onBrief={setBrief}
            onKb={setKb}
            build={build}
            onCompile={runCompile}
          />
          <CodePanel
            summary="Show the code shape: the gate every rule passes through"
            code={TRACE_GATE}
            caption="Cut from src/engine/compiler.js at build time, so it is the code running on this page. A feeling is refused before the doctrine is consulted; a rule the doctrine cannot place is refused after."
          />
        </section>

        <section style={{ paddingTop: 'var(--s8)' }}>
          <p className="eyebrow">After the call</p>
          <h2 style={{ marginBottom: 'var(--s3)' }}>The agent talks. The contract decides.</h2>
          <p className="small muted" style={{ maxWidth: '64ch', marginBottom: 'var(--s5)' }}>
            The agent never qualifies anyone mid-conversation. A post-call extractor measures each
            metric from the transcript, and the qualification contract decides. A metric nobody
            measured is unknown, and unknown never counts as yes.
          </p>
          <CallScorer result={r} sample={sample} sampleKey={sampleKey} />
        </section>

        <section style={{ paddingTop: 'var(--s8)' }}>
          <p className="eyebrow">The engineering decision</p>
          <div className="callout" style={{ marginTop: 'var(--s4)' }}>
            <h3>Why does code construct the structure instead of the model?</h3>
            <p>
              A model asked to write a whole agent writes a slightly different schema every time:
              a metric renamed, a threshold softened, a compliance line reworded. Each version reads
              fine and each one breaks something downstream. Letting the model write only phrasing,
              and building every structure from the brief in code, makes that drift impossible
              rather than merely detectable.
            </p>
            <div className="tradeoff">
              <p className="eyebrow" style={{ marginBottom: 6 }}>The trade-off</p>
              <p style={{ marginBottom: 0 }}>
                The doctrine has to know a signal before any brief can use it. A rule type nobody has
                modelled is refused, not improvised, so a new kind of client means extending the
                doctrine first. You trade a compiler that accepts anything for one whose output you
                can trust on every build.
              </p>
            </div>
          </div>
        </section>

        <Reflection />

        <section style={{ paddingTop: 'var(--s8)' }}>
          <p className="eyebrow">Results</p>
          <h2 style={{ marginBottom: 'var(--s4)' }}>What the production compiler is</h2>
          <div className="stat-strip" style={{ maxWidth: 760 }}>
            <div className="stat"><span className="n">268,975</span><span className="k">live calls</span></div>
            <div className="stat"><span className="n">10</span><span className="k">agents</span></div>
            <div className="stat"><span className="n">7</span><span className="k">clients</span></div>
            <div className="stat"><span className="n">42 → 14</span><span className="k">iterations</span></div>
            <div className="stat"><span className="n">17 d → 90 m</span><span className="k">to production</span></div>
          </div>
          <p className="small muted" style={{ maxWidth: '64ch', marginTop: 'var(--s4)' }}>
            The production compiler generates against a 3,400-line domain doctrine that forces every
            qualification rule to trace to a measured post-call metric, enforced at compile time.
            This demo reconstructs that architecture with a small synthetic doctrine, and holds it
            with a test suite over 3,000 mutated briefs, hostile lines in every section, and 5,000
            random call extractions.
          </p>
          <div style={{ marginTop: 'var(--s4)', maxWidth: 520 }}><HonestyLabel /></div>
        </section>
      </main>

      <footer>
        <div className="shell">
          <p style={{ marginBottom: 4 }}>RevsBot: Voice-Agent Compiler — demonstration build.</p>
          <p style={{ marginBottom: 0 }}>
            Aster Grove and Northstar Academy are invented for this page. All briefs, knowledge
            bases, calls and the doctrine are synthetic. Nothing on this page calls a model or any
            other service.
          </p>
        </div>
      </footer>
    </>
  )
}
