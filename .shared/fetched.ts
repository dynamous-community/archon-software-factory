// The landing branch's commit as the host has it now, fetched. It names the commit instead of
// reading FETCH_HEAD: that file is shared by every fetch in a checkout and emptied when one
// starts, so two nodes that fetch side by side read nothing, or each other's commit.
import { execFileSync } from 'node:child_process';

/** Fetch `branch` from `origin` into the checkout at `cwd` and return the commit it is at. */
export function fetchedBranch(branch: string, cwd: string = process.cwd()): string {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const commit = git('ls-remote', 'origin', `refs/heads/${branch}`).split('\t')[0].trim();
  if (!commit) throw new Error(`origin has no branch ${branch}`);
  git('fetch', '-q', 'origin', commit);
  return commit;
}

/** The commit `branch` is at: as the host has it now, else the local branch when no host has it. */
export function landingTip(branch: string): string {
  try { return fetchedBranch(branch); }
  catch { return execFileSync('git', ['rev-parse', '--verify', `refs/heads/${branch}`], { encoding: 'utf8' }).trim(); }
}
