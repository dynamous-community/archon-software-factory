// What one run of a landing stage (landgate, land) ended with, as the result the pack's
// bindings read. It maps the agent's ending to the outcome the bindings route on and
// passes the asks along. It judges nothing. The options of an ask are the stage's
// `returns.options`. The merge and the landing branch are recorded on the item by the
// engine, when the land stage's `archon forge pr.merge` is applied.
//
// Inputs: `landing`, land only, what the last land run on the item ended with; `order`, land only, the
// landing order the operator accepted; `stage`, the workflow's name; `last`, what the stage's agent ended with; `change`,
// where the change is proposed; `delivered`, gate only, what the host round ended with, with the project's full test run in its `full_run`; `land_gate`, gate only, the pack
// setting of that name; `unchecked`, gate only, the commits on the head no approving check
// read (unchecked.ts); `ruling`, gate only, the operator's last answer on landing and whether it
// covers the head (landgate/scripts/ruling.ts); `noticed`, land only, what the checks noticed, carried to the
// discoveries drain that starts when the change has landed; `merged`, land only, what the
// merge node did when the agent decided to merge on a host, whose outcome then replaces the
// agent's `merge`; `combined`, land only, the combined-tree check: `pushed` ends
// the stage `moved`, and a change that is behind because that check failed is told to fix what it
// showed; `held`, land only, the read of the
// landing branch, which ends the stage `held`, waiting on the branch, while it is red; `onto`, the
// landing branch, and `already`, land only, the read of whether the change was merged before the
// stage began. An ending that would ask reads that again first (`.shared/merged.ts`): a change
// that is merged by then asks nobody. The gate ends `merged`, which starts the land stage, and
// the land stage ends `landed`.
import { execFileSync } from 'node:child_process';
import { emit, input, runResult } from 'archon:script';
import { REGENERATE_IN_MERGE } from '../bring-up-to-date.ts';
import { complexityLine, withComplexity } from '../complexity-line.ts';
import { checksWait, elsewhere } from '../checks-wait.ts';
import { type FullRun, fullRunLine, settled } from '../full-run.ts';
import { type Merged, readMerged } from '../merged.ts';
const parse = (name: string) => { try { return JSON.parse(input(name) || 'null'); } catch { return null; } };
const stage = input('stage').trim();
const last = parse('last') ?? {};
const change = input('change').trim();
const onto = input('onto').trim();
const gate = stage === 'landgate';

// The gate's judgment under the land policy, and the one switch that decides whether it is
// acted on: with `land_gate: policy` a change the policy lets land starts the land stage.
// With anything else the gate is a shadow: it asks every time and records the judgment.
// The gate lists the policy lines that fail; the verdict is derived from that list, so the
// two can never disagree. No policy named, or any line failed or unestablished: ask.
const failed: { line?: string; why?: string }[] = Array.isArray(last.failed) ? last.failed : [];
const would = gate ? (last.policy === 'named' && failed.length === 0 ? 'land' : 'ask') : '';
const failedText = last.policy !== 'named' ? 'no land policy is named'
  : failed.map(f => `${String(f.line ?? '').trim()}: ${String(f.why ?? '').trim()}`).join('; ');
