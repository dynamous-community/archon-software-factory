// What one run of a delivery stage (stage-build, stage-check, stage-host) ended with, as the
// result the pack's bindings read. It maps the agent's ending to the outcome the bindings
// route on, passes the asks along, and writes the round metrics. It judges nothing. The
// agents end in the outcomes the bindings route on, except a build's `built`, named here
// by the stage that reads the change next. The
// options of an ask are the stage's `returns.options`; no ask written here carries any.
//
// Inputs: `stage`, the workflow's name; `last`, what the stage's agent ended with; `change`,
// where the change is proposed; `returned`, what goes back to the builder when this run
// returns the change (in the build stage: what the builder was given, `null` on a first
// build), to which an ending with an ask adds the ask; `next`, build stage only, the stage that looks at the change after this build;
// `checked`, build and host stages, what the last check run on the item ended with; `limit`, the
// `limit` node's word on whether the start this ending needs is used up; `earlier_rounds`,
// check and host stages, the stage's earlier runs on the item since it was last planned; `exhausted`,
// check and host stages, what the `exhausted` node judged when the rounds are used up,
// with its `last_round` judgment, passed on as `last_round` and the `sf.last_round_would_narrow` metric.
// In the check stage, when the rounds are used up on a return and `last_round` says one
// narrowed round settles what is left, the stage ends `narrowed` and takes that round itself
// instead of asking, once since the item was last planned. The host stage records
// `last_round` only and asks: too few host cases were recorded to act on it there.
// `already`, build stage only, the read of whether the change was merged before the builder ran,
// which ends the stage `merged` with no build. A build that ends `already_holds` must name its
// evidence and have no change proposed; without either it ends in an ask.
// A host stage that ends `waiting` leaves a wait on the change's checks at the head the
// forge reports, which the `stage-host-after-checks` binding wakes when they settle.
// `full_run`, host stage only, what full-run-known.ts found; its `run` is the project's full test
// run this round read, and the agent's reading completes that record. `needed` is the agent's
// word on whether the change needs one, empty when it was not asked. A `ready` round of a change
// that needs a run and has none that stands ends `full_run`, which starts the full-run stage. So does
// one whose run failed because of another change in it; a run that tested this change alone cannot,
// so that reads as `broken`. A `broken` run is repeated once by itself, when it was the first run that ended
// red without this change's fault; after that the land gate asks. The land gate, the full-run stage and later
// host rounds read the record. A run is waited for at the commit it tests.
import { execFileSync } from 'node:child_process';
import { emit, input, recordChange } from 'archon:script';
import { type FullRun, testedAt } from '../full-run.ts';
import { checksWait } from '../checks-wait.ts';
import { complexityLine, withComplexity } from '../complexity-line.ts';
const parse = (name: string) => { try { return JSON.parse(input(name) || 'null'); } catch { return null; } };
const stage = input('stage').trim();
const last = parse('last') ?? {};
const said = String(last.outcome ?? '');
const already = parse('already');
const change = input('change').trim() || String(already?.change ?? '');
const given = input('returned').trim();
const returned = given === 'null' ? '' : given;
// The change a build proposed, recorded on the item. The engine then reads its merge from
// the forge when a run on the item ends, however it was merged (by the land stage, by hand,
// or with `gh pr merge`). Recording again replaces it.
if (stage === 'stage-build' && change) recordChange(change);
// Which run of the stage on the item this is since it was last planned, for the report, the
// rounds-used-up ask and the round metrics.
const round = (parse('earlier_rounds') ?? []).length + 1;
// The binding this ending would start has no starts left on the item, so it ends in an ask.
const usedUp = parse('limit')?.state === 'used_up';
// Rounds used up: the question, its context, the recommendation and `last_round` are the
// `exhausted` node's judgment. It names a declared option by schema, or `none`.
const judged = parse('exhausted');
const lastRound = judged?.last_round ?? null;
// One narrowed round in place of the ask, when the judgment says it settles every finding
// left and names the fix. Once since the item was last planned: an earlier round of this
// stage that carries `last_round` had its rounds used up already, and asked or narrowed then.
const earlier: { result?: { last_round?: unknown; outcome?: string; waits?: { about?: unknown }[] } | null }[] = parse('earlier_rounds') ?? [];
const narrowed = stage === 'stage-check' && usedUp && said === 'return' && lastRound?.would === 'narrowed-round'
  && String(lastRound.narrowed_to ?? '').trim() !== ''
  && !earlier.some(run => run.result?.last_round);

// Nothing to change ends the item with no check and no question, so the builder's word is not
// enough: it shows the evidence, and a change already proposed is an operator's to give up.
const evidence: unknown[] = Array.isArray(last.evidence) ? last.evidence : [];
const unproven = said !== 'already_holds' ? ''
  : change ? 'The builder says nothing needs to change, but a change is already proposed.'
  : evidence.length ? '' : 'The builder says nothing needs to change, but gave no evidence for it.';

