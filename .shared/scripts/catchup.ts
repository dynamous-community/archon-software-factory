// Is the change, after its builder brought it up to date with its landing branch, the same
// change that was approved? Only when every commit since merges the landing branch in and the
// lines the change adds and removes against that branch are the same before and after, file by
// file (`own-diff.ts`). It judges nothing: equal or not, and which files differ. A file the change no longer touches at all (`dropped`: the
// merge took the landing branch's version of it) leaves it the same change, so the approval,
// and an operator's ruling to land it, carry over and it goes straight back to the land stage.
//
// "Before" is the commit the approval covers, as the land stage's last run on this item
// recorded it. When that run ended `moved` (the landing branch moved after its combined-tree check,
// and nothing was merged) or `later` (it waited for others to land first), no builder ran: an unchanged head is the approved change, and
// goes back to the land stage. After `behind`, a builder was to bring the change up to date,
// so an unchanged head means it pushed nothing, and the change goes the long way.
//
// After `moved`, the change on the host may be at another commit than the approved one: someone
// pushed to it, updated or rewrote its branch, or a commit made here was never pushed. This
// checkout is first put at the host's commit, so this stage and every stage after it read what
// would land. No builder ran, so it is still the approved change only when every commit since
// merges the landing branch in and git made each merge by itself. Anything else is written to
// `unapproved`: what is new, what is gone, and who made it. The land gate then asks an operator
// whatever an earlier ruling or the policy says (landgate/scripts/ruling.ts).
//
// Inputs: `onto`, the landing branch; `landing`, the last land run's result; `change`, where the
// change is proposed (empty with no host: this checkout is what lands).
import { execFileSync } from 'node:child_process';
import { emit, forge, input } from 'archon:script';
import { landingTip } from '../fetched.ts';
import { commitsSince, handWritten, ownDiffers } from '../own-diff.ts';

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const change = input('change').trim();
const onto = input('onto').trim();
const tip = landingTip(onto);
const landing = JSON.parse(input('landing') || 'null');
const before = String(landing?.approved ?? '');
const moved = landing?.outcome === 'moved' || landing?.outcome === 'later';
if (moved && change) takeIn();
const after = git('rev-parse', 'HEAD');

const compared = before ? ownDiffers(before, after, tip) : { error: 'the last land run on this item names no approved commit' };
if ('error' in compared) {
  const why = `The change could not be compared with the approved commit: ${compared.error}`;
  emit({ same: false, before, after, onto, differs: [], dropped: [], unapproved: moved ? why : '', why });
} else {
  const { files, dropped } = compared;
  const since = commitsSince(before, after, tip);
  const merges = since !== null && since.every(commit => commit.kind === 'base-merge');
  const same = moved ? merges && since.every(commit => handWritten(commit.sha) === '')
    : merges && files.length === 0 && before !== after;
  const unapproved = moved && !same ? notApproved() : '';
  const took = dropped.length ? `; it no longer touches ${dropped.slice(0, 8).join(', ')}, which now hold the landing branch's version, so it only shrank there` : '';
  emit({
    same, before, after, onto,
    differs: files,
    dropped,
    unapproved,
    why: unapproved
      || (before === after ? (moved ? 'the landing branch moved and nothing was pushed: the head is the one the land stage read' : 'the builder pushed nothing: the head is the one the land stage read')
      : moved ? 'only merges of the landing branch came since, each made by git itself'
      : files.length ? `${files.length} file(s) add or remove other lines than before: ${files.slice(0, 8).join(', ')}${took}`
      : !merges ? `the same lines are added and removed, but not every commit since merges ${onto}, or the branch was rewritten`
      : `the same lines are added and removed${took}`),
  });
}

/** Put this checkout at the change's head on the host. `--keep` refuses to overwrite uncommitted work. */
function takeIn() {
  const where = forge('resolve', { remote: change, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') throw new Error(`catchup: ${change} names no pull request on the forge`);
  const pushed = forge('pr.view', { selector: { kind: 'number', ref: { repo: where.repo, number: where.subject.number } } })?.pr.head_revision;
  if (!pushed) throw new Error(`catchup: the forge gave no head commit for pull request ${where.subject.number}`);
  git('fetch', '-q', 'origin', pushed);
  git('reset', '-q', '--keep', pushed);
}

/** What an operator reads: the commits only the host's head has, and those only the approved one has. */
function notApproved(): string {
  const MOST = 20;
  const only = (has: string, lacks: string) => {
    const lines = git('log', '--format=- %h %an: %s', has, `^${lacks}`, `^${tip}`).split('\n').filter(Boolean);
    return [...lines.slice(0, MOST), ...(lines.length > MOST ? [`- and ${lines.length - MOST} more`] : [])];
  };
  const added = only(after, before), gone = only(before, after);
  return [
    `The change on the host is at ${after.slice(0, 10)}, not at ${before.slice(0, 10)}, the commit that was approved. No approval covers the difference.`,
    ...(added.length ? ['New on the host, with the author each commit names:', ...added] : []),
    ...(gone.length ? ['Approved but not on the host, because it was never pushed or the branch was rewritten:', ...gone] : []),
    'This checkout is now at the host\'s commit, so `land` merges the change as the host has it.',
  ].join('\n');
}
