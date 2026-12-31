// One full test run for every finished change that waits. The stage runs one at a time, so what
// it reads here no other start of it changes meanwhile.
//
// - A run with this change in it goes, or ended and was not read yet: wait at its commit for the
//   host round (`tested`).
// - A run without it goes: wait at its commit for this stage (`turn`).
// - None goes: merge every waiting change into the landing branch, up to `size`, push that as a
//   test branch, start the project's command on it, and wait there.
//
// Who waits is read from the engine, who is in a run from the test branch's parents. The longest
// waiting goes first; when it was in two runs that others turned red, it goes alone. When this
// change's own last run was red and its host round named the cause, the changes of that run whose
// host rounds still read it come along, except the named ones, so that the others go together.
//
// The command is the `full_run_command` setting as it stands on the landing branch: no agent
// writes, picks or sees a word of it. Only a branch origin holds, at the commit our checks
// approved, goes into a run, so nothing from a fork does. A command that fails, names no run or
// hangs is not tried again: it may have started one. An operator is asked at the land gate.
//
// Outcomes: `waiting`, with the wait; `behind`, the change conflicts with the landing branch;
// `not_started`, with the reason in the record, which the host round and the land gate pass on.
// Inputs: `command`; `size`; `change`; `onto`, the landing branch; `rounds`, every host round on
// the item, the last of which said that the change needs a run.
import { spawnSync } from 'node:child_process';
import { emit, forge, input, item, runResult } from 'archon:script';
import { REGENERATE_IN_MERGE } from '../../.shared/bring-up-to-date.ts';
import { checksWait } from '../../.shared/checks-wait.ts';
import { fetchedBranch } from '../../.shared/fetched.ts';
import { REDS_BEFORE_ALONE, type FullRun, type Member, together } from '../../.shared/full-run.ts';
import { contentOf } from '../../.shared/own-diff.ts';
import { type Listed, changesIn, git, itemsInFlight, newBranchName, runOn, startWaits, stillReads, sweep, testBranches } from '../../.shared/test-branches.ts';

// The command only starts a run. This ends one that hangs, which would hold the stage's slot.
const START_LIMIT_MS = 2 * 60_000;
type Candidate = Member & { onto: string };

const change = input('change').trim();
const onto = input('onto').trim();
const size = Number(input('size'));
if (!Number.isInteger(size) || size < 1) throw new Error(`The setting \`full_run_size\` must be a whole number of at least 1, not '${input('size')}'.`);
const own = item()?.item;
if (!own) throw new Error('This stage runs on an item: it reads who else waits from the project the item is in.');

const rounds: { result?: { full_run?: FullRun } | null }[] = JSON.parse(input('rounds') || '[]');
const asked = rounds.at(-1)?.result?.full_run;
const head = git('rev-parse', 'HEAD');
const tip = fetchedBranch(onto);
const content = contentOf(head, tip);
const since = asked?.since ?? new Date().toISOString();
const reds = asked?.reds ?? 0;
const base = { why: asked?.why ?? '', content, head, onto, since, reds };
const me: Candidate = { item: own.key, change, head, since, reds, onto };

emit(stage());

function stage() {
  if (!input('command').trim()) return notStarted('The project names no `full_run_command` any more.');
  const mine = proposedAt(change, head);
  if ('not' in mine) return notStarted(mine.not);
  const clean = merged(tip, head);
  if ('conflicts' in clean) return behind(clean.conflicts);

  const newest = testBranches()[0];
  const last = newest ? runOn(mine.ref, newest) : { state: 'none' as const };
  if (newest && last.state !== 'none') {
    const inside = changesIn(newest).some(commit => commit === head || contentOf(commit, tip) === content);
    // A second wait at a commit whose result the item was already woken for is never met.
    const read = rounds.some(round => round.result?.full_run?.at === newest.commit);
    const { url, members = [] } = last.record;
    if (inside && !read) return waiting(waitAt(newest.commit, 'tested'), newest.commit, url, members);
    if (last.state === 'going') return waiting(waitAt(newest.commit, 'turn'), newest.commit, url, members);
  }

  sweep(mine.ref, own!.projectKey);
  const items = itemsInFlight(own!.projectKey);
  const before = newest && last.state === 'ended' ? { commit: newest.commit, members: last.record.members ?? [] } : null;
  const ready = [me, ...items.filter(entry => entry.item.key !== own!.key).flatMap(entry => candidate(entry, before))]
    .sort((a, b) => a.since.localeCompare(b.since));
  // One change the host refuses, such as one this credential may not push, must not stop the others.
  let pushed = push(choose(ready));
  if ('refused' in pushed) pushed = push(choose([me]));
  if ('refused' in pushed) return notStarted(`The test branch could not be pushed: ${pushed.refused}`);
  // The start is the last thing that can fail: a run whose start is not on this result counts for nobody.
  const { name, commit, members } = pushed;
  const left = waitAt(commit, members.some(member => member.item === me.item) ? 'tested' : 'turn');
  const started = start(name, commit);
  return 'not' in started ? notStarted(started.not) : waiting(left, commit, started.url, members);
}

