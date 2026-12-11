// The project's land policy as the landing branch has it now, for the stages that judge or
// land a change under it (landgate, land, landed). Each prints it so its agent reads this
// text, never the file in its own checkout: that checkout is the change's branch, which can
// predate a policy change, or edit the policy itself and so be judged by its own edit.
//
// Inputs: `path`, the `land_policy` setting (relative to the project, or absolute);
// `change`, where the change is proposed (empty with no host); `onto`, the landing branch.
// With a change and no `onto`, the landing branch is the one the pull request targets.
// On a host the branch is fetched from `origin`, as the combined check fetches it; with no
// host it is the local branch. An absolute path outside the project is read as it is.
//
// Prints the policy, or nothing when the setting names none. A policy the setting names
// that the landing branch lacks fails the node rather than falling back to the checkout.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { forge, input } from 'archon:script';
import { fetchedBranch } from '../fetched.ts';

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const setting = input('path').trim();
const change = input('change').trim();
let onto = input('onto').trim();

if (setting) {
  const root = git('rev-parse', '--show-toplevel').trim();
  if (setting.startsWith('/') && !setting.startsWith(`${root}/`)) {
    process.stdout.write(readFileSync(setting, 'utf8'));
  } else {
    const path = setting.startsWith(`${root}/`) ? setting.slice(root.length + 1) : setting;
    if (change) {
      if (!onto) onto = targetOf(change);
      process.stdout.write(git('show', `${fetchedBranch(onto)}:${path}`));
    } else {
      if (!onto) throw new Error('policy: no landing branch and no change were given');
      process.stdout.write(git('show', `refs/heads/${onto}:${path}`));
    }
  }
}

/** The branch the pull request at `change` targets. */
function targetOf(remote: string): string {
  const where = forge('resolve', { remote, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr')
    throw new Error(`policy: ${remote} names no pull request on the forge (${JSON.stringify(where)})`);
  const read = forge('pr.view', { selector: { kind: 'number', ref: { repo: where.repo, number: where.subject.number } } });
  const base = read?.pr.base;
  if (!base) throw new Error(`policy: the forge gave no target branch for pull request ${where.subject.number}`);
  return base;
}
