// The project's full test run of a change (the pack setting `full_run_command`), as the host
// round and the full-run stage record it on their results, and what the land gate says about it.
//
// One run tests several finished changes: the landing branch with each of them merged in.
//
// The host round writes `not_needed` (the host policy asks for none), `needed`, and what it read
// of a run: `passed`, `failed` (because of this change), `other` (because of another change in
// the run, so this one goes into the next) and `broken` (it proved nothing, and no change in it is
// the cause: repeated once by itself, then an operator is asked). The full-run stage writes `gathering` (a run without this change goes; the change
// is in the next), `running` (it is in the run) and `not_started`.
export type FullRun = {
  state: 'not_needed' | 'needed' | 'gathering' | 'not_started' | 'running' | 'passed' | 'failed' | 'other' | 'broken';
  /** Why the change needs a run, or needs none. */
  why: string;
  /** What the change does, whatever commit it is at (`contentOf` in own-diff.ts). */
  content: string;
  /** The change's own commit when this was written. */
  head: string;
  url: string;
  /** Why it did not start, or what the host round read of it. */
  said: string;
  /** The commit the run tests. Absent in a record from before runs were shared: then `head`. */
  at?: string;
  /** The changes in the run at `at`, this one too when it is in it. */
  members?: Member[];
  /** The landing branch the change is tested on. */
  onto?: string;
  /** When the change was first ready for a run. The longest waiting goes first. */
  since?: string;
  /** How many runs of this same change ended red without its fault: `other` or `broken`. */
  reds?: number;
  /** With `other`: the changes in the run that caused it. */
  caused_by?: string[];
};

export type Member = { item: string; change: string; head: string; since: string; reds: number };

/** A change that waits for a run, with what a choice between them can go by. */
export type Waiting = Member & {
  files: string[];
  /** Why it cannot be tested now: its branch is not at the approved commit, or it conflicts with the landing branch. Empty when it can. */
  not_now: string;
  /** The items it conflicts with. */
  conflicts_with: string[];
};

/** Which changes the next run tests, in the order they are merged, and why each other one waits. */
export type Choice = { members: string[]; left_out: { item: string; why: string }[] };

/** What the full-run stage found before anything is chosen or started. */
export type Found =
  | { state: 'not_started'; said: string }
  | { state: 'behind'; files: string[] }
  | { state: 'in_run' | 'goes_without'; at: string; url: string; members: Member[] }
  | { state: 'choose'; newest: string; limit: number; waiting: Waiting[] };

/** After this many red runs a change did not cause, it is tested alone. */
export const REDS_BEFORE_ALONE = 2;

export const testedAt = (run: FullRun) => run.at ?? run.head;

/** Whether nothing about the run is open: it passed, or none was needed. */
export const settled = (run: FullRun) => run.state === 'passed' || run.state === 'not_needed';

/** The other changes in the run, for an operator. */
export function together(run: FullRun, change: string): string {
  const others = (run.members ?? []).map(member => member.change).filter(other => other !== change);
  return others.length ? `together with ${others.join(', ')}` : 'alone';
}

/** The line of the land gate's ask on the run, for the change proposed at `change`. */
export function fullRunLine(run: FullRun, change: string, head: string): string {
  if (run.state === 'not_needed') return `**Full run.** None was started, because the change needs none: ${run.why}`;
  if (run.state === 'needed' || run.state === 'gathering') return `**Full run.** The change needs one and has not been in one: ${run.why}`;
  if (run.state === 'not_started') return `**Full run.** The change needs one, and none was started for it at ${run.head}. ${run.said}`;
  const state = {
    running: 'It had not finished when the host round read it',
    passed: 'It passed',
    failed: 'It failed because of this change',
    other: 'It failed because of another change in it',
    broken: 'It proved nothing about the change: it was cancelled, or failed for a reason no change in it caused',
  }[run.state];
  const since = run.head === head ? '' : ' The change itself is the same since; only its landing branch was merged in.';
  const tested = run.members ? `, which tested the change ${together(run, change)} on ${run.onto}` : '';
  return `**Full run.** ${run.url} at ${testedAt(run)}${tested}. ${state}.${since} ${run.said}`.trim();
}
