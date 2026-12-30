// A host round that ends `waiting` leaves a wait on the checks at the change's head. A pull
// request that conflicts with the branch it targets gets no pull-request checks on GitHub,
// so that wait is never met and the item sits until its wait is overdue. This reads whether
// the change merges. When the forge says it conflicts at the head the agent read, the round
// ends `behind`: the change goes to its builder to be brought up to date, and back to the
// host round, which reads its checks then. A conflict is the landing branch moving, not a
// fault of the change, so `behind` starts a binding with no start limit and costs no round.
// Any other reading, `unknown` included (the forge has not computed it yet), leaves the
// round as the agent ended it.
//
// A failed read leaves the round as the agent ended it too, and says so in its notes: the
// wait is what happened before this node existed, and the attention queue lists it once
// it is overdue.
//
// Inputs: `last`, the host agent's result; `change`, where the change is proposed.
import { emit, forge, input } from 'archon:script';
import { REGENERATE_IN_MERGE } from '../../.shared/bring-up-to-date.ts';

type Finding = { what: string; where: string; from: string; evidence: string; evidence_kind: 'ran' | 'read' };
type HostRound = { outcome?: string; summary?: string; head?: string; findings?: Finding[]; notes?: string } & Record<string, unknown>;

const last: HostRound = JSON.parse(input('last') || '{}');
const change = input('change').trim();
emit(last.outcome === 'waiting' && change ? conflicted(last, change) : last);

function conflicted(last: HostRound, change: string): HostRound {
  let state;
  try {
    const where = forge('resolve', { remote: change, web: true });
    if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') return last;
    state = forge('pr.merge-state', { ref: { repo: where.repo, number: where.subject.number } });
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    return { ...last, notes: [last.notes, `Whether the change merges could not be read, so the round waits on its checks: ${why}`].filter(Boolean).join(' ') };
  }
  // The agent read one head; a push since then is read by the round the wait starts.
  if (state.mergeable !== 'conflict' || (last.head && state.head_revision !== last.head)) return last;
  const behind = `${state.behind} commit${state.behind === 1 ? '' : 's'} behind ${state.base_branch}`;
  return {
    ...last,
    outcome: 'behind',
    summary: `The change conflicts with ${state.base_branch} (${behind}), so the host runs no checks on it: it goes back to its builder to be brought up to date, which costs no round. ${last.summary ?? ''}`.trim(),
    findings: [...(last.findings ?? []), {
      what: `Merge ${state.base_branch} into the change and resolve the conflicts, keeping what was approved, then push. ${REGENERATE_IN_MERGE}`,
      where: `the change's branch against ${state.base_branch}`,
      from: 'the forge: the change does not merge',
      evidence: JSON.stringify(state),
      evidence_kind: 'read',
    }],
  };
}
