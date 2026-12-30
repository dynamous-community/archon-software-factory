// Start the project's full test run on the change's own branch, when it needs one. The command is
// the `full_run_command` setting as it stands on the landing branch: no agent writes, picks or
// sees a word of it, and the change cannot alter the command that tests it.
//
// It starts nothing unless the branch on the host is at the commit our checks approved. That also
// refuses a pull request from a fork, whose branch the host of this repository does not hold.
//
// A command that fails, names no run or hangs is not tried again: it may have started one. The
// record says why, and the land gate asks an operator. The checkout is what was approved, so it
// may lack a file only the landing branch has, such as a CI workflow added since; the record says
// how far behind it is rather than guess from the command's words.
//
// Inputs: `command`; `change`, where the change is proposed; `onto`, the landing branch;
// `known`, what full-run-known.ts found; `judged`, the agent's `{ needed, why }`, empty when it was
// not asked. Output: the run's record (.shared/full-run.ts), `{}` when the project starts none.
import { execFileSync, spawnSync } from 'node:child_process';
import { emit, forge, input } from 'archon:script';
import { landingTip } from '../../.shared/fetched.ts';
import type { FullRun } from '../../.shared/full-run.ts';

// The command only starts a run. This ends one that hangs, which would hold the stage's slot.
const START_LIMIT_MS = 2 * 60_000;
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const known = JSON.parse(input('known'));
const onto = input('onto').trim();

emit(known.state === 'off' ? {} : known.state === 'run' ? known.run : begin(known.state === 'judged' ? known : JSON.parse(input('judged'))));

function begin(judged: { needed: boolean; why: string }): FullRun {
  const { head, content } = known as { head: string; content: string };
  const record = { why: judged.why, content, head };
  if (!judged.needed) return { ...record, state: 'not_needed', url: '', said: '' };
  const not = (said: string): FullRun => ({ ...record, state: 'not_started', url: '', said });

  let branch: string;
  try {
    const where = forge('resolve', { remote: input('change').trim(), web: true });
    if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') return not('The change names no pull request on the forge.');
    const read = forge('pr.view', { selector: { kind: 'number', ref: { repo: where.repo, number: where.subject.number } } });
    if (!read) return not('The forge gave no pull request for the change.');
    branch = read.pr.head;
    const at = git('ls-remote', 'origin', `refs/heads/${branch}`).split('\t')[0];
    if (read.pr.head_revision !== head || at !== head)
      return not(`The branch ${branch} is not at the commit our checks approved: the pull request is at ${read.pr.head_revision ?? 'no commit'}, and this repository has the branch at ${at || 'no commit'}.`);
  } catch (error) {
    return not(`The pull request's branch could not be read: ${error instanceof Error ? error.message : String(error)}`);
  }

  const ran = spawnSync('bash', ['-c', input('command')], {
    encoding: 'utf8', timeout: START_LIMIT_MS, env: { ...process.env, FULL_RUN_BRANCH: branch, FULL_RUN_HEAD: head },
  });
  const output = [ran.stdout, ran.stderr].map(text => (text ?? '').trim()).filter(Boolean).join('\n').split('\n').slice(-20).join('\n');
  if (ran.status !== 0) {
    const how = ran.error ? `did not finish: ${ran.error.message}` : `failed with exit code ${ran.status}`;
    return not(`The command in \`full_run_command\` ${how}.${output ? `\n\n${output.replace(/^/gm, '    ')}\n` : ''}${missing()}`);
  }
  const url = (ran.stdout ?? '').trim().split('\n').at(-1)?.trim() ?? '';
  if (!/^https?:\/\/\S+$/.test(url))
    return not(`The command in \`full_run_command\` ended well but did not print the address of a run as its last line, so nothing can be read of one. It may have started one.${output ? `\n\n${output.replace(/^/gm, '    ')}` : ''}`);
  return { ...record, state: 'running', url, said: '' };
}

/** What an operator can do when the command needs a file the branch does not have yet. */
function missing(): string {
  try {
    const behind = Number(git('rev-list', '--count', `HEAD..${landingTip(onto)}`));
    return behind ? `\nThe change's branch is ${behind} commit${behind === 1 ? '' : 's'} behind ${onto}. When the command needs a file that only ${onto} has, such as a CI workflow added since, merging ${onto} into the branch brings it: answer \`send-back\` and say so, and the run is started at the new commit.` : '';
  } catch { return ''; }
}
