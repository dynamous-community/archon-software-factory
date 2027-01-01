// Where a reviewed pull request from outside stands now: still open, still at the reviewed
// commit, its checks there, and whether it still merges. The first thing found that stops a
// landing is `blocked`, in the words the operator reads. It is read before the first ask too,
// so nobody is told to land what cannot land.
//
// Inputs: `review`, what `inspect` ended with; `change`, the pull request; `answered`, the
// option an operator chose, empty after a review. Writes nothing, but for the merge record of a
// pull request that is merged already.
import { emit, forge, input } from 'archon:script';
import { readMerged } from '../../.shared/merged.ts';

const review = JSON.parse(input('review'));
const head = String(review.head);
const change = input('change').trim();
const where = forge('resolve', { remote: change, web: true });
if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') throw new Error(`land-outside: ${change} names no pull request on the forge`);
const ref = { repo: where.repo, number: where.subject.number };
const seen = forge('pr.view', { selector: { kind: 'number', ref } });
if (!seen) throw new Error(`land-outside: the forge does not show ${change}`);
const { pr } = seen;
const facts = { head, onto: pr.base, title: seen.title, by: seen.author?.login ?? 'a contributor', checks: '', blocked: null };

if (pr.state !== 'open') {
  if (pr.state === 'merged') readMerged(change, pr.base);
  emit({ ...facts, outcome: 'closed' });
} else if (review.outcome === 'return' || review.outcome === 'replan') {
  emit({ ...facts, outcome: 'returned' });
} else {
  const checks = readChecks();
  const blocked = stopped() ?? checks.blocked;
  const said = input('answered').trim() === 'land';
  emit({ ...facts, checks: checks.said, blocked, outcome: !said ? 'ask' : blocked ? 'blocked' : 'go' });
}

function readChecks() {
  const read = forge('checks.state', { ref, revision: head });
  const names = (state: string) => [...new Set(read.units.filter(unit => unit.state === state).map(unit => unit.unit.name))].join(', ');
  const { state, counts } = read.summary;
  if (counts.red) return { said: `red: ${names('red')}`, blocked: {
    why: `Checks failed at the reviewed commit: ${names('red')}.`,
    todo: 'If the change is at fault, tell the contributor. If it is not, run the checks again and answer `land` once they are green.', option: null } };
  if (read.approvalPending) return { said: 'waiting for a maintainer to allow them to run', blocked: {
    why: "The project's checks have not run: the forge waits for a maintainer to allow them for this contributor.",
    todo: 'Allow them on the pull request, and answer `land` once they are green.', option: 'land' } };
  if (state === 'pending' || read.runsPending) return { said: `still running${names('pending') ? `: ${names('pending')}` : ''}`, blocked: {
    why: 'The checks at the reviewed commit are still running.', todo: 'Answer `land` once they are green.', option: 'land' } };
  if (state !== 'green' && state !== 'none') return { said: `not green (${state}): ${names(state)}`, blocked: {
    why: `The checks at the reviewed commit are not green. The forge reports them as ${state}: ${names(state)}.`,
    todo: 'Look at them on the pull request, and answer `land` once they are green.', option: 'land' } };
  return { said: state === 'green' ? `green (${counts.green})` : 'none reported', blocked: null };
}

function stopped() {
  if (pr.head_revision !== head) return {
    why: `The contributor pushed after the review: the pull request is at ${pr.head_revision}, and ${head} was reviewed.`,
    todo: 'Have it reviewed again: remove the label `factory-review` from it and add it again. That review replaces this question.', option: null };
  if (pr.is_draft) return {
    why: 'The pull request is a draft.', todo: 'Answer `land` once the contributor, or you, marked it ready for review.', option: 'land' };
  if (forge('pr.merge-state', { ref }).mergeable === 'conflict') return {
    why: `It conflicts with ${pr.base}.`,
    todo: `Ask the contributor to bring it up to date with ${pr.base}, and answer \`mine\`. Their new commit needs a new review, which asks you again.`, option: 'mine' };
  return null;
}
