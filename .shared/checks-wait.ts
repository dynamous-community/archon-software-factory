// The wait a stage leaves when it ends `waiting` on a change's checks: the checks at one
// commit of the change's pull request, which a `checks.settled` wake binding of the pack
// meets when they have all finished. The host round and catch-up wait at the pull request's
// head; the check after a merge waits at a commit of the branch it landed on that contains
// the merge (landed's `runs` node chooses it). Settled checks are read through a pull
// request, at the wait's commit, so the wait names it as its subject. The land stage waits at the
// change's head, or at the commit of a run the operator's answer named, which must contain that
// head (`elsewhere`): a run on anything else says nothing about the change.
// The full-run stage waits at the commit of a test branch, under two names of its own, so that a
// binding can tell a change that is in the run (`tested`) from one that waits for its end (`turn`).
//
// No wait when the forge cannot name the pull request and that commit: `why` then says what
// the forge answered, and the stage asks an operator with it instead of waiting on nothing.
import { spawnSync } from 'node:child_process';
import { forge } from 'archon:script';

// Past this, the open wait is listed as `overdue_wait` for an operator. It stays open: a late
// settle still meets it. Longer than a full run in a busy test queue, so that the queue alone
// does not raise it.
const WITHIN_MINUTES = 180;

export function checksWait(change: string, at: 'head' | { revision: string }, event: 'checks' | 'tested' | 'turn' = 'checks') {
  const none = (why: string) => ({ waits: [], why });
  if (!change) return none('The stage was given no change to wait on.');
  try {
    const where = forge('resolve', { remote: change, web: true });
    if (where.kind !== 'resolved') return none(`The forge did not resolve ${change}: ${JSON.stringify(where)}`);
    if (where.subject?.kind !== 'pr') return none(`${change} names no pull request on the forge.`);
    const number = where.subject.number;
    const read = forge('pr.view', { selector: { kind: 'number', ref: { repo: where.repo, number } } });
    const about = at === 'head' ? read?.pr.head_revision : at.revision;
    if (!about) return none(at === 'head' ? `The forge gave no head commit for pull request ${number} (state: ${read?.pr.state ?? 'unread'}).` : 'No commit was given to wait at.');
    return { waits: [{ event, about, subject: { kind: 'pr' as const, number }, within_minutes: WITHIN_MINUTES }], why: '' };
  } catch (error) {
    return none(`The forge failed to read ${change}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** Why a run at `commit` proves nothing about a change at `head`; empty when it contains it. */
export function elsewhere(commit: string, head: string): string {
  const git = (...args: string[]) => spawnSync('git', args, { encoding: 'utf8' });
  if (!/^[0-9a-f]{40,64}$/.test(commit)) return `\`${commit}\` is not a full commit id.`;
  const fetched = git('fetch', '-q', 'origin', commit);
  if (fetched.status !== 0) return `Commit ${commit} could not be fetched: ${fetched.stderr.trim()}`;
  return git('merge-base', '--is-ancestor', head, commit).status === 0 ? ''
    : `Commit ${commit} does not contain ${head}, the change's head, so a run there proves nothing about this change.`;
}
