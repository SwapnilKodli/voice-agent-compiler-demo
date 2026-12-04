# RevsBot: Voice-Agent Compiler — demonstration build

**Browser-based reconstruction of RevsBot**, the voice-agent compiler I designed during my Revspot internship. The original agents handled 268,975 live calls; this demonstration does not place calls or run a live model. A
plain-language brief and a knowledge base go in. A deployable voice agent comes out: system prompt,
metrics schema, qualification contract and QA report.

This repository is a reconstruction of its architecture, rebuilt from scratch on synthetic data and
running entirely in the browser. The demo is a rebuild. The thinking is not.

The language model writes words. Code builds every structure. And the compiler refuses any
qualification rule it could not measure after the call. In the original project, a production-ready agent used to take 42
iterations over 17 days; the same class now ships in 14 iterations in under 90 minutes, across 10
agents for 7 clients.

> **Demonstration build.** Synthetic data throughout; no production data, client information, or
> proprietary logic. Reconstructed to show the architecture.

## What it demonstrates

Two invented clients, a real-estate developer booking site visits and a coaching institute booking
demo classes:

1. **Compile a brief.** A five-stage pipeline (parse, doctrine, phrase, construct, gate) builds four
   artifacts. Every segment of the system prompt is labelled with its origin: two are phrased by
   the model stand-in, and everything else is constructed by code.
2. **Break it.** Five one-click mutations, each refused with a named error that points to the line
   and says how to fix it:
   - a gut-feel rule ("seems genuinely interested"): **E101**, not measurable
   - an offer the knowledge base doesn't carry: **E102**, ungrounded claim
   - a vague threshold ("buy soon"): **E103**, no threshold
   - a deleted fact the brief relies on: **E102**
   - the hang-up written as prose: **E107**, call control as language
3. **Score a call.** Six synthetic transcripts, scored metric by metric with the evidence line for
   each value. The contract decides, after the call. Precedence is fixed: opted out, then
   disqualified, then a failed rule, then an unknown, then qualified. Unknown never counts as yes.

## Architecture

```
src/engine/
  doctrine.js   what a call can measure; compliance and call control, owned by code
  parse.js      brief and knowledge-base parsing, units, whole-token grounding
  compiler.js   the gate: brief + knowledge base -> artifacts, or named refusals
  prompt.js     the system prompt, assembled segment by segment with its origin
  qa.js         the QA report: each check names the guarantee it protects
  score.js      evaluating the contract against a call's extracted metrics
  samples.js    two briefs, six calls, and the five "break it" mutations
src/components/ the page
```

The code panels on the page are not copies. `CodePanel.jsx` imports the engine files as raw text
and cuts the regions between `// <name>` and `// </name>` markers at build time, so a panel cannot
drift from the code it describes. A test fails if a marker goes missing.

## Running it

```bash
npm install && npm run dev
npm test          # the compiler suite
```

The dev server serves the app under its base path, not at the server root, so open the URL the
CLI prints. `npm run build` produces `dist/`.

## Tests

`npm test` runs `tests/compiler.test.js`: 20 tests over the samples, every break, 3,000 mutated
briefs, hostile lines in every section, grounding edge cases, degenerate input, and 5,000 random
call extractions.

The suite separates two kinds of property, as the other demos do. **Brief-dependent** outcomes,
meaning which metrics and rules come out, change freely; that is the point of a compiler.
**Guarantees** must hold for any brief that compiles:
- every rule traces to a metric in the schema;
- no rule is a feeling;
- every claim the agent must say is retrievable from the knowledge base as a whole token;
- compliance and call control are byte-identical to the code that owns them;
- nothing structural is authored by the model.

If some brief can break one of those and still compile, the gate was procedural rather than
structural, and that is the bug. The suite found one while this page was being built (below).

## What broke, and what it changed

**In production:** the signal that tells the telephony layer to end a call was written into the
prompt as an instruction in prose. The model treated it as language and said it, or paraphrased
it, instead of emitting the exact token the telephony layer listens for, so calls didn't end.
Nothing errored, because a sentence is a valid thing for a language model to produce. It became a
doctrine rule plus an automated gate: call control is a tool the compiler constructs, and a brief
that tries to define it in words is refused (E107).

**Here, by the suite:** the first version of the control-word pattern wrapped every alternative in
`\b` word boundaries. `\b` needs a word character on one side and `[` is not one, so `[END]` could
never match, and a brief saying "output [END] at the end" compiled. Bracketed markers now sit
outside the boundary group, and every control phrasing in every brief section is a test.

## What this architecture does not solve

- **The doctrine comes first.** It has to know a signal before any brief can use it, so a new kind
  of qualification is a doctrine change, not a brief edit.
- **Compiling isn't sounding right.** Passing compile says nothing about tone. The fourteen
  iterations that remain are the human part: tone, pacing, and how an objection lands.
- **Patterns are brittle.** This reconstruction matches rules to signals with patterns, which is
  legible but brittle to unseen phrasing. A missed paraphrase is refused rather than misread,
  which is the right failure, but still a failure.
- **Measurable isn't measured correctly.** The compiler proves every rule is measurable, not that
  the extractor measures it correctly.
- **Testable isn't right.** It enforces that "budget is at least 80 lakh" is testable, not that 80
  lakh was the number that predicts a sale.

## Constraints this build holds to

- **No backend, no API calls, no keys, and zero network requests.** The compiler and the scoring
  run in the page, and the two fonts are bundled with it.
- **There is no model here.** The two model-authored segments come from a deterministic stand-in
  phraser, labelled as such on the page, so the same brief always compiles to the same artifacts.

## Publication boundaries

This demonstration uses invented briefs and transcripts and a deterministic model stand-in. It is not a release of the original employer system. Review ownership, employment agreements, historical commits and all employer-derived details before publishing the source.

## Deployment

Pushing to `main` runs the tests, builds, and publishes to GitHub Pages. In the repository settings,
set **Pages → Source: GitHub Actions**. `vite.config.js` sets
`base: process.env.VITE_BASE ?? '/voice-agent-compiler-demo/'`. Set `VITE_BASE=/` to serve from a
domain root instead. On Windows Git Bash, prefix it with `MSYS_NO_PATHCONV=1`, or Git Bash rewrites
the `/` into a Windows path and the page deploys blank.
