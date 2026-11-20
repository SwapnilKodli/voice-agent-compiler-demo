import React, { useRef, useState } from 'react'

/**
 * The four artifacts a build produces. Tabs use a roving tabindex: one stop for
 * the whole group, arrows move between tabs, which is what a screen reader
 * expects once it has been told these are tabs.
 */

const TABS = [['prompt', 'System prompt'], ['schema', 'Metrics schema'], ['contract', 'Qualification contract'], ['qa', 'QA report']]

export default function Artifacts({ result }) {
  const [tab, setTab] = useState('prompt')
  const refs = useRef({})
  const r = result

  return (
    <div className="artifacts">
      <div className="tabs" role="tablist" aria-label="build artifacts">
        {TABS.map(([id, label], i) => (
          <button
            key={id}
            ref={(el) => { refs.current[id] = el }}
            id={`art-${id}`}
            role="tab"
            aria-selected={tab === id}
            aria-controls="art-panel"
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={(ev) => {
              const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0
              if (!d) return
              ev.preventDefault()
              const next = TABS[(i + d + TABS.length) % TABS.length][0]
              setTab(next)
              refs.current[next]?.focus()
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div id="art-panel" role="tabpanel" aria-labelledby={`art-${tab}`} className="art-panel">
        {!r.ok && tab !== 'qa' && (
          <p className="micro faint" style={{ margin: '0 0 var(--s2)' }}>
            Partial build, shown for reference. A blocked build produces no deployable agent.
          </p>
        )}
        {tab === 'prompt' && r.prompt.map((s) => (
          <div key={s.title} className="seg" data-origin={s.origin}>
            <p className="seg-h">
              <span>{s.title}</span>
              <span className="seg-tag">{s.origin === 'code' ? 'code' : 'model · stand-in'}</span>
            </p>
            <p className="seg-t">{s.text}</p>
          </div>
        ))}
        {tab === 'schema' && <pre className="json">{JSON.stringify(r.schema, null, 2)}</pre>}
        {tab === 'contract' && <pre className="json">{JSON.stringify(r.contract, null, 2)}</pre>}
        {tab === 'qa' && (
          <>
            <ul className="qa">
              {r.qa.checks.map((c) => (
                <li key={c.name} data-s={c.status}>
                  <span className="mono micro qa-s">{c.status}</span>
                  <span>{c.name}<br /><span className="micro muted">{c.detail}</span></span>
                </li>
              ))}
            </ul>
            <p className="verdict" data-refusal={!r.ok}>
              {r.qa.verdict}
              {r.ok && ` · ${r.qa.test_cases} test-call cases generated, one pass and one fail case per rule`}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
