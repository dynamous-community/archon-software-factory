// The project's full test run of a change (the pack setting `full_run_command`), as the host
// round records it on its result, and what the land gate says about it.
//
// `not_needed`: the project's host policy asks for none on this change. `not_started`: the
// command failed, or named no run. `broken`: the run ended and proved nothing, because it was
// cancelled or failed for a reason the change did not cause.
export type FullRun = {
  state: 'not_needed' | 'not_started' | 'running' | 'passed' | 'failed' | 'broken';
  /** Why the change needs a run, or needs none. */
  why: string;
  /** What the change does, whatever commit it is at (`contentOf` in own-diff.ts). */
  content: string;
  /** The commit it was started at, or was to be. */
  head: string;
  url: string;
  /** Why it did not start, or what the host round read of it. */
  said: string;
};

/** Whether nothing about the run is open: it passed, or none was needed. */
export const settled = (run: FullRun) => run.state === 'passed' || run.state === 'not_needed';

/** The line of the land gate's ask on the run, for a change now at `head`. */
export function fullRunLine(run: FullRun, head: string): string {
  if (run.state === 'not_needed') return `**Full run.** None was started, because the change needs none: ${run.why}`;
  if (run.state === 'not_started') return `**Full run.** The change needs one, and none was started at ${run.head}. ${run.said}`;
  const state = {
    running: 'It had not finished when the host round read it',
    passed: 'It passed',
    failed: 'It failed',
    broken: 'It proved nothing about the change: it was cancelled, or failed for a reason the change did not cause',
  }[run.state];
  const since = run.head === head ? '' : ' The change itself is the same since; only its landing branch was merged in.';
  return `**Full run.** ${run.url} at ${run.head}. ${state}.${since} ${run.said}`.trim();
}
