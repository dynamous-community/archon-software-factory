// Land on a host, after the agent decided to merge: merge the change only onto the landing
// branch the combined tree was checked on. The agent's turns between the check and its
// decision are a window in which the landing branch can move; this re-reads it right before
// the merge, so a branch that moved is checked again instead of merged onto unchecked.
//
// GitHub pins a merge to the change's head but cannot pin it to the base, so the seconds
// between this read and the merge call stay open. The landed commit's first parent says
// whether the merge went onto the checked base: `onto_checked` records it.
//
// Inputs: `change`, where the change is proposed; `combined`, the combined node's result;
// `decided`, the land agent's result, with the merge `method` and, in `wait_at`, the commit of a
// run the operator's answer named.
// Outcomes: `landed` (with the landed commit); `waiting`, the change was a draft and was taken
// out of draft, so its checks run first (a host that starts none has nothing to wait for: the
// change then merges on the combined tree that passed); `moved`, the landing branch moved past the
// checked base and nothing was merged; `stop`, nothing checked the change, or the forge
// refused or could not confirm the merge, with what it said and, for a refusal, its typed
// kind in `refusal`.
//
// After a merge the forge confirmed, the change's head branch is deleted, so merged branches
// do not pile up on the host (the forge contract has no branch delete, so this is git). Only a
// branch in the same repository, never the landing branch, and only while it still points at
// the merged head: the push carries that as its lease. A delete that fails is said in the
// result and never fails the landing. A change closed without merging keeps its branch.
import { execFileSync, spawnSync } from 'node:child_process';
import { emit, forge, ForgeError, HostCommandError, input } from 'archon:script';
import { checksOnceStarted, started } from '../../.shared/branch-checks.ts';
import { elsewhere } from '../../.shared/checks-wait.ts';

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
  // Only a checked tree pins the base: with no combined-tree command there is nothing to pin.
  const checked = combined.result === 'passed';
  const where = forge('resolve', { remote: change, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') throw new Error(`merge: ${change} names no pull request on the forge`);
  const ref = { repo: where.repo, number: where.subject.number };
  // A cleared change can still be a draft: the host round keeps one when an answer says so.
  // The land stage owns leaving draft. A draft's checks may never have run (CI often skips
  // drafts), so it is taken out of draft here and the stage waits for the checks that starts,
  // instead of merging what nothing ran on. `land-after-checks` starts it again when they settle.
  // On a host that starts none, nothing would ever settle: it goes on only when the combined
  // tree passed the project's own command, and that is then what checked it.
  if (forge('pr.view', { selector: { kind: 'number', ref } })?.pr.is_draft === true) {
    forge('pr.ready', { ref });
    if (!checked || started(checksOnceStarted(ref, head)))
      return { outcome: 'waiting', onto, base: combined.base ?? '', now: '', head, landed: '', onto_checked: false, branch_deleted: false,
        said: 'The change was cleared to land but was still a draft, so it was taken out of draft. Its checks run now, and the land stage starts again when they settle.' };
  }
  // Read last, right before the merge: the draft step above can take minutes.
  if (checked) {
    const line = execFileSync('git', ['ls-remote', 'origin', `refs/heads/${onto}`], { encoding: 'utf8' }).trim();
    const now = line.split(/\s+/)[0] ?? '';
    if (now !== combined.base)
      return { outcome: 'moved', onto, base: combined.base, now, head, landed: '', onto_checked: false, branch_deleted: false,
        said: `The landing branch ${onto} moved from ${combined.base} to ${now || '(unread)'} after the combined tree was checked. Nothing was merged; it goes the short way back through catch-up, and the land stage checks the tree on the new base.` };
  }
  let merged;
  try {
    merged = forge('pr.merge', { ref, method, conditions: { head } });
  } catch (error) {
    // Never retried: past an unknown outcome the change may be merged. The end step reads the
    // forge again and ends `landed` when it did; otherwise an operator decides.
    // The refusal's typed kind (`rate_limited`, `conflict`, ...) and the write's outcome, as
    // fields, so whoever reads the stop sees why without reading the message.
    const refusal = error instanceof ForgeError ? { kind: error.kind, mutation: error.mutation?.outcome ?? null } : null;
    const what = refusal ? `${refusal.kind}${refusal.mutation ? `, ${refusal.mutation}` : ''}: ${error.message}`
      : error instanceof HostCommandError ? `no answer from the host, so it may be merged: ${error.message}` : null;
    if (what === null) throw error;
    return { outcome: 'stop', onto, base: combined.base ?? '', now: '', head, landed: '', onto_checked: false,
      branch_deleted: false, ...(refusal ? { refusal } : {}), said: `The forge did not confirm a merge (${what})` };
  }
  const landed = merged?.landed?.commit ?? '';
  const parent = merged?.landed?.parents?.[0] ?? null;
  const cleanup = deleteHeadBranch(merged?.pr, ref.repo);
  return { outcome: 'landed', onto, base: combined.base ?? '', now: parent ?? '', head, landed, onto_checked: checked && parent === combined.base,
    branch_deleted: cleanup.deleted,
    said: [checked && parent !== null && parent !== combined.base
      ? `Merged as ${landed}, but onto ${parent}, not the checked base ${combined.base}: the landing branch moved in the moment between the last read and the merge. The check after the merge reads the branch.`
      : `Merged as ${landed}${checked ? ` onto the checked base ${combined.base}` : ''}.`, cleanup.said].filter(Boolean).join(' ') };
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