const shadow = gate && input('land_gate').trim() !== 'policy';
// An operator's ruling is not the policy's judgment, so `land_gate` does not hold it back: the
// gate carries out an earlier answer `land` when the ruling step found it covers the commits,
// or covers them once hand-resolved merges are judged and the agent judged they only
// reconcile, and the agent found it still holds on the host. Any one missing, and the gate asks.
const ruling = gate ? parse('ruling') : null;
const reconciled = ruling?.judge === true && last.resolution?.verdict === 'reconciles';
// What catch-up found on the change that no approval covers, until an operator has answered a
// landing ask since. Neither an earlier ruling nor the policy lands that: the gate asks, and
// this text is in the ask.
const unapproved = String(ruling?.unapproved ?? '');
// Gate only: the project's full test run of this change, as the host round left it. One that did
// not pass is an operator's to weigh, whatever the policy says, and an earlier ruling covers it
// only when the ask that was answered showed it as it stands now.
const fullRun: FullRun | null = gate ? parse('delivered')?.full_run ?? null : null;
const unproved = fullRun !== null && !settled(fullRun) && !(ruling?.ruling?.option === 'land' && shownBefore(fullRun, ruling.ruling.run));
const carried = gate && (ruling?.covers === true || reconciled) && ruling.ruling && last.ruling?.holds === true && !unproved ? ruling.ruling : null;
const merged = gate ? null : parse('merged');
// The head this run read, which an ask it leaves shows: a later gate reads a ruling against it.
// The land stage reads it from the combined-tree check, which merged that head in.
const readHead = gate ? String(parse('unchecked')?.head ?? '') : String(parse('combined')?.head ?? merged?.head ?? '');
// Land only: the landing branch is red and this change is not its repair. The stage waits on
// the branch, and `land-after-branch-green` starts it again once a commit since the red one
// (`since_commit`) is the newest that finished there and is green: the rule that held it. A
// wait for a green head would go on for as long as changes land faster than the checks run.
// A day of red makes the wait overdue, which attention lists.
const held = gate ? null : parse('held');
// Land only: the change was already merged when the stage began; the landing ends `landed`.
const already: Merged | null = gate ? null : parse('already');
// Land only: the change on the host is not at the approved commit, so nothing was checked or merged.
const pushed = !gate && parse('combined')?.result === 'pushed';
// Land only: the landing order the operator accepted (land/scripts/order.ts). `later` holds the
// item, and catch-up starts when the hold ends.
const order = gate ? null : parse('order');
const isHeld = held?.outcome === 'held';
const BRANCH_WAIT_MINUTES = 24 * 60;
// Land only: the change's checks are still running. It waits on them at the pull request's
// head, and `land-after-checks` starts the stage again when they settle. When the forge
// names no head to wait at, it asks with what the forge said instead of waiting on nothing.
// The land agent ends `waiting` on running checks; the merge step ends it after taking a
// cleared draft out of draft, which starts the checks a draft skipped.
// An answer can name a run at another commit (`wait_at`), such as a branch with the landing branch
// merged in. A second wait at the same commit in a row asks: its checks had settled.
const waitAt = merged ? '' : String(last.wait_at ?? '').trim();
const waiting = !gate && !isHeld && String(merged?.outcome ?? last.outcome ?? '') === 'waiting';
const waited = !waiting ? { waits: [], why: '' } : waitAt ? waitElsewhere(waitAt) : checksWait(change, 'head');
const waits = isHeld
  ? [{ event: 'branch-green', about: { branch: String(held.branch) }, subject: null, since_commit: String(held.at), within_minutes: BRANCH_WAIT_MINUTES }]
  : waited.waits;
const decided = gate ? (carried ? 'land' : shadow || unapproved || unproved ? 'ask' : would) : already?.merged ? 'landed' : isHeld ? 'held' : order && order.outcome !== 'go' ? String(order.outcome) : pushed ? 'moved' : String(merged?.outcome ?? last.outcome ?? '');
const ended = decided === 'waiting' && !waits.length ? 'ask' : decided;
// An outcome that a binding hands on to the next stage leaves no ask.
const follows = (name: string) => ['land', 'merged', 'landed', 'moved', 'later', 'behind', 'returned', 'waiting', 'held'].includes(name);
// Before anyone is asked: the change may have merged while the stage ran, or by our own merge
// that the forge did not confirm. After such a merge the forge can lag, so it is read a few times.
const READS = merged?.outcome === 'stop' ? 4 : 1;
let unread = '';
let late: Merged | null = null;
for (let read = 1; !follows(ended) && !late?.merged && read <= READS; read += 1) {
  if (read > 1) await new Promise(resolve => setTimeout(resolve, 5_000));
  // An unread state keeps the ask, which says so.
  try { late = readMerged(change, onto); unread = ''; }
  catch (error) { unread = `Whether the change is already merged could not be read: ${error instanceof Error ? error.message : String(error)}`; }
}
const outcome = late?.merged ? (gate ? 'merged' : 'landed') : ended;
const handsOn = follows(outcome);
const merge = already?.merged ? already : late?.merged ? late : null;
const summary = merge ? merge.why : isHeld ? String(held.why ?? '') : [
  carried ? `Carried out the operator's ruling ${carried.ref} (answered \`land\` at ${carried.at}${carried.text ? `: "${carried.text}"` : ''}) instead of asking again. ${ruling.why} ${String(last.ruling?.why ?? '')}` : '',
  String(order?.why ?? ''),
  pushed ? `The change is at ${readHead} on the host, and what was approved is ${parse('combined').approved}. Nothing was merged; catch-up reads what the host has.` : '',
  String(gate ? last.why ?? '' : last.summary || last.stop || ''),
  String(merged?.said ?? ''),
  waited.why ? `It could not wait on the checks: ${waited.why}` : '',
].filter(Boolean).join(' ');
// Behind because the combined tree failed: the builder fixes what the check showed, not
// only the conflicts.
const combinedFailed = !gate && parse('combined')?.result === 'failed';
const shadowed = !shadow ? ''
  : would === 'land' ? `Shadow: the land policy would have landed this without asking: every line holds. ${summary}`
  : `Shadow: the land policy would have asked, because: ${failedText || summary}`;

