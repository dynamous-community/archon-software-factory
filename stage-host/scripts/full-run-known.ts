// Whether this change was in the project's full test run, or judged for one, read from the item
// before anyone judges it. One run per content: the same change is not run twice.
//
// `off`: the project names no command, or the change is proposed nowhere. `run`: a run that
// stands, `run`: one that passed or still goes with this same change in it, or, at this same
// head, one that failed, proved nothing or could not be started. `judged`: this same content was
// judged before, `needed` with its `why`, and has no run that stands; `reds` and `since` say what
// it went through. `judge`: nobody has judged it yet.
//
// Inputs: `command`, the `full_run_command` setting; `change`, where the change is proposed;
// `onto`, the landing branch; `earlier_rounds`, this stage's earlier runs on the item since it was
// last planned, and `full_runs`, the full-run stage's, each oldest first.
import { execFileSync } from 'node:child_process';
import { emit, input } from 'archon:script';
import { landingTip } from '../../.shared/fetched.ts';
import type { FullRun } from '../../.shared/full-run.ts';
import { contentOf } from '../../.shared/own-diff.ts';

emit(input('command').trim() && input('change').trim() ? known() : { state: 'off' });

function known() {
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const onto = input('onto').trim();
  const tip = landingTip(onto);
  const content = contentOf(head, tip);
  const base = execFileSync('git', ['merge-base', head, tip], { encoding: 'utf8' }).trim();
  const earlier: { completed_at: string; result?: { full_run?: FullRun } | null }[] =
    [...JSON.parse(input('earlier_rounds') || '[]'), ...JSON.parse(input('full_runs') || '[]')];
  const last = earlier.sort((a, b) => b.completed_at.localeCompare(a.completed_at)).flatMap(run => run.result?.full_run ?? [])
    .find(run => run.head === head || run.content === content);
  if (!last) return { state: 'judge', head, content, base, onto };
  if (['passed', 'running'].includes(last.state) || (last.head === head && ['failed', 'broken', 'not_started'].includes(last.state)))
    return { state: 'run', head, content, run: last };
  return { state: 'judged', head, content, onto, needed: last.state !== 'not_needed', why: last.why, reds: last.reds ?? 0, since: last.since };
}
