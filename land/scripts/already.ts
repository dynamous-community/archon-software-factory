// Land, first: was the change's pull request already merged by hand? A maintainer sometimes
// merges a change themselves (resolving conflicts, a release fix). Then there is nothing to
// merge, and the item is recorded as landed with that merge, so the landing ends `landed`
// with no ask. It counts only when the host says the pull request merged and its merge commit
// is on the landing branch; anything else goes on to the land stage's own checks.
//
// Inputs: `change`, where the change is proposed (empty with no host: nothing is read);
// `onto`, the landing branch. Writes the item's merge record when it finds one, nothing else.
import { execFileSync } from 'node:child_process';
import { emit, forge, input, recordMerge } from 'archon:script';
import { fetchedBranch } from '../../.shared/fetched.ts';

const change = input('change').trim();
const onto = input('onto').trim();
const not = (why: string) => emit({ merged: false, commit: '', why });

if (!change) not('The change is proposed on no host.');
else {
  const where = forge('resolve', { remote: change, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') not(`${change} names no pull request on the forge.`);
  else {
    const view = forge('pr.view', { selector: { kind: 'number', ref: { repo: where.repo, number: where.subject.number } } });
    const commit = view?.merge_commit ?? '';
    if (view?.pr.state !== 'merged' || !commit) not(`The pull request is ${view?.pr.state ?? 'unread'}.`);
    else {
      const tip = fetchedBranch(onto);
      const on = (() => { try { execFileSync('git', ['merge-base', '--is-ancestor', commit, tip], { stdio: 'ignore' }); return true; } catch { return false; } })();
      if (!on) not(`The pull request merged as ${commit}, which is not on ${onto}.`);
      else {
        recordMerge({ change, at: view.timestamps?.merged_at ?? new Date().toISOString(), commit });
        emit({ merged: true, commit, why: `The pull request was already merged by hand as ${commit}, which is on ${onto}, so the item is recorded as landed with it and nothing else is done.` });
      }
    }
  }
}
