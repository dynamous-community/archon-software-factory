// Land gate, before its agent: does an operator's earlier ruling to land this change still
// cover the change as it is now? It reads the item's answers, its runs and git. It judges
// nothing an agent must judge, and changes nothing.
//
// The ruling is the latest answer to an ask of a landing stage (this gate or the land stage)
// on the item. Only one that chose `land` can be carried out. It covers the change now when:
//   - it was given on the same change (the asking run's result names the same `change`);
//   - the head is the commit the ask showed (the asking run's result `head`), or every commit
//     since on the change's own first-parent line is a base-merge (a merge whose merged-in
//     side is on the landing branch) and either
//       - the lines the change itself adds and removes are the same as at that commit, but for
//         whole files it no longer touches, which now hold the landing branch's version
//         (`own-diff.ts`): the change only shrank toward the landing branch there; or
//       - they differ, and git merged every one of those merges by itself: `git show
//         --remerge-diff` is empty, so nobody wrote a line of the merge; or
//       - they differ and some merge was resolved by hand: then it covers only if the gate's
//         agent judges that the resolutions (`resolutions`, the remerge diffs) only reconcile
//         the change's own edits with the landing branch. `judge` says so; the end step
//         carries the ruling only when the agent's `resolution` is `reconciles`;
//   - no earlier run of this gate carried it out at this same head. A ruling is carried out
//     once per head: when the landing it started missed and the change comes back at the same
//     head, the operator is asked, so a loop of landings that keep missing reaches a person.
//     A catch-up since gives a new head, and every catch-up needs the landing branch to have
//     moved, so carrying it again there is progress, not a loop.
// What catch-up found on the change that was never approved (`unapproved`) is covered by no
// ruling given before it, and the gate asks whatever the land policy says.
// Anything else, or anything it cannot read, does not cover, and the gate asks.
//
// What it does not establish is left to the gate's agent, which reads the host: that the
// checks are green, that no line of the land policy fails that did not fail when the operator
// ruled (or fails only because of the commits this covers), that no review came in since,
// and that the answer's own words set no condition the change does not meet.
//
// Input: `onto`, the branch the change lands on; `change`, where the change is proposed.
// Output: `covers`, the `ruling` it read (null when no landing ask was answered), the `head`,
// the `commits` since the ruled head, `judge` with the `resolutions` the gate's agent must
// judge before the ruling covers, and `text` for the gate's prompt.
import { execFileSync } from 'node:child_process';
import { emit, input, item, runId, runResult } from 'archon:script';
import { landingTip } from '../../.shared/fetched.ts';
import { type Commit, commitsSince, handWritten, ownDiffers } from '../../.shared/own-diff.ts';

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const short = (sha: string | null) => (sha ?? '').slice(0, 10);
const resultOf = (id: string): Record<string, unknown> | null => {
  try {
    const read = runResult(id);
    return read.result.kind === 'result' && read.result.value && typeof read.result.value === 'object'
      ? read.result.value as Record<string, unknown> : null;
  } catch { return null; }
};

const onto = `origin/${input('onto').trim()}`;
const tip = landingTip(input('onto').trim());
const change = input('change').trim();
const head = git('rev-parse', 'HEAD');
const read = item();
type Run = NonNullable<typeof read>['runs'][number];
type Answer = NonNullable<typeof read>['answers'][number];
type AskAnswer = Extract<Answer, { kind: 'ask' }>;
const runs: readonly Run[] = read?.runs ?? [];
const own = runs.find(run => run.id === runId());
const ours = (run: Run) => run.pack?.key === own?.pack?.key && (!own || run.startedAt < own.startedAt);
const landingRuns = new Map(runs.filter(run => ours(run) && ['landgate', 'land'].includes(run.pack?.workflow ?? '')).map(run => [run.id, run]));
// The head the asking run's ask showed: both landing stages record it in their result. A
// run's checkout commit is not it: the land stage ends on a merge onto the landing branch.
const headOf = (run: Run) => { const head = resultOf(run.id)?.head; return typeof head === 'string' && head ? head : null; };

const latest = (read?.answers ?? [])
  .filter((a): a is AskAnswer => a.kind === 'ask' && !a.withdrawn && a.answer !== null && landingRuns.has(a.runId))
  .sort((a, b) => a.at.localeCompare(b.at))
  .at(-1);
const asking = latest ? landingRuns.get(latest.runId)! : null;
const ruling = latest && asking ? {
  ref: latest.ref,
  run: latest.runId,
  stage: asking.pack?.workflow ?? asking.workflow,
  option: latest.chosen?.id ?? 'other',
  text: latest.answer?.text ?? '',
  at: latest.at,
  head: headOf(asking),
} : null;

// What the last catch-up on this change found that no approval covers (catchup.ts), until an
// operator has answered a landing ask since: those asks show it, so the answer covers it.
const caughtUp = runs
  .filter(run => ours(run) && run.pack?.workflow === 'catchup' && run.status === 'completed' && resultOf(run.id)?.change === change)
  .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  .at(-1);