/** The change an item in flight waits to have tested, or none. */
function candidate(entry: Listed, before: { commit: string; members: Member[] } | null): Candidate[] {
  if (entry.waitsOn.some(waits => waits.on === 'hold')) return [];
  if (startWaits(entry, 'full-run') || entry.waitsOn.some(waits => waits.on === 'event' && waits.event === 'turn')) {
    if (!entry.run) return [];
    const { result } = runResult(entry.run.id);
    const value = result.kind === 'result' ? result.value as { change?: string; full_run?: FullRun } | null : null;
    const run = value?.full_run;
    return value?.change && run?.since && run.onto ? [{ item: entry.item.key, change: value.change, head: run.head, since: run.since, reds: run.reds ?? 0, onto: run.onto }] : [];
  }
  const cause = asked?.state === 'other' && asked.at === before?.commit ? asked.caused_by ?? [] : [];
  const member = cause.length ? before?.members.find(other => other.item === entry.item.key) : undefined;
  if (!member || cause.includes(member.change) || !stillReads(entry, before!.commit)) return [];
  // One due to be tested alone waits until its own host round has cleared it.
  return member.reds + 1 < REDS_BEFORE_ALONE ? [{ ...member, reds: member.reds + 1, onto }] : [];
}

/** The longest waiting change that can be tested now, and with it the others that fit. */
function choose(ready: Candidate[]): { members: Member[]; tree: string } {
  const members: Member[] = [];
  let [onTop, tree] = [tip, ''];
  for (const next of ready) {
    const alone = next.reds >= REDS_BEFORE_ALONE;
    if (next.onto !== onto || (alone && members.length)) continue;
    if (next.item !== me.item && 'not' in proposedAt(next.change, next.head)) continue;
    const joined = merged(onTop, next.head);
    if ('conflicts' in joined) continue;
    ({ commit: onTop, tree } = joined);
    const { onto: _, ...member } = next;
    members.push(member);
    if (alone || members.length === size) break;
  }
  return { members, tree };
}

/** The tree of `commit` merged into `onTop`, with a commit to merge the next one into. */
function merged(onTop: string, commit: string): { commit: string; tree: string } | { conflicts: string[] } {
  const ran = spawnSync('git', ['merge-tree', '--write-tree', '--name-only', '--no-messages', onTop, commit], { encoding: 'utf8' });
  const [tree, ...conflicts] = (ran.stdout ?? '').trim().split('\n');
  if (ran.status === 1) return { conflicts };
  if (ran.status !== 0) throw new Error(`git merge-tree ${onTop} ${commit}: ${ran.stderr}`);
  return { commit: commitOf(tree, onTop, commit), tree };
}

// The message names no change: a host would show the test branch on each one's page.
function commitOf(tree: string, ...parents: string[]): string {
  return git('-c', 'user.name=archon-full-run', '-c', 'user.email=full-run@localhost', 'commit-tree', tree,
    ...parents.flatMap(parent => ['-p', parent]), '-m', 'Test finished changes together');
}

function push({ members, tree }: ReturnType<typeof choose>): { name: string; commit: string; members: Member[] } | { refused: string } {
  const commit = commitOf(tree, tip, ...members.map(member => member.head));
  const name = newBranchName();
  const ran = spawnSync('git', ['push', '-q', 'origin', `${commit}:refs/heads/${name}`], { encoding: 'utf8' });
  return ran.status === 0 ? { name, commit, members } : { refused: ran.stderr.trim() };
}

/** The pull request of a change and its branch, when origin holds that branch at `at`. */
function proposedAt(url: string, at: string): { ref: { repo: { host: string; path: string }; number: number } } | { not: string } {
  const where = forge('resolve', { remote: url, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') return { not: 'The change names no pull request on the forge.' };
  const ref = { repo: where.repo, number: where.subject.number };
  const pr = forge('pr.view', { selector: { kind: 'number', ref } })?.pr;
  if (!pr) return { not: 'The forge gave no pull request for the change.' };
  if (pr.state !== 'open') return { not: `The pull request is ${pr.state}.` };
  const here = git('ls-remote', 'origin', `refs/heads/${pr.head}`).split('\t')[0];
  if (pr.head_revision !== at || here !== at)
    return { not: `The branch ${pr.head} is not at the commit our checks approved: the pull request is at ${pr.head_revision ?? 'no commit'}, and this repository has the branch at ${here || 'no commit'}.` };
  git('fetch', '-q', 'origin', at);
  return { ref };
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

function waiting(waits: ReturnType<typeof waitAt>, at: string, url: string, members: Member[]) {
  const tested = waits[0].event === 'tested';
  const full_run: FullRun = { ...base, state: tested ? 'running' : 'gathering', url, at, members, said: '' };
  const summary = tested
    ? `The full test run ${url} tests this change ${together(full_run, change)}, merged into ${onto}. The host round reads it when it has finished.`
    : `The full test run ${url} goes without this change: it tests ${members.map(member => member.change).join(', ')}. When it has finished, this change goes into the next one.`;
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
