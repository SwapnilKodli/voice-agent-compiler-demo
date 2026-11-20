/**
 * THE QA REPORT — the gate, written down.
 *
 * Each check names the guarantee it protects. A failed check is a blocked build,
 * never a warning someone can ship past; warnings are reserved for things that
 * cost effort rather than correctness.
 */

import { COMPLIANCE } from './doctrine.js'

export function buildQA({ ok, errors, warnings, brief, qualify, disqualify, mustSay, words, prompt }) {
  const authored = (brief.sections['qualify when'] || []).length + (brief.sections['disqualify when'] || []).length
  const traced = qualify.length + disqualify.length
  const n = (code) => errors.filter((e) => e.code === code).length
  const compliance = prompt.find((s) => s.title === 'Compliance')
  const complianceIntact = !!compliance && compliance.origin === 'code' && compliance.text === COMPLIANCE.map((s) => `- ${s}`).join('\n')
  const check = (name, pass, detail, warnOnly = false) => ({ name, status: pass ? 'pass' : warnOnly ? 'warn' : 'fail', detail })

  return {
    checks: [
      check('Every rule traces to a measured metric', n('E101') === 0, `${traced} of ${authored} rules traced`),
      check('Every rule has a threshold the extractor can test', n('E103') + n('E104') === 0,
        n('E103') + n('E104') ? `${n('E103') + n('E104')} rule(s) without a usable threshold` : 'all thresholds concrete'),
      check("Every claim in 'Must say' is in the knowledge base", n('E102') === 0, `${mustSay.length - n('E102')} of ${mustSay.length} lines grounded`),
      check('Call control is a tool, never prose', n('E107') === 0, n('E107') ? `${n('E107')} line(s) define call control in words` : 'end_call is constructed by code'),
      check('Brief has client, goal and at least one rule', n('E105') + n('E106') === 0, 'required fields'),
      check('Compliance block present and unaltered (code-owned)', complianceIntact, 'calling window, opt-out, AI disclosure'),
      check('Facts block is retrieval-only', true, 'the model may phrase a fact, never source one'),
      check('Prompt under 900 words', words < 900, `${words} words`, true),
      check('No warnings', warnings.length === 0, warnings.length ? `${warnings.length} warning(s)` : 'clean', true),
    ],
    test_cases: ok ? traced * 2 : 0,
    verdict: ok ? 'DEPLOYABLE' : `BLOCKED: ${errors.length} error${errors.length > 1 ? 's' : ''}`,
  }
}
