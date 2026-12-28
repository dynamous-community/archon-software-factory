// Landed, before its agent: the checks that can prove the merge, on the branch it landed on.
// A push run at the merge commit itself may never finish: CI can cancel or replace it when a
// later push to the branch queues behind it. Every later commit of the branch contains the
// merge, so a run there that finished proves it as well. This lists the branch's commits
// from its tip down to the merge commit, newest first, with the checks at each, and stops
// below the newest one whose checks all finished without a cancelled one. It judges nothing:
// the agent reads which check the policy names.
//
// `wait_at` is the commit a wait settles on when the checks are still running: the oldest
// listed commit above the proof whose checks are pending, so the run that finishes first
// wakes the check; with no check reported anywhere yet, the merge commit. The verdict
// waits there, never on a commit the agent named.
//
// `never_checked` says that nothing is coming: no check at any commit since the merge, also
// after the host had time to start one, and none at the commits that landed before it. CI that
// runs on pull requests only reads that way, and a wait on the merge commit would never end.
//
// Inputs: `change`, where the change was proposed. Reads the forge and git, writes nothing.
import { execFileSync } from 'node:child_process';
import { emit, forge, input } from 'archon:script';
import { checksAt, checksOnceStarted, finished, started } from '../../.shared/branch-checks.ts';
import { fetchedBranch } from '../../.shared/fetched.ts';

/** How many of the branch's newest commits are read at most, besides the merge commit. */
const NEWEST = 15;

/** How many commits below the merge are read to tell whether pushes to the branch run checks. */
const BEFORE = 10;

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const change = input('change').trim();
if (!change) throw new Error('runs: no change was given');
const where = forge('resolve', { remote: change, web: true });
if (where.kind !== 'resolved' || where.subject?.kind !== 'pr')
  throw new Error(`runs: ${change} names no pull request on the forge (${JSON.stringify(where)})`);
const ref = { repo: where.repo, number: where.subject.number };
const read = forge('pr.view', { selector: { kind: 'number', ref } });
const branch = read.pr.base;
const merge = read.merge_commit ?? '';

if (read.pr.state !== 'merged' || !merge) {
  emit({ merged: false, branch, merge_commit: merge, tip: '', commits: [], proof: '', wait_at: '', never_checked: false, unlisted: 0, note: `Pull request ${ref.number} is ${read.pr.state}.` });
} else {
  const tip = fetchedBranch(branch);
  git('fetch', '-q', 'origin', merge);
  let contained = true;
  try { git('merge-base', '--is-ancestor', merge, tip); } catch { contained = false; }
  // Newest first: the branch's first-parent commits above the merge, then the merge itself.
  const above = contained && merge !== tip ? git('rev-list', '--first-parent', '--ancestry-path', `${merge}..${tip}`).split('\n').filter(Boolean) : [];
  const listed = [...above.slice(0, NEWEST), merge];
  const at = (revision: string) => ({ ...checksAt(ref, revision), subject: git('log', '-1', '--format=%s', revision) });
  const commits: ReturnType<typeof at>[] = [];
  for (const revision of listed) {
    commits.push(at(revision));
    if (finished(commits[commits.length - 1])) break;
  }
  // The merge commit is always read, also when a later commit already proves it; past the
  // newest fifteen it is the only older commit read, and its own finished run proves it.
  if (!commits.some(commit => commit.revision === merge)) commits.push(at(merge));
  // No check anywhere since the merge: either CI has not started yet, or it never will.
  let neverChecked = false;
  if (!commits.some(started)) {
    const before = git('rev-list', '--first-parent', `--max-count=${BEFORE + 1}`, merge).split('\n').slice(1);
    // With nothing before the merge to compare with, it cannot be told, so it waits.
    if (before.length && !before.some(revision => started(checksAt(ref, revision)))) {
      const read = checksOnceStarted(ref, merge);
      const listedAt = commits.findIndex(commit => commit.revision === merge);
      commits[listedAt] = { ...commits[listedAt], ...read };
      neverChecked = !started(read);
    }
  }
  const proofAt = commits.findIndex(finished);
  const proof = proofAt === -1 ? '' : commits[proofAt].revision;
  // Wait at the oldest pending commit newer than the proof: its run finishes first. With
  // nothing pending, nothing proven, and no check reported yet at the merge commit, CI has
  // not started there: wait at the merge commit, as before branch runs were read. A run
  // there that is replaced instead settles as cancelled, which wakes the check to read the
  // branch again. Checks that settled cancelled with nothing pending give no wait.
  const newer = proofAt === -1 ? commits : commits.slice(0, proofAt);
  const mergeRead = commits.find(commit => commit.revision === merge);
  const waitAt = newer.filter(commit => commit.pending).at(-1)?.revision ?? (!proof && !neverChecked && mergeRead?.units.length === 0 ? merge : '');
  emit({
    merged: true,
    branch,
    merge_commit: merge,
    tip,
    commits,
    proof,
    wait_at: waitAt,
    never_checked: neverChecked,
    unlisted: Math.max(0, above.length - NEWEST),
    note: contained ? '' : `The merge commit is not on ${branch} at ${tip}: the branch was rewritten after the merge.`,
  });
}
