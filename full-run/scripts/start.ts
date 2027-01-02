// Acts on what the two steps before found and chose: starts the next full test run, or leaves the
// change waiting on the one that goes.
//
// A choice is checked before anything is made: every member is one of the changes that wait, once,
// within the limit, and one that is due to be tested alone is alone. A choice that breaks this
// fails the stage with nothing started. A member whose branch moved since the facts were read,
// or that does not merge on top of the ones before it, is left out and said to be. The rest are
// merged into the landing branch as it is now, pushed as a test branch, and the project's command
// is started on it.
//
// A green run counts for every change in it, also when one of them is then declined at its land gate:
// the others land without having been tested without it, which is accepted because each had its own
// checks green alone.
//
// The command is the `full_run_command` setting as it stands on the landing branch: no agent
// writes, picks or sees a word of it. Only a branch origin holds, at the commit our checks
// approved, goes into a run, so nothing from a fork does. A command that fails, names no run or
// hangs is not tried again: it may have started one. An operator is asked at the land gate.
//
// Outcomes: `waiting`, with a wait at the commit the run tests, for the host round when this change
// is in the run (`tested`) and else for this stage (`turn`); `started`, the same when this stage
// started that run, which starts a round of the merge queue; `behind`, the change conflicts with
// the landing branch; `not_started`, with the reason in the record, which the host round and the
// land gate pass on. Inputs: `found`, `chosen`, empty when nothing was to choose; `command`;
// `change`; `onto`, the landing branch; `rounds`, every host round on the item.
import { spawnSync } from 'node:child_process';
import { emit, input, item } from 'archon:script';
import { REGENERATE_IN_MERGE } from '../../.shared/bring-up-to-date.ts';
import { checksWait } from '../../.shared/checks-wait.ts';
import { fetchedBranch } from '../../.shared/fetched.ts';
import { REDS_BEFORE_ALONE, type Choice, type Found, type FullRun, type Member, type Waiting, together } from '../../.shared/full-run.ts';
import { contentOf } from '../../.shared/own-diff.ts';
import { commitOf, git, merged, newBranchName, proposedAt, sweep, testBranches } from '../../.shared/test-branches.ts';

// The command only starts a run. This ends one that hangs, which would hold the stage's slot.
const START_LIMIT_MS = 2 * 60_000;

const change = input('change').trim();
const onto = input('onto').trim();
const found: Found = JSON.parse(input('found'));
const own = item()?.item;
if (!own) throw new Error('This stage runs on an item.');
const { key, projectKey } = own;
const rounds: { result?: { full_run?: FullRun } | null }[] = JSON.parse(input('rounds') || '[]');
const asked = rounds.at(-1)?.result?.full_run;
const head = git('rev-parse', 'HEAD');
const tip = fetchedBranch(onto);
const base = { why: asked?.why ?? '', content: contentOf(head, tip), head, onto, since: asked?.since ?? new Date().toISOString(), reds: asked?.reds ?? 0 };

emit(found.state === 'not_started' ? notStarted(found.said)
  : found.state === 'behind' ? behind(found.files)
  : found.state === 'choose' ? begin(found, JSON.parse(input('chosen')))
  : waiting(waitAt(found.at, found.state === 'in_run' ? 'tested' : 'turn'), found.at, found.url, found.members));

function begin(facts: Extract<Found, { state: 'choose' }>, choice: Choice) {
  const chosen = checked(facts, choice);
  // A name starts with its time. The newest one may also be gone by now: a landing sweeps the branches of ended runs.
  if ((testBranches()[0]?.name ?? '') > facts.newest) throw new Error('Another full run was made since this stage looked. Run the stage again: it reads the new one first.');
  const mine = proposedAt(change, head);
  if ('not' in mine) return notStarted(mine.not);
  const clean = merged(tip, head);
  if ('conflicts' in clean) return behind(clean.conflicts);
  sweep(mine.ref, projectKey);

  const group = joined(chosen);
  const alone = () => joined(facts.waiting.filter(one => one.item === key));
  // One change the host refuses, such as one this credential may not push, must not stop the others.
  let pushed = push(group.members.length ? group : alone());
  if ('refused' in pushed) pushed = push(alone());
  if ('refused' in pushed) return notStarted(`The test branch could not be pushed: ${pushed.refused}`);
  // The start is the last thing that can fail: a run whose start is not on this result counts for nobody.
  const { name, commit, members } = pushed;
  const left_out = [...choice.left_out, ...group.left_out].filter(left => !members.some(member => member.item === left.item));
  const left = waitAt(commit, members.some(member => member.item === key) ? 'tested' : 'turn');
  const started = start(name, commit);
  return 'not' in started ? notStarted(started.not)
    : { ...waiting(left, commit, started.url, members, left_out.find(one => one.item === key)?.why), outcome: 'started', left_out };
}