// A build names the stage that reads the change next, which the build agent does not know.
const fullRun = stage === 'stage-host' ? fullRunNow() : null;
const goesToRun = said === 'ready' && (['needed', 'other'].includes(fullRun?.state ?? '') || (fullRun?.state === 'broken' && fullRun.reds === 1));
const outcome = already?.merged ? 'merged' : unproven ? 'ask' : narrowed ? 'narrowed' : usedUp ? 'ask'
  : stage === 'stage-build' && said === 'built' ? ({ host: 'built_for_host', land: 'built_for_land' }[input('next').trim()] ?? 'built')
  : goesToRun ? 'full_run' : said;
// The wait a host stage that ends `waiting` leaves: the pull request's checks at its head, or at
// the commit of a full run that still goes.
const waited = stage === 'stage-host' && outcome === 'waiting' ? waitForHost() : { waits: [], why: '' };
const { waits } = waited;
// An outcome that a binding hands on to the next stage leaves no ask. `waiting` hands on
// only through its wait: with none, an operator is asked.
const handsOn = ['built', 'built_for_host', 'built_for_land', 'approve', 'return', 'narrowed', 'behind', 'regenerate', 'full_run', 'replan', 'ready', 'merged', 'already_holds'].includes(outcome) || waits.length > 0;
// A narrowed round names the judgment it acted on, so whoever reads the item sees why no
// one was asked.
const summary = narrowed
  ? `The rounds are used up; the checks sent the change back once more for the fixes they named, instead of asking: ${String(lastRound.why ?? '').trim()} ${String(last.summary ?? '')}`.trim()
  : [!goesToRun ? '' : fullRun?.state === 'other'
      ? `The full test run ${fullRun.url} failed because of another change in it (${(fullRun.caused_by ?? []).join(', ') || 'not named'}), so this change goes into the next one.`
      : fullRun?.state === 'broken' ? `The full test run ${fullRun.url} proved nothing, and no change in it caused that, so it is repeated once. ${fullRun.said}`
      : 'The host has nothing against the change, so it goes to the full test run.',
    String((already?.merged && already.why) || last.summary || last.stop || '')].filter(Boolean).join(' ');

type Ask = { question: string; context: string; recommendation: { option: string | null; why: string } | null; artifacts: unknown[] };
// An ask this script writes, in the form the stage's agent writes one (`asks: true`). One with
// no recommendation carries the reason in the recommendation's place (`option: null`), and the
// engine shows it there.
const ask = (question: unknown, context: unknown[], option: string, why: unknown): Ask => ({
  question: String(question ?? ''),
  context: context.map(part => String(part ?? '').trim()).filter(Boolean).join('\n\n'),
  recommendation: option
    ? { option, why: String(why ?? '') }
    : { option: null, why: String(why ?? '').trim() || 'the stage gave no reason.' },
  artifacts: [],
});
const recommended = (a: Ask) => `Recommended: ${a.recommendation?.option ?? 'none'}. ${a.recommendation?.why ?? ''}`;
// One ask per run. An answer's option decides what starts, and a set whose answers chose
// different options starts nothing (the engine starts an option's binding only when every
// answered ask chose it). So the stage's questions go to the operator as one ask, each
// with its context and recommendation, and one answer picks the route for the change.
const asOne = (all: Ask[]): Ask[] => {
  if (all.length < 2) return all;
  const options = [...new Set(all.map(a => a.recommendation?.option ?? null))];
  const agreed = options.length === 1 && options[0] ? options[0] : '';
  return [{ ...ask(
    `${stage} left ${all.length} questions. Choose one route for the change, and say in your answer what you decide on each.`,
    all.map((a, i) => [
      `Question ${i + 1}: ${a.question}`,
      a.context,
      recommended(a),
    ].filter(Boolean).join('\n\n')),
    agreed,
    agreed
      ? all.map(a => a.recommendation?.why).filter(Boolean).join(' ')
      : `the questions recommend different routes (${options.map(o => o ?? 'none').join(', ')}), so the answer has to pick one.`,
  ), artifacts: all.flatMap(a => a.artifacts) }];
};
const left = narrowed ? null : judged?.ask;
const asks: Ask[] = left
  ? [ask(left.question, [`Round ${round}: the rounds this item is allowed without an operator are used up.`, left.context, judged.same_kind],
      left.recommendation?.option === 'none' ? '' : String(left.recommendation?.option ?? ''), left.recommendation?.why)]
  : handsOn ? [] : asOne(last.asks ?? []);
// An ending that hands nothing on stops the item, so it always tells an operator.
if (!handsOn && asks.length === 0) {
  asks.push(ask(
    'Work on this item stopped. What should happen to the change now?',
    [[`${stage} ended as ${usedUp ? said : outcome} and attached no question.`,
      unproven,
      usedUp ? 'That ending has started its next stage on this item as often as it may without an operator.' : '',
      outcome === 'waiting' ? `Its checks were still running, and there was nothing to wait on. ${waited.why}` : '',
      ...new Set([summary, String(last.stop ?? ''), String(last.for_next ?? '')])].filter(Boolean).join(' ')],
    '',
    'the stage left no question, so no judgment of the options exists.',
  ));
}

