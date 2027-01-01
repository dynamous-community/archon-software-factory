// The branches the factory tests finished changes on: one per full run, made by the full-run
// stage. Its one commit is the landing branch with every change in the run merged in: the first
// parent is the landing branch, each other parent is a change. So git says who is in a run, and
// the branch's name says which run of the stage made it, whose result holds the run's address.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { HostCommandError, forge, runId, runResult } from 'archon:script';
import type { FullRun } from './full-run.ts';

export type Ref = { repo: { host: string; path: string }; number: number };
export type TestBranch = { name: string; commit: string; madeBy: string; madeAt: number };

const PREFIX = 'factory/full-run/';
const NAME = /^factory\/full-run\/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z-([0-9a-f-]{32,36})$/;
// A run that was started and shows no check at all after this long is not coming.
const NO_CHECKS_AFTER_MS = 15 * 60_000;

export const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

export const newBranchName = () => `${PREFIX}${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}-${runId()}`;

/** Every test branch origin has, newest first. A name this pack did not write is not one. */
export function testBranches(): TestBranch[] {
  return git('ls-remote', 'origin', `refs/heads/${PREFIX}*`).split('\n').flatMap(line => {
    const [commit, ref] = line.split('\t');
    const name = ref?.replace('refs/heads/', '') ?? '';
    const made = NAME.exec(name);
    if (!made) return [];
    const [, year, month, day, hour, minute, second, madeBy] = made;
    return [{ name, commit, madeBy, madeAt: Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`) }];
  }).sort((a, b) => b.name.localeCompare(a.name));
}

/** The commits of the changes in a test branch's run. */
export function changesIn(branch: TestBranch): string[] {
  git('fetch', '-q', 'origin', branch.commit);
  return git('log', '-1', '--format=%P', branch.commit).split(' ').slice(1);
}

/** What the run of the stage that made the branch says: whether it still goes, and its record. */
function maker(branch: TestBranch): { active: boolean; record: FullRun | null } {
  try {
    const run = runResult(branch.madeBy);
    const record = run.result.kind === 'result' ? (run.result.value as { full_run?: FullRun } | null)?.full_run ?? null : null;
    return { active: run.id !== runId() && ['pending', 'running', 'paused'].includes(run.status), record: record?.at === branch.commit ? record : null };
  } catch (error) {
    // Exit code 2 is a refusal: no such run here, such as after its record was removed.
    if (error instanceof HostCommandError && error.exitCode === 2) return { active: false, record: null };
    throw error;
  }
}

/** The checks at the branch's commit: none at all, still to come, or settled as the engine settles them. */
function checksOf(ref: Ref, branch: TestBranch): 'none' | 'open' | 'settled' {
  const read = forge('checks.state', { ref, revision: branch.commit });
  if (read.units.length === 0 && read.runsPending !== true) return 'none';
  return read.summary.counts.pending > 0 || read.runsPending !== false || !read.required || read.required.summary.counts.pending > 0 ? 'open' : 'settled';
}

/**
 * Whether a full run on this branch goes or ended, with the record of the stage run that started
 * it. `none` when that stage run did not record a start: the machine stopped between the push and
 * the start, or the command failed. The checks a mere push started there would prove nothing.
 */
export function runOn(ref: Ref, branch: TestBranch): { state: 'going' | 'ended'; record: FullRun } | { state: 'none' } {
  const { record } = maker(branch);
  if (!record || !['running', 'gathering'].includes(record.state)) return { state: 'none' };
  const checks = checksOf(ref, branch);
  if (checks === 'none') return Date.now() - branch.madeAt < NO_CHECKS_AFTER_MS ? { state: 'going', record } : { state: 'none' };
  return { state: checks === 'open' ? 'going' : 'ended', record };
}

/** The pull request of a change and its branch, when origin holds that branch at `at`. */
export function proposedAt(url: string, at: string): { ref: Ref } | { not: string } {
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

/**
 * An object store of its own for merges that are only tried, on top of the repository's, gone when
 * the script ends. Trying every pair of 25 waiting changes left about 13,000 loose objects in the
 * clone, and git then cleaned up after every step (2027-01-02).
 */
let aside: NodeJS.ProcessEnv | undefined;
function triedAside(): NodeJS.ProcessEnv {
  if (aside) return aside;
  const objects = mkdtempSync(join(tmpdir(), 'factory-merges-'));
  process.on('exit', () => rmSync(objects, { recursive: true, force: true }));
  const others = process.env.GIT_ALTERNATE_OBJECT_DIRECTORIES;
  const own = git('rev-parse', '--path-format=absolute', '--git-path', 'objects');
  return aside = { ...process.env, GIT_OBJECT_DIRECTORY: objects, GIT_ALTERNATE_OBJECT_DIRECTORIES: others ? `${own}${delimiter}${others}` : own };
}

/**
 * `commit` merged into `onTop`, as a commit to merge the next one into. Only `merged` can read
 * that commit, unless `keep` writes it to the repository, for a branch that is pushed.
 */
export function merged(onTop: string, commit: string, { keep = false } = {}): { commit: string; tree: string } | { conflicts: string[] } {
  const env = keep ? process.env : triedAside();
  const ran = spawnSync('git', ['merge-tree', '--write-tree', '--name-only', '--no-messages', onTop, commit], { encoding: 'utf8', env });
  const [tree, ...conflicts] = (ran.stdout ?? '').trim().split('\n');
  if (ran.status === 1) return { conflicts };
  if (ran.status !== 0) throw new Error(`git merge-tree ${onTop} ${commit}: ${ran.stderr}`);
  return { commit: commitOf(tree, [onTop, commit], env), tree };
}

// The message names no change: a host would show the test branch on each one's page.
export function commitOf(tree: string, parents: string[], env = process.env): string {
  return execFileSync('git', ['-c', 'user.name=archon-full-run', '-c', 'user.email=full-run@localhost', 'commit-tree', tree,
    ...parents.flatMap(parent => ['-p', parent]), '-m', 'Test finished changes together'], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

export type Listed = {
  item: { key: string };
  run: { id: string; status: string; pack: { key: string; workflow: string } | null } | null;
  waitsOn: { on: string; event?: string; about?: unknown; workflow?: string | null }[];
};

/** Every item of the project in flight. The script API lists no waits; this is the host CLI it runs itself. */
export function itemsInFlight(project: string): Listed[] {
  const argv = JSON.parse(process.env.ARCHON_CLI_COMMAND ?? '[]') as string[];
  const ran = Bun.spawnSync([...argv, 'item', 'list', '--project', project, '--json'], { env: process.env, stdout: 'pipe', stderr: 'pipe' });
  let answer: { ok?: boolean; items?: Listed[]; refusal?: { message: string } } = {};
  try { answer = JSON.parse(ran.stdout.toString()); } catch { /* said below */ }
  if (!answer.ok || !answer.items) throw new Error(`archon item list gave no list (exit ${ran.exitCode}): ${answer.refusal?.message ?? ran.stderr.toString().trim()}`);
  return answer.items;
}

/** Whether a start of this pack's `stage` waits on the item. An installed pack's workflow is `owner/pack:stage`. */
export const startWaits = (listed: Listed, stage: string) =>
  listed.waitsOn.some(waits => waits.on === 'start' && waits.workflow?.split(':').at(-1) === stage);

/** Whether the item's host round has yet to say what it read of the run at `commit`. */
export const stillReads = (listed: Listed, commit: string) =>
  listed.waitsOn.some(waits => waits.on === 'event' && waits.about === commit)
  || startWaits(listed, 'stage-host')
  || (listed.run?.pack?.workflow === 'stage-host' && listed.run.status === 'running');

/**
 * Delete the test branches nothing needs: their run ended or never was, no item waits on them or
 * still reads them, and no open ask shows their run, which an operator may run again on the host.
 */
export function sweep(ref: Ref, project: string): string[] {
  // The maker is read before the items: once it has ended, the waits it left are in the list.
  const idle = testBranches().map(branch => ({ branch, ...maker(branch) })).filter(entry => !entry.active && checksOf(ref, entry.branch) !== 'open');
  if (!idle.length) return [];
  const items = itemsInFlight(project);
  const asked = new Set(items.filter(entry => entry.run?.status === 'completed' && entry.waitsOn.some(waits => waits.on === 'attention')
    && ['landgate', 'stage-host'].includes(entry.run.pack?.workflow ?? '')).flatMap(entry => {
    const { result } = runResult(entry.run?.id ?? '');
    return result.kind === 'result' ? (result.value as { full_run?: FullRun } | null)?.full_run?.at ?? [] : [];
  }));
  return idle.filter(({ branch, record }) => {
    const members = new Set((record?.members ?? []).map(member => member.item));
    const needed = asked.has(branch.commit) || items.some(entry =>
      entry.waitsOn.some(waits => waits.on === 'event' && waits.about === branch.commit) || (members.has(entry.item.key) && stillReads(entry, branch.commit)));
    // Only at the commit read above, so a branch someone moved stays.
    return !needed && spawnSync('git', ['push', '-q', `--force-with-lease=refs/heads/${branch.name}:${branch.commit}`, 'origin', `:refs/heads/${branch.name}`]).status === 0;
  }).map(({ branch }) => branch.name);
}
