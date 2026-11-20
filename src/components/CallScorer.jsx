import React, { useEffect, useMemo, useState } from 'react'
import { scoreCall, fmtCond } from '../engine/score.js'
import CodePanel, { PRECEDENCE } from './CodePanel.jsx'

/**
 * A synthetic call, scored against whatever the current build produced.
 *
 * Extracted values are keyed by metric name, so an edited brief that keeps a
 * metric can still be scored, and a metric the call never touched shows as
 * UNKNOWN rather than disappearing. Selecting a row marks the transcript line
 * that evidences it.
 */
export default function CallScorer({ result, sample, sampleKey }) {
  const [callId, setCallId] = useState(sample.calls[0].id)
  const [line, setLine] = useState(null)

  useEffect(() => { setCallId(sample.calls[0].id); setLine(null) }, [sampleKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const call = sample.calls.find((c) => c.id === callId) ?? sample.calls[0]
  const sc = useMemo(() => (result.ok ? scoreCall(result, call) : null), [result, call])

  if (!result.ok) {
    return (
      <div className="blocked">
        The current brief is blocked, so there is no agent to take calls. Fix the refusals above, or
        press Reset.
      </div>
    )
  }

  const measured = [...result.schema.metrics.map((m) => m.name), 'call_outcome', 'opt_out_requested', 'language']
  const good = sc.verdict === 'QUALIFIED'
  const pickLine = (n) => setLine((cur) => (cur === n ? null : n))

  const ruleRow = (t, kind) => {
    const triggered = kind === 'd' && t.status === 'pass'
    const label = kind === 'd' ? (triggered ? 'triggered' : t.status === 'fail' ? 'clear' : 'unknown') : t.status
    const inverted = triggered || (kind === 'q' && t.status === 'fail')
    return (
      <tr key={t.id} data-sel={t.line !== null && t.line === line}>
        <td className="mono">{t.id}</td>
        <td>{t.from_brief}<br /><span className="micro muted mono">{t.metric} {fmtCond(t)}</span></td>
        <td>{t.got === null ? '—' : String(t.got)}</td>
        <td>
          <span className="tag" data-refusal={inverted} data-unknown={t.status === 'unknown'}>{label}</span>
          {t.line !== null && (
            <button className="linkbtn micro" onClick={() => pickLine(t.line)} aria-label={`Show evidence for ${t.id} at line ${t.line}`}>
              line {t.line}
            </button>
          )}
        </td>
      </tr>
    )
  }

  return (
    <div>
      <div className="chips" role="group" aria-label="sample calls">
        {sample.calls.map((c) => (
          <button key={c.id} className="chip" aria-pressed={c.id === callId} onClick={() => { setCallId(c.id); setLine(null) }}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="scorer">
        <div>
          <p className="field-k">Transcript</p>
          <ol className="tx">
            {call.lines.map(([who, text], i) => (
              <li key={i} data-who={who} data-sel={i === line}>
                <span className="mono micro faint">{i}</span>
                <span className="mono micro tx-who">{who}</span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </div>

        <div style={{ minWidth: 0 }}>
          <p className="field-k">1 · Extracted metrics</p>
          <div className="tablewrap fit">
            <table>
              <thead><tr><th>Metric</th><th>Value</th><th>Evidence</th></tr></thead>
              <tbody>
                {measured.map((m) => {
                  const x = call.extract[m]
                  return (
                    <tr key={m} data-sel={!!x && x[1] === line}>
                      <td className="mono">{m}</td>
                      <td>{x ? String(x[0]) : <span className="tag" data-unknown="true">unknown</span>}</td>
                      <td>{x
                        ? <button className="linkbtn micro" onClick={() => pickLine(x[1])}>line {x[1]}</button>
                        : <span className="micro faint">never asked</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <p className="field-k" style={{ marginTop: 'var(--s4)' }}>2 · Contract, evaluated by code</p>
          <div className="tablewrap fit">
            <table>
              <thead><tr><th>Rule</th><th>From the brief</th><th>Got</th><th>Result</th></tr></thead>
              <tbody>
                {sc.disqualify.map((t) => ruleRow(t, 'd'))}
                {sc.qualify.map((t) => ruleRow(t, 'q'))}
              </tbody>
            </table>
          </div>

          <div className="outcome" data-refusal={!good} role="status">
            <p className="outcome-v">{sc.verdict}</p>
            <p className="small" style={{ marginBottom: 6 }}>{sc.reason}</p>
            <p className="micro mono" style={{ marginBottom: 0 }}>Next action: {sc.next}</p>
          </div>
        </div>
      </div>

      <CodePanel
        summary="Show the code shape: verdict precedence"
        code={PRECEDENCE}
        caption="Cut from src/engine/score.js at build time. Opted out beats disqualified beats a failed rule beats an unknown; QUALIFIED is reachable only when every rule passed on a measured value. The suite checks this over 5,000 random extractions."
      />
    </div>
  )
}
