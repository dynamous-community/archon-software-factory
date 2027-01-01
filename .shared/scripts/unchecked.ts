// Land gate, before its agent: which commits on the change's head no approving check read.
// It reads the item's runs and git: the commit the last check that approved the change read,
// the head this run's checkout is at, and each commit between them on the change's own
// first-parent line, with what it is. The gate states this in its ask and judges the land
// policy's checks line from it. It judges nothing itself and changes nothing.
//
// Each commit is one of:
//   base-merge  a merge whose merged-in side is on the landing branch;
//   host-fix    written by a build the host round started when it returned the change;
//   other       anything else, with `by` saying which run wrote it, and what started that
//               run, or that no run of the item has it (pushed outside the factory).
//
// Outcomes: `same`, the head is the approved commit; `moved`, it is not (`rewritten`: the
// head no longer contains the approved commit, so no commit is listed); `unrecorded`, a
// check approved but recorded no commit, so nothing can be compared; `none`, no check of
// this item approved the change.
//
// `own_unchanged`, with `moved` and not rewritten: the change's own lines against the landing
// branch are the same at the head as at the approved commit (own-diff.ts), so the commits
// since only brought the landing branch in and our checks read everything the change does.
// A file the change no longer touches at all counts as unchanged: it holds the landing
// branch's version, so no line of the change there went unread (`dropped`, own-diff.ts).
// The land policy's checks line counts such a head as read. Any own line that differs, from
// a new commit or from how a merge resolved a conflict, makes it false and is listed in
// `own_differs`.
//
// Input: `onto`, the branch the change lands on. Output: the facts, and `text` for the gate's
// prompt. The gate's last step counts the commits as `sf.landgate_unchecked_commits`.
import { execFileSync } from 'node:child_process';
import { emit, input, item, runId } from 'archon:script';
import { landingTip } from '../fetched.ts';
import { type Commit, commitsSince, ownDiffers } from '../own-diff.ts';

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const tryGit = (...args: string[]): string | null => { try { return git(...args); } catch { return null; } };
const contains = (commit: string, tip: string) => tryGit('merge-base', '--is-ancestor', commit, tip) !== null;
const short = (sha: string | null) => (sha ?? '').slice(0, 10);

const head = git('rev-parse', 'HEAD');
const read = item();
type Run = NonNullable<typeof read>['runs'][number];
const runs: readonly Run[] = read?.runs ?? [];
const own = runs.find(run => run.id === runId());
const ours = (run: Run) => run.pack?.key === own?.pack?.key;
const before = (run: Run) => !own || run.startedAt < own.startedAt;
const byId = new Map(runs.map(run => [run.id, run]));

// The commit a run's checkout ended on: its result's commit, else the commit its change size was measured at.
const commitOf = (run: Run) => run.resultCommit ?? run.changeSize?.commit ?? null;

// The land policy asks for the commit the checks approved, which can be older than the last
// check when that check returned the change or asked.
const approval = runs
  .filter(run => ours(run) && before(run) && run.pack?.workflow === 'stage-check' && run.outcome === 'approve')
  .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  .at(-1);
const approved = approval ? commitOf(approval) : null;

// What started a run, as `workflow:outcome`, or `workflow:answer:<option>` for an operator's answer.
const startedBy = (run: Run): string => {
  const cause = run.cause;
  if (!cause || !('runId' in cause)) return 'by hand';
  const from = byId.get(cause.runId);
  const name = from?.pack?.workflow ?? from?.workflow ?? cause.runId;
  if (cause.kind !== 'asks_settled') return `${name}:${from?.outcome ?? '?'}`;
  type Answer = NonNullable<typeof read>['answers'][number];
  const answer = read?.answers.find((a): a is Extract<Answer, { kind: 'ask' }> => a.kind === 'ask' && a.runId === cause.runId && Boolean(a.chosen));
  const chosen = answer?.chosen?.id;
  return `${name}:answer:${chosen ?? 'other'}`;
};

// Runs after the approval that ended on a commit, oldest first: the first whose commit holds
// a commit wrote it.
const writers = runs
  .filter(run => ours(run) && approval && before(run) && run.startedAt > approval.startedAt && commitOf(run))
  .sort((a, b) => (a.completedAt ?? a.startedAt).localeCompare(b.completedAt ?? b.startedAt));
const onto = `origin/${input('onto').trim()}`;
const tip = landingTip(input('onto').trim());

const written = (commit: Commit) => {
  const writer = writers.find(run => contains(commit.sha, commitOf(run)!));
  // Catch-up writes nothing: a commit it has first is one it took in from the host.
  const by = writer && writer.pack?.workflow !== 'catchup' ? `${writer.pack?.workflow ?? writer.workflow} after ${startedBy(writer)}` : 'no run of the item';
  const hostFix = commit.kind === 'other' && writer?.pack?.workflow === 'stage-build' && startedBy(writer) === 'stage-host:return';
  return { ...commit, kind: hostFix ? 'host-fix' : commit.kind, by };
};

const since = approved ? commitsSince(approved, head, tip) : [];
const rewritten = since === null;
const commits = (since ?? []).map(written);

const outcome = !approval ? 'none' : !approved ? 'unrecorded' : rewritten || commits.length ? 'moved' : 'same';
// Whether the change itself is the one the checks approved, when only commits came on top.
const ownDiff = outcome === 'moved' && !rewritten ? ownDiffers(approved!, head, tip) : null;
const ownUnchanged = ownDiff !== null && 'files' in ownDiff && ownDiff.files.length === 0;
const ownDiffer = ownDiff !== null && 'files' in ownDiff ? ownDiff.files : [];
const ownDropped = ownDiff !== null && 'dropped' in ownDiff ? ownDiff.dropped : [];
const at = `The head of this run's checkout is ${short(head)}.`;
const text = outcome === 'none'
  ? `${at} No check of this item approved the change, so no commit is one our checks approved.`
  : outcome === 'unrecorded'
  ? `${at} The last check that approved the change (run ${approval!.id}) recorded no commit, so whether the head is the commit it approved cannot be established.`
  : outcome === 'same'
  ? `${at} It is the commit the last check that approved the change read (run ${approval!.id}).`
  : rewritten
  ? `${at} The last check that approved the change (run ${approval!.id}) read ${short(approved)}, which the head no longer contains: it was never pushed, or the branch was rewritten. No check read what the head holds now.`
  : [
      `${at} The last check that approved the change (run ${approval!.id}) read ${short(approved)}. ${commits.length} commit(s) since then, which no check read:`,
      ...commits.map(c => `- ${short(c.sha)} ${c.kind}: ${c.subject} (by ${c.author}, written by ${c.by})`),
      ownUnchanged
        ? `The change's own lines against ${onto} are the same at the head as at ${short(approved)}${ownDropped.length ? `, but for ${ownDropped.join(', ')}, which it no longer touches and which hold ${onto}'s version` : ''}: the commits since only brought the landing branch in, so our checks read everything this change does.`
        : ownDiff && 'error' in ownDiff
        ? `Whether the change's own lines are the same as at ${short(approved)} could not be read (${ownDiff.error}), so the commits since count as unread.`
        : `The change's own lines differ from those at ${short(approved)} in: ${ownDiffer.join(', ')}. No check read that code.`,
    ].join('\n');

emit({
  outcome,
  text,
  approved: approval ? { run: approval.id, commit: approved } : null,
  head,
  rewritten,
  commits,
  own_unchanged: ownUnchanged,
  own_differs: ownDiffer,
});
