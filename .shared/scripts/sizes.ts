// How big the change is: its own diff, measured from where it meets its landing branch. The
// one owner of a change's size: every stage that states one (the check and host verdicts,
// the exhausted ask, the land gate) reads it here instead of measuring.
//
// A change's own diff is `git diff <merge base>...<commit>`: the merge base is the newest
// commit of the landing branch the change contains, so a merge of the landing branch into
// the change adds none of the branch's own work. A diff from the commit the work was cut
// from, as the engine records a run's `changeSize`, counts every commit of the landing
// branch merged in since; that is why it is not read here.
//
// It measures the change at the end of each delivery run on the item since it was last
// planned (the commit the engine recorded for that run), and at `head`, the change now.
//
// Inputs: `onto`, the landing branch; `head`, optional, the commit to measure now (the
// checkout's HEAD when empty). Reads the item and git; writes nothing.
import { execFileSync } from 'node:child_process';
import { emit, input, item, runId } from 'archon:script';
import { fetchedBranch } from '../fetched.ts';

type Size = { files: number; added: number; removed: number; base: string; commit: string };

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }).trim();

const onto = input('onto').trim();
if (!onto) throw new Error('sizes: no landing branch was given');
// The landing branch as the host has it now, else the local branch with no host.
let branch: string;
try { branch = fetchedBranch(onto); }
catch { branch = git('rev-parse', `refs/heads/${onto}`); }

/** The change's own size at `commit`, or why it could not be measured. */
function measure(commit: string): Size | { unmeasured: string } {
  try {
    const base = git('merge-base', branch, commit);
    const numstat = git('diff', '--numstat', '--find-renames', '--no-ext-diff', '--no-textconv', base, commit);
    let files = 0, added = 0, removed = 0;
    for (const line of numstat.split('\n').filter(Boolean)) {
      const [plus, minus] = line.split('\t');
      files += 1;
      // A binary file counts as a file, with no lines.
      added += Number(plus) || 0;
      removed += Number(minus) || 0;
    }
    return { files, added, removed, base, commit };
  } catch (error) {
    return { unmeasured: `${commit}: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}` };
  }
}

const read = item();
const own = (read?.runs ?? []).find(run => run.id === runId())?.pack;
const done = (read?.runs ?? []).filter(run => run.status === 'completed' && run.pack?.key === own?.key);
const planned = done.filter(run => run.pack?.workflow === 'plan').map(run => run.completedAt ?? '').sort().at(-1) ?? '';
const runs = done
  .filter(run => run.pack?.workflow?.startsWith('stage-') && run.startedAt > planned)
  .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  .map(run => {
    // The commit the run ended at, as the engine recorded it; null when it recorded none.
    const at = run.resultCommit ?? run.changeSize?.commit ?? null;
    return { workflow: run.pack?.workflow ?? '', outcome: run.outcome ?? '', size: at ? measure(at) : null };
  });

emit({ onto, runs, now: measure(input('head').trim() || git('rev-parse', 'HEAD')) });
