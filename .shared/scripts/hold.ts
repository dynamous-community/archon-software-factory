// Before a landing (land, land-outside) checks or merges anything: is the landing branch red?
// Red means the checks the land policy says must hold on the branch after a landing failed at
// its head, as pushes to the branch ran them: a hand dispatch or a schedule on the same commit
// is not the branch's state. While the head's checks have not settled, the newest older commit
// where they all finished decides. While it is red, only its repair lands (see
// .shared/repair.ts). Any other change of ours ends the land stage waiting on the branch, and
// the engine starts it again once the newest finished commit since the red one is green; about
// one from outside the operator is asked again. Landing more on a red branch piles changes onto
// a failure nobody can attribute any more.
//
// Known gap: an older commit is read with every run on it, a schedule's included, because the
// forge reads only a branch's head as its pushes ran it.
//
// Inputs: `change`, where the change is proposed (empty with no host: nothing is read);
// `onto`, the landing branch; `checks`, the command node's output, whose `branch_checks`
// are the names of those checks; `ordered`, the item's last order, whose `issue` says which
// issue the item was ordered from. Reads the forge and git, writes nothing.
import { execFileSync } from 'node:child_process';
import { emit, forge, input, item } from 'archon:script';
import { branchHead, newestFinished } from '../branch-checks.ts';
import { fetchedBranch } from '../fetched.ts';
import { isRepair, openRepairs, REPAIR_LABEL } from '../repair.ts';

/** How many of the branch's newest commits are read at most to find a finished run. */
const NEWEST = 15;

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const parse = (name: string) => { try { return JSON.parse(input(name) || 'null'); } catch { return null; } };

const branch = input('onto').trim();
const names: string[] = (parse('checks')?.branch_checks ?? []).map((name: unknown) => String(name).trim()).filter(Boolean);
const change = input('change').trim();
const go = (why: string, more: Record<string, unknown> = {}) =>
  emit({ outcome: 'go', branch, at: '', failing: [], repairs: [], why, ...more });

if (!names.length) go('The land policy names no check that must hold on the landing branch, so its state stops nothing.');
else if (!change) go('The change is proposed on no host, so there are no checks on the landing branch to read.');
else {
  const where = forge('resolve', { remote: change, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr')
    throw new Error(`hold: ${change} names no pull request on the forge (${JSON.stringify(where)})`);
  const ref = { repo: where.repo, number: where.subject.number };
  const head = branchHead(ref.repo, branch, names);
  const read = head.settled
    ? { commit: head.revision, red: head.failing.length > 0, failing: head.failing, read: 1 }
    : newestFinished(ref, git('rev-list', '--first-parent', '-n', String(NEWEST), fetchedBranch(branch)).split('\n').filter(Boolean).filter(c => c !== head.revision), names);
  if (!read.commit) {
    // Nothing to judge by: the branch's state cannot stop a landing it does not know.
    go(`${names.join(', ')} finished at none of the newest ${read.read} commits of ${branch}, so the branch is not known to be red.`);
  } else if (!read.red) {
    go(`${names.join(', ')} passed on ${branch} at ${read.commit}.`, { at: read.commit });
  } else {
    const repairs = openRepairs(ref.repo);
    const ordered = parse('ordered')?.issue?.number ?? null;
    const red = `${read.failing.join(', ')} failed on ${branch} at ${read.commit}, the newest commit where it finished.`;
    if (isRepair(item(), ordered, repairs)) {
      go(`${red} This change is its repair, so it lands.`, { at: read.commit, failing: read.failing, repairs });
    } else {
      emit({
        outcome: 'held',
        branch,
        at: read.commit,
        failing: read.failing,
        repairs,
        why: `${red} Only its repair lands while it is red: ${repairs.length ? `the open issue${repairs.length > 1 ? 's' : ''} ${repairs.join(', ')} labelled ${REPAIR_LABEL}` : `no repair issue is open, so either a change that broke it is being fixed as its own item, or the check after the merge that reads the failure opens one`}. This change waits for ${branch} to be green and lands then.`,
      });
    }
  }
}
