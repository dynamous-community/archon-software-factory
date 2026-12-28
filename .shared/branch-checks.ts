// The checks at one commit, read through a pull request, as the landed check and the land
// stage's hold both read them. `pending` and `cancelled` say whether the commit's run has
// not finished or was replaced: CI may cancel a run when a later push queues behind it, so a
// cancelled check proves nothing either way. It judges nothing.
import { forge } from 'archon:script';

type Ref = { repo: { host: string; path: string }; number: number };

export type CommitChecks = {
  revision: string;
  state: string;
  pending: boolean;
  cancelled: boolean;
  units: { name: string; phase: string; result: string | null; state: string }[];
};

export function checksAt(ref: Ref, revision: string): CommitChecks {
  const checks = forge('checks.state', { ref, revision });
  const units = checks.units.map(unit => ({ name: unit.unit.name, phase: unit.phase, result: unit.result ?? unit.nativeResult, state: unit.state }));
  return {
    revision,
    state: checks.summary.state,
    pending: checks.summary.state === 'pending' || checks.runsPending === true,
    cancelled: units.some(unit => unit.result === 'cancelled'),
    units,
  };
}

/**
 * The checks at `revision` once the host had time to start some. A host registers a run within
 * seconds of the event that starts it, so a commit that still shows none after two minutes has
 * none coming, and a wait on them would never end. Returns as soon as one shows.
 */
export function checksOnceStarted(ref: Ref, revision: string): CommitChecks {
  let read = checksAt(ref, revision);
  for (let waited = 0; !started(read) && waited < 120; waited += 10) {
    Bun.sleepSync(10_000);
    read = checksAt(ref, revision);
  }
  return read;
}

/** Whether the host ran, runs or is about to run any check at the commit. */
export const started = (commit: CommitChecks) => commit.units.length > 0 || commit.pending;

/** Finished: checks reported, none still running and none cancelled. */
export const finished = (commit: CommitChecks) => commit.units.length > 0 && !commit.pending && !commit.cancelled;

/**
 * The head of `branch` and the checks named in `names` there, counting only the checks pushes
 * to the branch ran (`checks.commit` at `{ kind: branch }`): a hand dispatch or a schedule on
 * the same commit is not the branch's state. `settled` when every named check reported and
 * finished, and none was cancelled; `failing` are those that failed.
 */
export function branchHead(repo: Ref['repo'], branch: string, names: string[]) {
  const read = forge('checks.commit', { repo, at: { kind: 'branch', name: branch } });
  const named = read.units.filter(unit => names.includes(unit.unit.name));
  const settled = names.every(name => named.some(unit => unit.unit.name === name))
    && named.every(unit => unit.phase === 'completed' && (unit.result ?? unit.nativeResult) !== 'cancelled');
  const failing = [...new Set(named.filter(unit => unit.state === 'red').map(unit => unit.unit.name))];
  return { revision: read.revision, settled, failing };
}

/**
 * The newest of `commits` (newest first) where every check named in `names` has reported,
 * finished, and none was cancelled, and which of them failed there. `read` is how many
 * commits were read to find it. `commit` is empty when none of them finished.
 */
export function newestFinished(ref: Ref, commits: string[], names: string[]) {
  let read = 0;
  for (const revision of commits) {
    read++;
    const all = checksAt(ref, revision);
    const named = all.units.filter(unit => names.includes(unit.name));
    const done = names.every(name => named.some(unit => unit.name === name))
      && named.every(unit => unit.phase === 'completed' && unit.result !== 'cancelled');
    if (!done) continue;
    const failing = [...new Set(named.filter(unit => unit.state === 'red').map(unit => unit.name))];
    return { commit: revision, red: failing.length > 0, failing, read };
  }
  return { commit: '', red: false, failing: [] as string[], read };
}
