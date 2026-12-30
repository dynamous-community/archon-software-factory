// Whether this change needs the project's full test run started, read from the earlier host rounds
// on the item, before anyone judges it. One run per content: the same change is not run twice.
//
// `off`: the project names no command, or the change is proposed nowhere. `run`: an earlier
// round holds a run that stands, `run`: any at this head, whatever became of it (a command that
// failed may still have started one, so it is not tried again here), or one at an earlier head
// that passed or still goes, when the change itself is the same. `judged`: an earlier round judged
// this same content, `needed` with its `why`. `judge`: nobody has judged it yet.
//
// Inputs: `command`, the `full_run_command` setting; `change`, where the change is proposed;
// `onto`, the landing branch; `earlier_rounds`, this stage's earlier runs on the item since it
// was last planned, oldest first.
import { execFileSync } from 'node:child_process';
import { emit, input } from 'archon:script';
import { landingTip } from '../../.shared/fetched.ts';
import type { FullRun } from '../../.shared/full-run.ts';
import { contentOf } from '../../.shared/own-diff.ts';

emit(input('command').trim() && input('change').trim() ? known() : { state: 'off' });

function known() {
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const tip = landingTip(input('onto').trim());
  const content = contentOf(head, tip);
  const base = execFileSync('git', ['merge-base', head, tip], { encoding: 'utf8' }).trim();
  const rounds: { result?: { full_run?: FullRun } | null }[] = JSON.parse(input('earlier_rounds') || '[]');
  const runs = rounds.flatMap(round => round.result?.full_run ?? []).reverse();
  const here = runs.find(run => run.head === head && run.state !== 'not_needed');
  if (here) return { state: 'run', head, content, run: here };
  const same = runs.find(run => run.content === content);
  if (same && ['passed', 'running'].includes(same.state)) return { state: 'run', head, content, run: same };
  if (same) return { state: 'judged', head, content, needed: same.state !== 'not_needed', why: same.why };
  return { state: 'judge', head, content, base };
}