// An ask this script writes, in the form the stage's agent writes one (`asks: true`). One with
// no recommendation carries the reason in the recommendation's place (`option: null`).
type Ask = { question: string; context: string; recommendation: { option: string | null; why: string } | null; artifacts: unknown[] };
const recommended = (a: Ask) => `Recommended: ${a.recommendation?.option ?? 'none'}. ${a.recommendation?.why ?? ''}`;
// One ask per run. An answer's option decides what starts, and a set whose answers chose
// different options starts nothing (the engine starts an option's binding only when every
// answered ask chose it). So the stage's questions go to the operator as one ask, each
// with its context and recommendation, and one answer picks the route for the change.
const asOne = (all: Ask[]): Ask[] => {
  if (all.length < 2) return all;
  const options = [...new Set(all.map(a => a.recommendation?.option ?? null))];
  const agreed = options.length === 1 ? options[0] : null;
  return [{
    question: `${stage} left ${all.length} questions. Choose one route for the change, and say in your answer what you decide on each.`,
    context: all.map((a, i) => [`Question ${i + 1}: ${a.question}`, a.context, recommended(a)].filter(Boolean).join('\n\n')).join('\n\n'),
    recommendation: {
      option: agreed,
      why: agreed
        ? all.map(a => a.recommendation?.why).filter(Boolean).join(' ')
        : `the questions recommend different routes (${options.map(o => o ?? 'none').join(', ')}), so the answer has to pick one.`,
    },
    artifacts: all.flatMap(a => a.artifacts),
  }];
};
const left = handsOn ? [] : asOne(last.asks ?? []);
// An ending that hands nothing on stops the item, so it always tells an operator.
if (!handsOn && left.length === 0) {
  left.push({
    question: gate ? 'This change is ready. May it land?' : 'Landing this change stopped. What should happen to it now?',
    context: [`${stage} ended as ${outcome} and attached no question.`, shadow ? '' : summary, String(last.for_next ?? '')].filter(Boolean).join(' '),
    recommendation: { option: null, why: 'the stage left no question, so no judgment of the options exists.' },
    artifacts: [],
  });
}
// Gate only: the open changes that should land before this one. An answer `land` accepts them,
// and the land stage keeps the order. Only an ask shows it, so only an ask hands it on.
const landsAfter = gate && left.length ? [...new Set((last.lands_after ?? []).map((url: unknown) => String(url).trim()))].filter(url => url && url !== change) : [];
const inOrder = !landsAfter.length ? '' : [
  '**Landing order.** This change lands after:',
  ...landsAfter.map(url => `- ${url}`),
  '',
  'An answer `land` accepts this order: the land stage holds the item until each of them has merged, and then lands this change. To land it sooner after that, withdraw the hold (`archon hold list` shows it).',
].join('\n');
const runLine = fullRun ? fullRunLine(fullRun, change, readHead) : '';
const asks = left.map(a => ({ ...a, context: [unapproved, runLine, a.context, inOrder, unread, shadowed].filter(Boolean).join('\n\n') }));

