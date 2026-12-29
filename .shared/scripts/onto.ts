// The branch this item's change lands on: `land_on` when the stage was started with one, else the
// one the last land run on the item was given, else the item's own (`$BASE_BRANCH`). Only a work
// order's change has another one than its item: the item records its members' shared branch,
// and the change that lands that branch targets the base branch. A stage the change comes back
// to after landing is started without `land_on`, so it reads it from that land run.
//
// A branch neither this checkout nor its remote has (empty, or text such as `""`) fails here,
// naming it, instead of reaching git in a script as `refs/heads/""`. With no host the landing
// branch is local, so a local branch counts.
import { input, refuse } from 'archon:script';

const has = (...args: string[]) => Bun.spawnSync(['git', ...args]).exitCode === 0;
const onto = input('land_on').trim() || JSON.parse(input('landing') || 'null')?.land_on || process.env.BASE_BRANCH || '';
if (has('rev-parse', '--verify', '-q', `refs/heads/${onto}`) || has('ls-remote', '--exit-code', '--heads', 'origin', `refs/heads/${onto}`)) console.log(onto);
else refuse(`The branch to land on is '${onto}', which neither this checkout nor origin has.`);
