// Land on a host, after the agent decided to merge: merge the change only onto the landing
// branch the combined tree was checked on. The agent's turns between the check and its
// decision are a window in which the landing branch can move; this re-reads it right before
// the merge, so a branch that moved is checked again instead of merged onto unchecked.
//
// The re-read and the merge are `.shared/merge.ts`.
//
// Inputs: `change`, where the change is proposed; `combined`, the combined node's result;
// `decided`, the land agent's result, with the merge `method` and, in `wait_at`, the commit of a
// run the operator's answer named.
// Outcomes: `landed` (with the landed commit); `waiting`, the change was a draft and was taken
// out of draft, so its checks run first; `moved`, the landing branch moved past the
// checked base and nothing was merged; `stop`, nothing checked the change, the pull request
// targets another branch, or the forge refused or could not confirm the merge, with what it said and, for a refusal, its typed
// kind in `refusal`.
//
// After a merge the forge confirmed, the change's head branch is deleted, so merged branches
// do not pile up on the host (the forge contract has no branch delete, so this is git). Only a
// branch in the same repository, never the landing branch, and only while it still points at
// the merged head: the push carries that as its lease. A delete that fails is said in the
// result and never fails the landing. A change closed without merging keeps its branch.
import { spawnSync } from 'node:child_process';
import { emit, forge, input } from 'archon:script';
import { startsChecks } from '../../.shared/branch-checks.ts';
import { elsewhere } from '../../.shared/checks-wait.ts';
import { mergeChecked } from '../../.shared/merge.ts';

const parse = (name: string) => { try { return JSON.parse(input(name) || 'null'); } catch { return null; } };
const change = input('change').trim();
const combined = parse('combined') ?? {};
const decided = parse('decided') ?? {};
const method = decided.method === 'merge' ? 'merge' : 'squash';
const head = String(combined.head ?? '');
const onto = String(combined.onto ?? '');
if (!change || !head || !onto) throw new Error('merge: the change, its checked head and its landing branch are all needed');

emit(land());

function land() {
  // A merge needs a check: the combined tree passed, or the host has checks at the head
  // (`skipped`). Anything else stops here whatever the agent decided.
  if (combined.result !== 'passed' && combined.result !== 'skipped')
    return { outcome: 'stop', onto, base: combined.base ?? '', now: '', head, landed: '', onto_checked: false, branch_deleted: false,
      said: `Nothing was merged: the combined-tree check ended \`${combined.result ?? 'unread'}\`, and a change merges only when it passed or the host has checks at its head.` };
  // The operator's answer named a run at another commit: it counts only when that holds the change.
  const proof = String(decided.wait_at ?? '').trim();
  const not = proof ? elsewhere(proof, head) : '';
  if (not)
    return { outcome: 'stop', onto, base: combined.base ?? '', now: '', head, landed: '', onto_checked: false, branch_deleted: false,
      said: `Nothing was merged: the condition in the operator's answer was read at another commit. ${not}` };
  const where = forge('resolve', { remote: change, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') throw new Error(`merge: ${change} names no pull request on the forge`);
  const ref = { repo: where.repo, number: where.subject.number };
  const { pr } = forge('pr.view', { selector: { kind: 'number', ref } });
  // The combined tree was built on `onto`; the forge merges into whatever the pull request targets.
  if (pr.base !== onto)
    return { outcome: 'stop', onto, base: combined.base ?? '', now: '', head, landed: '', onto_checked: false, branch_deleted: false,
      said: `Nothing was merged: the pull request targets ${pr.base}, and this change lands on ${onto}.` };
  // A cleared change can still be a draft: the host round keeps one when an answer says so.
  // The land stage owns leaving draft. A draft's checks may never have run (CI often skips
  // drafts), so it is taken out of draft here and the stage waits for the checks that starts,
  // instead of merging what nothing ran on. `land-after-checks` starts it again when they settle.
  // When the host starts none, nothing would ever settle: the change then merges on the combined
  // tree, when that passed the project's own command.
  if (pr.is_draft === true) {
    forge('pr.ready', { ref });
    if (combined.result !== 'passed' || startsChecks(ref, head))
      return { outcome: 'waiting', onto, base: combined.base ?? '', now: '', head, landed: '', onto_checked: false, branch_deleted: false,
        said: 'The change was cleared to land but was still a draft, so it was taken out of draft. Its checks run now, and the land stage starts again when they settle.' };
  }
  // After the draft step, which can take minutes.
  const merged = mergeChecked(ref, { ...combined, onto, head }, method);
  const facts = { onto, base: combined.base ?? '', head };
  if (merged.outcome === 'moved')
    return { ...facts, outcome: 'moved', now: merged.now, landed: '', onto_checked: false, branch_deleted: false,
      said: `The landing branch ${onto} moved from ${combined.base} to ${merged.now || '(unread)'} after the combined tree was checked. Nothing was merged; it goes the short way back through catch-up, and the land stage checks the tree on the new base.` };
  // The end step reads the forge again and ends `landed` when it merged after all.
  if (merged.outcome === 'stop')
    return { ...facts, outcome: 'stop', now: '', landed: '', onto_checked: false, branch_deleted: false,
      ...(merged.refusal ? { refusal: merged.refusal } : {}), said: merged.said };
  const cleanup = deleteHeadBranch(merged.pr, ref.repo);
  return { ...facts, outcome: 'landed', now: merged.parent, landed: merged.landed, onto_checked: merged.onto_checked, branch_deleted: cleanup.deleted,
    said: [merged.said, merged.parent && combined.result === 'passed' && !merged.onto_checked ? 'The check after the merge reads the branch.' : '', cleanup.said].filter(Boolean).join(' ') };
}

type Repo = { host: string; path: string };
function deleteHeadBranch(pr: { head?: string; head_repo?: Repo | null } | undefined, repo: Repo) {
  const branch = String(pr?.head ?? '');
  const same = pr?.head_repo != null && pr.head_repo.host.toLowerCase() === repo.host.toLowerCase()
    && pr.head_repo.path.toLowerCase() === repo.path.toLowerCase();
  if (!branch || !same) return { deleted: false, said: '' };
  if (branch === onto) return { deleted: false, said: `Its branch ${branch} is the landing branch, so it stays.` };
  const pushed = spawnSync('git', ['push', '--quiet', `--force-with-lease=refs/heads/${branch}:${head}`, 'origin', `:refs/heads/${branch}`],
    { encoding: 'utf8', timeout: 60_000 });
  if (pushed.status === 0) return { deleted: true, said: `Its branch ${branch} was deleted.` };
  const why = `${pushed.stderr ?? ''}${pushed.error ? ` ${pushed.error.message}` : ''}`.trim().split('\n').slice(-2).join(' ');
  return { deleted: false, said: `Its branch ${branch} was not deleted (${why || `git exited ${pushed.status}`}); delete it by hand when it is no longer needed.` };
}
