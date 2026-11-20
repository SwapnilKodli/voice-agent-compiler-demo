/**
 * SCORING A CALL — the contract decides, after the call.
 *
 * The agent never qualifies anyone mid-conversation. A post-call extractor turns
 * the transcript into metric values; this function evaluates the contract
 * against them. Precedence is fixed and checked by the suite:
 *
 *   opted out  >  disqualified  >  a failed rule  >  an unknown  >  qualified
 *
 * Unknown is not a pass. A metric nobody measured is never treated as yes,
 * because a wrong cautious verdict costs one follow-up call and a wrong
 * confident one sends a salesperson to someone who was never going to buy.
 */

export function evaluate(rule, value) {
  if (value === undefined || value === null) return 'unknown'
  let pass
  if (rule.op === '>=') pass = value >= rule.value
  else if (rule.op === '<=') pass = value <= rule.value
  else if (rule.op === 'in') pass = rule.value.map(String).includes(String(value))
  else pass = value === rule.value
  return pass ? 'pass' : 'fail'
}

export function scoreCall(result, call) {
  const read = (name) => (call.extract[name] ? { v: call.extract[name][0], line: call.extract[name][1] } : null)
  const test = (r) => {
    const x = read(r.metric)
    return { ...r, got: x ? x.v : null, line: x ? x.line : null, status: evaluate(r, x ? x.v : null) }
  }
  const qualify = result.contract.qualify_when_all.map(test)
  const disqualify = result.contract.disqualify_when_any.map(test)
  const optOut = read('opt_out_requested')

  // <precedence>
  let verdict, reason, next
  if (optOut && optOut.v === true) {
    verdict = 'OPTED OUT'
    reason = 'The person asked not to be called.'
    next = 'Number marked do-not-call. No further contact.'
  } else if (disqualify.some((r) => r.status === 'pass')) {
    const r = disqualify.find((x) => x.status === 'pass')
    verdict = 'DISQUALIFIED'
    reason = `${r.id}: ${r.from_brief}.`
    next = 'Route out of this pipeline.'
  } else if (qualify.some((r) => r.status === 'fail')) {
    const r = qualify.find((x) => x.status === 'fail')
    verdict = 'NOT QUALIFIED'
    reason = `${r.id} failed: ${r.metric} = ${r.got}, needs ${fmtCond(r)}.`
    next = "Move to nurture; don't book."
  } else if (qualify.some((r) => r.status === 'unknown')) {
    const miss = qualify.filter((x) => x.status === 'unknown').map((x) => x.metric)
    const list = miss.length > 1 ? `${miss.slice(0, -1).join(', ')} and ${miss[miss.length - 1]}` : miss[0]
    verdict = 'NOT QUALIFIED'
    reason = `Fail-closed: ${list} ${miss.length > 1 ? 'were' : 'was'} never measured, and unknown never counts as yes.`
    next = `Schedule a follow-up call to ask about ${list}.`
  } else {
    verdict = 'QUALIFIED'
    reason = 'Every rule passed on measured evidence.'
    next = 'Confirm the agreed slot and send a reminder.'
  }
  // </precedence>
  return { qualify, disqualify, verdict, reason, next }
}

export function fmtCond(r) {
  const v = Array.isArray(r.value) ? r.value.join(' or ') : String(r.value)
  return r.op === '==' ? `= ${v}` : r.op === 'in' ? `one of ${v}` : `${r.op} ${v}`
}
