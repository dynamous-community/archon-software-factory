// Before a landing (land, land-outside): does the tree the landing branch would have after this change
// pass the project's combined-tree check? It builds that tree in a throwaway worktree, from
// the landing branch as it is now and the change at the exact head it reads, commits the
// merge there (a check may read history, such as trailers on the change's commits), runs the
// command, and removes the worktree whether the command passed or not. It pushes nothing and
// moves no branch: the land agent decides what follows from the result.
//
// Two changes that are each green can break the branch together, when one lands after the
// other's checks ran. The host's checks at the change's head cannot see that; this can.
//
// Inputs: `change`, where the change is proposed (empty with no host); `onto`, the landing
// branch; `command`, what the `command` node read from the policy, as `{ command, why }`;
// `validate_command`, the command the maintainers declared; `approved`, see below.
// On a host the landing branch and the head are fetched from `origin`; with no host they
// are the local branch and this run's checkout's HEAD. The command runs in the tree's root
// with `LAND_BASE` (the landing branch's commit) and `LAND_HEAD` (the change's head) set.
//
// On a host whose policy names no command, the host's checks at the head are what is read.
// When the host reports none there, nothing would check the change: the declared command
// runs instead.
//
// The commit that was approved is `approved` when the stage names it, as for a pull request from
// outside. Else it is this checkout's HEAD: what was approved, or what catch-up took in and
// found to carry the same change. When the change's head on the host is another commit, the
// approval does not cover it: the result is `pushed`, nothing is checked and nothing merges.
//
// Result: `pushed`, `passed`, `failed` with the command's last lines, `conflict` with the conflicting
// files, `skipped` when no command runs and the host's checks at the head are read, or
// `unchecked` when nothing checks the change at all: no command, and no host checks there.
// A command that does not finish gives no result: the run fails.
// `base`, `head` and `commit` (the checked merge, never pushed) say exactly what was checked,
// so the agent merges pinned to `head` and, with no host, moves the landing branch from
// `base` to `commit` only.
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { emit, forge, input } from 'archon:script';
import { checksAt } from '../branch-checks.ts';
import { fetchedBranch } from '../fetched.ts';

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const parse = (name: string) => { try { return JSON.parse(input(name) || 'null'); } catch { return null; } };
const tail = (text: string, lines: number) => text.split('\n').slice(-lines).join('\n').trim();

// Long, because a project's check may first wait its turn behind others on the machine.
// It only ends a check that hangs, which would otherwise hold the one landing slot.
const CHECK_LIMIT_MS = 2 * 60 * 60_000;

const root = git(process.cwd(), 'rev-parse', '--show-toplevel');
const change = input('change').trim();
const onto = input('onto').trim();
const named = String(parse('command')?.command ?? '').trim();
const declared = input('validate_command').trim();
if (!onto) throw new Error('combined: no landing branch was given');

// What would land, read now: they may have moved since the change was called ready.
let base: string;
let head: string;
let hostChecks = 0;
if (change) {
  const where = forge('resolve', { remote: change, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr')
    throw new Error(`combined: ${change} names no pull request on the forge (${JSON.stringify(where)})`);
  const read = forge('pr.view', { selector: { kind: 'number', ref: { repo: where.repo, number: where.subject.number } } });
  const at = read?.pr.head_revision;
  if (!at) throw new Error(`combined: the forge gave no head commit for pull request ${where.subject.number}`);
  base = fetchedBranch(onto, root);
  git(root, 'fetch', '-q', 'origin', at);
  head = at;
  if (!named) hostChecks = checksAt({ repo: where.repo, number: where.subject.number }, head).units.length;
} else {
  base = git(root, 'rev-parse', `refs/heads/${onto}`);
  head = git(root, 'rev-parse', 'HEAD');
}

// With no host, the `command` node already fell back to the declared command.
const command = named || (change && hostChecks === 0 ? declared : '');
const approved = input('approved').trim() || git(root, 'rev-parse', 'HEAD');
const facts = { onto, base, head, approved, command };
emit(head !== approved ? { result: 'pushed', ...facts, commit: '', lines: '', conflicts: [], removed: true }
  : command ? check() : { result: hostChecks > 0 ? 'skipped' : 'unchecked', ...facts, commit: '', lines: '', conflicts: [], removed: true });

function check() {
  const tree = join(process.env.NODE_SCRATCH_DIR ?? '', `combined-${head.slice(0, 9)}`);
  if (!process.env.NODE_SCRATCH_DIR) throw new Error('combined: NODE_SCRATCH_DIR is not set');
  git(root, 'worktree', 'add', '-q', '--detach', tree, base);
  let result: { result: 'passed' | 'failed' | 'conflict'; commit: string; lines: string; conflicts: string[] };
  let removed = false;
  try {
    const merged = spawnSync('git', ['-c', 'user.name=archon-land-check', '-c', 'user.email=land-check@localhost',
      'merge', '-q', '--no-ff', '--no-edit', head], { cwd: tree, encoding: 'utf8' });
    if (merged.status !== 0) {
      const conflicts = spawnSync('git', ['diff', '--name-only', '--diff-filter=U'], { cwd: tree, encoding: 'utf8' })
        .stdout.split('\n').filter(Boolean);
      spawnSync('git', ['merge', '--abort'], { cwd: tree });
      result = { result: 'conflict', commit: '', lines: tail(`${merged.stdout}\n${merged.stderr}`, 20), conflicts };
    } else {
      const commit = git(tree, 'rev-parse', 'HEAD');
      const ran = spawnSync('bash', ['-c', command], {
        cwd: tree,
        encoding: 'utf8',
        env: { ...process.env, LAND_BASE: base, LAND_HEAD: head },
        maxBuffer: 64 * 1024 * 1024,
        timeout: CHECK_LIMIT_MS,
      });
      // It never finished, so it says nothing about the change: fail this run for an
      // operator to resume, and do not send a sound change back to its builder.
      if (ran.error) throw new Error(`combined: the check did not finish: ${ran.error.message}`);
      const output = `${ran.stdout ?? ''}\n${ran.stderr ?? ''}`;
      result = { result: ran.status === 0 ? 'passed' : 'failed', commit, lines: ran.status === 0 ? '' : tail(output, 80), conflicts: [] };
    }
  } finally {
    // Always removed, passed or not; `--force` because the command leaves untracked files
    // (an install, build output). The engine would remove it with the node scratch anyway.
    removed = spawnSync('git', ['worktree', 'remove', '--force', tree], { cwd: root }).status === 0;
    if (!removed) console.error(`combined: could not remove the worktree ${tree}`);
  }
  return { ...facts, ...result, removed };
}