// What the builder reads beside the operator's answer when the answer sends the change
// back: the answer carries only the question, the words and the option chosen, so the
// ask's context, with the choices it names, and its recommendation go here.
const asked = asks.length ? [
  '## What this stage asked the operator',
  ...asks.map(a => [`**${a.question}**`, a.context, recommended(a)].filter(Boolean).join('\n\n')),
  'The operator\'s answer is among the decisions you were given. Carry it out.',
].join('\n\n') : '';
const said = [isHeld ? held.why : '', last.returned, last.stop, merged?.outcome === 'stop' ? merged.said : '', gate ? last.why : ''].map(text => String(text ?? '').trim()).filter(Boolean).join('\n\n');
// The item's complexity, beside every ask this run leaves and in the summary attention shows.
const complexity = asks.length ? complexityLine() : '';
emit({
  ...last,
  outcome,
  change,
  head: readHead,
  // Land only, for the stages the change comes back to: its landing branch when it is not the
  // item's own (onto.ts), and the commit the approval covers (catchup.ts).
  ...(gate ? {} : { land_on: onto === process.env.BASE_BRANCH ? '' : onto, approved: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), ordered: order?.ordered === true }),
  waits,
  summary: [complexity, summary, runLine].filter(Boolean).join(' '),
  // What the builder gets when the change goes back: from the land stage, or from an
  // operator who answered `send-back`, whose answer the builder is given beside it.
  returned: ['land', 'merged', 'landed', 'moved', 'later'].includes(outcome) ? '' : outcome === 'behind' && combinedFailed ? [
    `The change is proposed at ${change}`,
    `It was approved, but merged into its landing branch as it is now, the tree fails the project's combined-tree check:\n\n${said}`,
    `Merge the landing branch into the change's branch, then fix what the check shows, and nothing more. ${REGENERATE_IN_MERGE} Do not rebase and do not force-push. Commit and push it to where the change is proposed. The change then goes through the host round and the land gate again, because it changed.`,
  ].join('\n\n') : outcome === 'behind' ? [
    `The change is proposed at ${change}`,
    `It was approved and is sound, but its landing branch moved and it no longer merges:\n\n${said}`,
    `Merge the landing branch into the change's branch and resolve the conflicts. ${REGENERATE_IN_MERGE} Change nothing else: what was approved is the change as it is, and anything more sends it through the host round and the land gate again. Do not rebase and do not force-push. Commit the merge and push it to where the change is proposed.`,
  ].join('\n\n') : [
    `The change is proposed at ${change}`,
    gate ? `The land gate asked an operator, who sent it back. What the gate said:\n\n${said}` : `It did not land:\n\n${said}`,
    'Commit on the same branch and push it to where the change is proposed, so the host looks again.',
    asked,
  ].filter(Boolean).join('\n\n'),
  noticed: (gate ? parse('delivered')?.noticed : parse('noticed')) ?? [],
  // Gate only. `would` is what the land policy decided; `shadow` says nothing acted on it.
  // `ruled` is the operator ruling carried out instead of an ask, or null.
  ...(gate ? { would, shadow, ruled: carried, lands_after: landsAfter, ...(fullRun ? { full_run: fullRun } : {}), ...gateMetrics() } : {}),
  asks: withComplexity(asks, complexity),
});

/** Whether the ask of the run `asking` showed this full run as it stands now. */
function shownBefore(run: FullRun, asking: string): boolean {
  const read = runResult(asking);
  const shown = read.result.kind === 'result' ? (read.result.value as { full_run?: FullRun } | null)?.full_run : undefined;
  return shown?.url === run.url && shown.state === run.state && shown.head === run.head;
}

function waitElsewhere(commit: string) {
  const before = parse('landing');
  const again = before?.outcome === 'waiting' && (before.waits ?? []).some((wait: { about?: unknown }) => wait.about === commit);
  const why = again ? `The checks at ${commit} had settled, and the land stage still read them as running.` : elsewhere(commit, readHead);
  return why ? { waits: [], why } : checksWait(change, { revision: commit });
}

// Gate only. `sf.landgate_ruling_carried`, when an earlier ruling covered the commits (or did once
// its hand resolutions were judged): 1 when
// the gate carried it out, 0 when the agent found it no longer holds and asked.
// `sf.landgate_unchecked_commits` counts the commits no approving check read, split
// by whether the head moved and what the policy decided; only when there was an approved
// commit to compare with.
function gateMetrics() {
  const subject = change || null;
  const unchecked = parse('unchecked') ?? {};
  const compared = unchecked.outcome === 'same' || unchecked.outcome === 'moved';
  const records = [
    { name: 'sf.landgate_would_land', unit: 'changes', subject, kind: 'count', value: would === 'land' ? 1 : 0 },
    ...(ruling?.judge === true ? [{ name: 'sf.landgate_resolution_reconciles', unit: 'changes', subject, kind: 'count', value: reconciled ? 1 : 0 }] : []),
    ...(ruling?.covers === true || ruling?.judge === true ? [{ name: 'sf.landgate_ruling_carried', unit: 'changes', subject, kind: 'count', value: carried ? 1 : 0 }] : []),
    ...(compared ? [{ name: 'sf.landgate_unchecked_commits', unit: 'commits', subject, kind: 'count', value: Array.isArray(unchecked.commits) ? unchecked.commits.length : 0 }] : []),
  ];
  return {
    metrics: records,
    metric_dimensions: records.map(r => r.name === 'sf.landgate_unchecked_commits' ? { moved: String(unchecked.outcome === 'moved'), would } : {}),
  };
}
