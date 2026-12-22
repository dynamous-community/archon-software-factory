// Was the change already merged into its landing branch, whoever merged it: a maintainer by
// hand, or a merge of ours the forge did not confirm in time? Every stage that must not ask
// about, build on or merge a merged change reads it here, from the forge's pull request
// record and git, never from what an agent says.
//
// It counts only when the host says the pull request merged and its merge commit is on the
// landing branch. The merge is then recorded on the item (the engine keeps the first one).
// A read that fails throws: the caller decides what an unread state means for it.
import { execFileSync } from 'node:child_process';
import { forge, recordMerge } from 'archon:script';
import { fetchedBranch } from './fetched.ts';

export interface Merged { merged: boolean; commit: string; why: string }

export function readMerged(change: string, onto: string): Merged {
  const not = (why: string): Merged => ({ merged: false, commit: '', why });
  if (!change) return not('The change is proposed on no host.');
  const where = forge('resolve', { remote: change, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') return not(`${change} names no pull request on the forge.`);
  const view = forge('pr.view', { selector: { kind: 'number', ref: { repo: where.repo, number: where.subject.number } } });
  const commit = view?.merge_commit ?? '';
  if (view?.pr.state !== 'merged' || !commit) return not(`The pull request is ${view?.pr.state ?? 'unread'}.`);
  const tip = fetchedBranch(onto);
  try { execFileSync('git', ['merge-base', '--is-ancestor', commit, tip], { stdio: 'ignore' }); }
  catch { return not(`The pull request merged as ${commit}, which is not on ${onto}.`); }
  recordMerge({ change, at: view.timestamps?.merged_at ?? new Date().toISOString(), commit });
  return { merged: true, commit, why: `The pull request was already merged as ${commit}, which is on ${onto}, so the item goes on as landed with that merge.` };
}
