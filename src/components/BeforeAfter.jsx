import React from 'react'

/**
 * Two rows of ticks, one per iteration. The counts and durations are the
 * production numbers; the tick is the unit, so the difference is read as a
 * length rather than a percentage.
 */
function Row({ n, label, sub, faint }) {
  return (
    <div className="ba-row">
      <div className="ba-k">
        <span className="ba-n">{label}</span>
        <span className="micro muted">{sub}</span>
      </div>
      <div className="ba-ticks" data-faint={faint} role="img" aria-label={`${n} iterations`}>
        {Array.from({ length: n }, (_, i) => <i key={i} />)}
      </div>
    </div>
  )
}

export default function BeforeAfter() {
  return (
    <div>
      <div className="ba">
        <Row n={42} label="42 iterations" sub="over 17 days, tuned by test calls" faint />
        <Row n={14} label="14 iterations" sub="in under 90 minutes, through the compiler" />
      </div>
      <p className="note">
        Before the compiler, a new agent was tuned by editing a prompt, placing test calls,
        listening, and finding the next problem. A rule nobody could measure, a promise the client
        hadn't approved, or a threshold that meant different things on different days surfaced only
        on a live call. The compiler refuses all three before a single call is placed, so what is
        left to iterate on is how the agent sounds.
      </p>
    </div>
  )
}