// What the builder reads beside the operator's answer when the answer sends the change
// back: the answer carries only the question, the words and the option chosen, so the
// ask's context, with the choices it names, and its recommendation go here.
const asked = asks.length ? [
  '## What this stage asked the operator',
  ...asks.map(a => [`**${a.question}**`, a.context, recommended(a)].filter(Boolean).join('\n\n')),
  'The operator\'s answer is among the decisions you were given. Carry it out.',
].join('\n\n') : '';
// What the builder is given in the narrowed round: the findings as returned, and the fix
// for each that the judgment named, with nothing else touched.
const narrowing = narrowed ? [
  '## The narrowed round',
  'The rounds this item is allowed are used up. The stage judged that one narrowed round settles every finding left, and sends the change back once more by itself instead of asking the operator. Make exactly these fixes and touch nothing else in the change:',
  String(lastRound.narrowed_to).trim(),
].join('\n\n') : '';
const count = (name: string, unit: string, value: number) => ({ name, unit, subject: change || null, kind: 'count', value });
// The ask does not carry `last_round`, so an operator's answer is not led by it.
// The item's complexity, beside every ask this run leaves and in the summary attention shows.
const complexity = asks.length ? complexityLine() : '';
emit({
  outcome,
  change,
  summary: [complexity, summary].filter(Boolean).join(' '),
  for_next: String(last.for_next ?? ''),
  returned: [returned, narrowing, asked].filter(Boolean).join('\n\n'),
  ...(stage === 'stage-build'
    // What the builder says it did about what it was given, nothing on a first build,
    // the change's description as it now reads, with the proof of each acceptance line, the
    // evidence that nothing needs to change, and what the last check noticed, for a landing
    // that `merged` starts.
    ? { reply: returned ? input('last') : '', description: String(last.description ?? ''), evidence, noticed: parse('checked')?.noticed ?? [] }
    : { noticed: last.noticed ?? parse('checked')?.noticed ?? [], round }),
  // What the host reading declined, for the discoveries drain after a landing.
  ...(stage === 'stage-host' ? { declined: last.declined ?? [] } : {}),
  asks: withComplexity(asks, complexity),
  ...(stage === 'stage-host' ? { waits } : {}),
  ...(fullRun ? { full_run: fullRun } : {}),
  ...(lastRound ? { last_round: lastRound } : {}),
  metrics: [
    ...(lastRound ? [{ ...count('sf.last_round_would_narrow', 'asks', lastRound.would === 'narrowed-round' ? 1 : 0), subject: `${change}#${stage}-round-${round}` }] : []),
    ...(outcome === 'ready' ? [count('sf.ended_ready', 'runs', 1)] : []),
    // One check round, as records for `archon metrics`: how many rounds the change has had
    // (latest wins per change), and what this round found (one record per round, so the
    // metric's sum is everything found and nothing is counted across runs here).
    ...(stage === 'stage-check' && change ? [
      count('sf.review_rounds', 'rounds', round),
      { ...count('sf.round_findings', 'findings', (last.findings ?? []).length), subject: `${change}#round-${round}` },
      { ...count('sf.round_notes', 'notes', (last.notes ?? []).length), subject: `${change}#round-${round}` },
    ] : []),
  ],
});

function waitForHost() {
  if (fullRun?.state !== 'running') return checksWait(change, 'head');
  const at = testedAt(fullRun);
  if (at === execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()) return checksWait(change, 'head');
  // Its checks had settled when this round started, so a second wait there would only repeat it.
  const before = earlier.at(-1)?.result;
  if (before?.outcome === 'waiting' && (before.waits ?? []).some(wait => wait.about === at))
    return { waits: [], why: `The checks at ${at} had settled, and the host round still read the full run there as running.` };
  return checksWait(change, { revision: at });
}

/** The record of the full run as this round leaves it, null when the project starts none. */
function fullRunNow(): FullRun | null {
  const known = parse('full_run');
  if (known?.state === 'run') {
    const run: FullRun = known.run;
    const read = last.full_run;
    if (run.state === 'not_started' || !read || read.state === 'none') return run;
    const state = read.state === 'other' && (run.members ?? []).length < 2 ? 'broken' : read.state;
    // Counted at the first reading only: the host round reads a `broken` run again when it had to wait for other checks.
    const reds = (run.reds ?? 0) + (run.state === 'running' && ['other', 'broken'].includes(state) ? 1 : 0);
    return { ...run, state, reds, said: String(read.said ?? ''), ...(state === 'other' ? { caused_by: read.caused_by ?? [] } : {}) };
  }
  const judged = known?.state === 'judged' ? known : parse('needed');
  if (said !== 'ready' || !known || !judged) return null;
  return {
    state: judged.needed ? 'needed' : 'not_needed', why: String(judged.why ?? ''), content: known.content, head: known.head, url: '', said: '',
    ...(judged.needed ? { onto: known.onto, reds: known.reds ?? 0, since: known.since ?? new Date().toISOString() } : {}),
  };
}