const unapproved = caughtUp && !(latest && latest.at > caughtUp.startedAt)
  ? String((resultOf(caughtUp.id)?.compared as { unapproved?: unknown } | undefined)?.unapproved ?? '') : '';

const not = (why: string, commits: Commit[] = []) =>
  ({ covers: false, judge: false, resolutions: '', unapproved, ruling, head, commits, why });
// The text a resolution prompt reads stays bounded; past it the agent is told what was cut.
const RESOLUTIONS_CAP = 40_000;

const judged = (() => {
  if (unapproved) return not(unapproved);
  if (!ruling) return not('No operator has answered an ask of the land gate or the land stage on this item.');
  if (ruling.option !== 'land') return not(`The latest answer to a landing ask chose \`${ruling.option}\`, not \`land\`.`);
  if (!ruling.head) return not(`The ${ruling.stage} run the operator answered (${ruling.run}) recorded no commit, so what the ruling covered cannot be established.`);
  const ruledChange = String(resultOf(ruling.run)?.change ?? '').trim();
  if (!ruledChange || ruledChange !== change) return not(`The ruling was given on ${ruledChange || 'a change the asking run did not record'}, and this gate reads ${change || 'no change'}.`);
  const carried = runs.find(run => ours(run) && run.pack?.workflow === 'landgate' && run.outcome === 'land'
    && (resultOf(run.id)?.ruled as { ref?: unknown } | undefined)?.ref === ruling.ref && headOf(run) === head);
  if (carried) return not(`Gate run ${carried.id} already carried this ruling out at this head, and the change came back unchanged: a ruling is carried out once per head.`);
  const covered = (why: string, commits: Commit[] = []) => ({ covers: true, judge: false, resolutions: '', unapproved, ruling, head, commits, why });
  if (ruling.head === head) return covered('The head is the commit the operator ruled on.');
  const commits = commitsSince(ruling.head, head, tip);
  if (!commits) return not(`The head no longer contains ${short(ruling.head)}, the commit the operator ruled on: it was never pushed, or the branch was rewritten.`);
  if (!commits.length) return not(`No commit between ${short(ruling.head)} and the head could be listed.`);
  const others = commits.filter(c => c.kind !== 'base-merge');
  if (others.length) return not(`${others.length} commit(s) since the ruling are not merges of ${onto}.`, commits);
  const compared = ownDiffers(ruling.head, head, tip);
  if ('error' in compared) return not(`What the change itself does could not be compared: ${compared.error}`, commits);
  const took = compared.dropped.length
    ? `, but for ${compared.dropped.slice(0, 8).join(', ')}, which it no longer touches: the merges took ${onto}'s version there, so the change only shrank and the ruling carries over`
    : '';
  if (!compared.files.length) return covered(`Every commit since the ruling merges ${onto} in, and the change itself adds and removes the same lines${took}.`, commits);
  // What the change does differs. Whatever git merged by itself nobody wrote; what someone
  // resolved by hand is what the gate's agent must judge.
  const resolved: string[] = [];
  for (const c of commits) {
    const remerge = handWritten(c.sha);
    if (remerge === null) return not(`The resolution of merge ${short(c.sha)} could not be read.`, commits);
    if (remerge) resolved.push(`### Merge ${short(c.sha)}: ${c.subject}\n\n${remerge}`);
  }
  const files = compared.files.slice(0, 8).join(', ');
  if (!resolved.length) return covered(`Every commit since the ruling merges ${onto} in, and git merged each by itself (no hand resolution); the change's own lines moved in ${files} only by those merges.`, commits);
  let text = resolved.join('\n\n');
  if (text.length > RESOLUTIONS_CAP) text = `${text.slice(0, RESOLUTIONS_CAP)}\n\n[cut: ${text.length - RESOLUTIONS_CAP} more characters of resolutions; read the rest with \`git show --remerge-diff\` on the merges above]`;
  return { covers: false, judge: true, resolutions: text, unapproved, ruling, head, commits,
    why: `Every commit since the ruling merges ${onto} in, but ${resolved.length} of them were resolved by hand and changed what the change itself adds and removes in ${files}. The ruling carries over only if those resolutions only reconcile the change's own edits with ${onto}.` };
})();

const text = [
  judged.ruling
    ? `The operator's latest answer to a landing ask on this item: ${judged.ruling.ref}, on ${judged.ruling.stage} run ${judged.ruling.run}, at ${judged.ruling.at}, chose \`${judged.ruling.option}\`${judged.ruling.text ? `: "${judged.ruling.text}"` : ''}. It was given at ${short(judged.ruling.head) || 'no recorded commit'}; the head is ${short(head)}.`
    : '',
  ...judged.commits.map(c => `- ${short(c.sha)} ${c.kind}: ${c.subject}`),
  `${judged.covers ? 'It covers the commits' : judged.judge ? 'It covers the commits only if the resolutions below only reconcile' : 'It does not cover the change as it is'}: ${judged.why}`,
  judged.judge ? `\nThe hand-written part of each merge since the ruling, as \`git show --remerge-diff\` reads it:\n\n${judged.resolutions}` : '',
].filter(Boolean).join('\n');

emit({ ...judged, text });
