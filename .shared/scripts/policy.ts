// The project's land policy as the landing branch has it now, for the stages that judge or
// land a change under it (landgate, land, landed). Each prints it so its agent reads this
// text, never the file in its own checkout: that checkout is the change's branch, which can
// predate a policy change, or edit the policy itself and so be judged by its own edit.
//
// Inputs: `path`, the `land_policy` setting (relative to the project, or absolute);
// `change`, where the change is proposed (empty with no host); `onto`, the landing branch.
// On a host the branch is fetched from `origin`, as the combined check fetches it; with no
// host it is the local branch. An absolute path outside the project is read as it is.
//
// Prints the policy, or nothing when the setting names none. A policy the setting names
// that the landing branch lacks fails the node rather than falling back to the checkout.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { input } from 'archon:script';
import { fetchedBranch } from '../fetched.ts';

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const setting = input('path').trim();
const change = input('change').trim();
const onto = input('onto').trim();

if (setting) {
  const root = git('rev-parse', '--show-toplevel').trim();
  if (setting.startsWith('/') && !setting.startsWith(`${root}/`)) {
    process.stdout.write(readFileSync(setting, 'utf8'));
  } else {
    const path = setting.startsWith(`${root}/`) ? setting.slice(root.length + 1) : setting;
    if (!onto) throw new Error('policy: no landing branch was given');
    process.stdout.write(git('show', `${change ? fetchedBranch(onto) : `refs/heads/${onto}`}:${path}`));
  }
}