/** The chosen changes with their facts. Throws on a choice the rules of a run forbid. */
function checked({ waiting, limit }: Extract<Found, { state: 'choose' }>, { members }: Choice): Waiting[] {
  const wrong = (why: string) => new Error(`The choice of changes for the next full run cannot be used: ${why} Nothing was started.`);
  const chosen = members.map(item => {
    const one = waiting.find(each => each.item === item);
    if (!one) throw wrong(`${item} is not among the changes that wait.`);
    return one;
  });
  if (!chosen.length) throw wrong('it names no change.');
  if (new Set(members).size !== members.length) throw wrong('it names a change twice.');
  if (chosen.length > limit) throw wrong(`it names ${chosen.length} changes, and a run tests at most ${limit}.`);
  const due = chosen.find(one => one.reds >= REDS_BEFORE_ALONE);
  if (due && chosen.length > 1) throw wrong(`${due.item} was in ${due.reds} red runs it did not cause, so it is tested alone.`);
  return chosen;
}

/** The chosen changes merged into the landing branch one after the other. */
function joined(chosen: Waiting[]): { members: Member[]; tree: string; left_out: Choice['left_out'] } {
  const members: Member[] = [];
  const left_out: Choice['left_out'] = [];
  let [onTop, tree] = [tip, ''];
  for (const { item, change, head, since, reds } of chosen) {
    const at = proposedAt(change, head);
    const next = 'not' in at ? at : merged(onTop, head, { keep: true });
    if ('not' in next) left_out.push({ item, why: next.not });
    else if ('conflicts' in next) left_out.push({ item, why: `It does not merge on top of ${onto} and the changes before it: ${next.conflicts.join(', ')}.` });
    else {
      ({ commit: onTop, tree } = next);
      members.push({ item, change, head, since, reds });
    }
  }
  return { members, tree, left_out };
}

function push({ members, tree }: ReturnType<typeof joined>): { name: string; commit: string; members: Member[] } | { refused: string } {
  const commit = commitOf(tree, [tip, ...members.map(member => member.head)]);
  const name = newBranchName();
  const ran = spawnSync('git', ['push', '-q', 'origin', `${commit}:refs/heads/${name}`], { encoding: 'utf8' });
  return ran.status === 0 ? { name, commit, members } : { refused: ran.stderr.trim() };
}

function start(branch: string, commit: string): { url: string } | { not: string } {
  const ran = spawnSync('bash', ['-c', input('command')], {
    encoding: 'utf8', timeout: START_LIMIT_MS, env: { ...process.env, FULL_RUN_BRANCH: branch, FULL_RUN_HEAD: commit },
  });
  const output = [ran.stdout, ran.stderr].map(text => (text ?? '').trim()).filter(Boolean).join('\n').split('\n').slice(-20).join('\n').replace(/^/gm, '    ');
  if (ran.status !== 0)
    return { not: `The command in \`full_run_command\` ${ran.error ? `did not finish: ${ran.error.message}` : `failed with exit code ${ran.status}`}.\n\n${output}` };
  const url = (ran.stdout ?? '').trim().split('\n').at(-1)?.trim() ?? '';
  return /^https?:\/\/\S+$/.test(url) ? { url }
    : { not: `The command in \`full_run_command\` ended well but did not print the address of a run as its last line, so nothing can be read of one. It may have started one.\n\n${output}` };
}

/** `tested` starts the host round when the run at `commit` has finished, `turn` this stage. */
function waitAt(commit: string, event: 'tested' | 'turn') {
  const left = checksWait(change, { revision: commit }, event);
  // Failing here is safe: nothing was started, and the stage can be run again.
  if (!left.waits.length) throw new Error(`No wait could be left at ${commit}: ${left.why}`);
  return left.waits;
}

function waiting(waits: ReturnType<typeof waitAt>, at: string, url: string, members: Member[], why = '') {
  const tested = waits[0].event === 'tested';
  const full_run: FullRun = { ...base, state: tested ? 'running' : 'gathering', url, at, members, said: '' };
  const summary = tested
    ? `The full test run ${url} tests this change ${together(full_run, change)}, merged into ${onto}. The host round reads it when it has finished.`
    : `The full test run ${url} goes without this change: it tests ${members.map(member => member.change).join(', ')}.${why && ` ${why}`} When it has finished, this change goes into the next one.`;
  return { outcome: 'waiting', change, summary, returned: '', full_run, waits };
}

function notStarted(said: string) {
  return { outcome: 'not_started', change, summary: `No full test run was started for this change. ${said}`, returned: '', waits: [],
    full_run: { ...base, state: 'not_started', url: '', said } satisfies FullRun };
}

function behind(files: string[]) {
  const what = `The change conflicts with ${onto}, so no full test run can test it there. It goes back to its builder to be brought up to date, which costs no round.`;
  return { outcome: 'behind', change, summary: what, waits: [], full_run: { ...base, state: 'needed', url: '', said: '' } satisfies FullRun,
    returned: [`The change is proposed at ${change}`, what, `Conflicting files:\n${files.map(file => `- ${file}`).join('\n')}`,
      `Merge ${onto} into the change and resolve the conflicts, keeping what was approved. ${REGENERATE_IN_MERGE}`,
      'Commit on the same branch and push it to where the change is proposed, so the host looks again.'].join('\n\n') };
}
