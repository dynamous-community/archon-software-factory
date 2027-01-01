// What one run of land-outside ended with, and the one ask it leaves. The ask is the same each
// time: the change, what the review said, where its checks stand and, when something stands in
// the way of landing it, what that is. What to do about it goes where the recommendation does.
import { emit, input } from 'archon:script';

/** What stands in the way, what to do about it, and the answer that goes with that, if one does. */
type Blocked = { why: string; todo: string; option: 'land' | 'mine' | null };
const parse = (name: string) => JSON.parse(input(name) || 'null');
const review = parse('review');
const read = parse('read');
const change = input('change').trim();
const { onto, title, by, head } = read;
const merge = parse('merge');

const blocked: Blocked | null = merge?.outcome === 'landed' ? null : read.blocked ?? held() ?? untested() ?? unmerged();
const outcome = read.outcome === 'go' ? (blocked ? 'not_landed' : 'landed') : read.outcome === 'blocked' ? 'not_landed' : read.outcome;
const name = `${by}'s pull request "${title}"`;
const summary = {
  ask: `${name} was reviewed and waits for an operator.`,
  not_landed: `${name} was not merged. ${blocked?.why ?? ''}`,
  landed: `${name}: ${merge?.said ?? ''}`,
  closed: `${name} is already merged or closed.`,
  returned: `The review asked ${by} for changes, so the next step is theirs.`,
}[outcome as string];
emit({ outcome, summary, change, head, asks: outcome === 'ask' || outcome === 'not_landed' ? [ask()] : [] });

function held(): Blocked | null {
  const hold = parse('hold');
  return hold?.outcome !== 'held' ? null : {
    why: `${onto} is red: ${hold.failing.join(', ')} failed there at ${hold.at}. Nothing but its repair lands while it is red.`,
    todo: `Answer \`land\` once ${onto} is green. When this pull request is the repair, merge it yourself.`, option: 'land' };
}

function untested(): Blocked | null {
  const tree = parse('combined');
  const told = 'Tell the contributor what has to change, and answer `mine`. Their new commit needs a new review, which asks you again.';
  switch (tree?.result) {
    case 'pushed': return {
      why: `The contributor pushed while it was being landed: the pull request is at ${tree.head}, and ${head} was reviewed.`,
      todo: 'Have it reviewed again: remove the label `factory-review` from it and add it again. That review replaces this question.', option: null };
    case 'conflict': return { why: `It conflicts with ${onto} in ${tree.conflicts.join(', ')}.`, todo: told, option: 'mine' };
    case 'failed': return {
      why: `Merged into ${onto} as it is now (${tree.base}), it fails \`${tree.command}\`, although it may be green alone:\n\n\`\`\`\n${tree.lines}\n\`\`\``,
      todo: `${told} When ${onto} itself is at fault, answer \`land\` once it is repaired.`, option: 'mine' };
    case 'unchecked': return {
      why: 'Nothing would have checked it: the project has no checks at this commit, and names no command in its land policy or `validate_command`.',
      todo: 'Name a command there and answer `land`, or check and merge it yourself.', option: null };
    default: return null;
  }
}

function unmerged(): Blocked | null {
  switch (merge?.outcome) {
    case 'moved': return { why: `${onto} moved while the change was being checked against it.`, todo: 'Answer `land` to check it again on the new state.', option: 'land' };
    case 'stop': return { why: `${merge.said}.`, todo: 'Look at what the forge said. Once it no longer holds, answer `land`, which first reads whether the pull request merged after all.', option: 'land' };
    default: return null;
  }
}

function ask() {
  const open = (review.asks ?? []) as { question: string; context: string; options?: { id: string; does: string }[]; recommendation?: { option: string | null; why: string } | null }[];
  const notes = (review.notes ?? []) as { what: string; where: string }[];
  const undecided = review.outcome === 'ask';
  return {
    question: outcome === 'not_landed' ? `${name} was not merged. Try again, or deal with it yourself?`
      : undecided ? `The review of ${name} left a question for you. Merge it as it is, or deal with it yourself?`
      : `The review would approve ${name}. Merge it?`,
    context: [
      blocked ? `**${outcome === 'not_landed' ? 'What stood in the way' : 'What stands in the way now'}.** ${blocked.why}` : '',
      `${change} by ${by}, into \`${onto}\`. Reviewed commit: ${head}.`,
      `**The review** ${undecided ? 'left a question' : 'would approve it'}. ${review.summary}`,
      read.checks ? `**The project's checks at that commit:** ${read.checks}.` : '',
      ...open.map(a => [`**Question from the review:** ${a.question}`, a.context,
        (a.options ?? []).map(o => `- ${o.id}: ${o.does}`).join('\n'),
        a.recommendation ? `The review recommends ${a.recommendation.option ?? 'none'}: ${a.recommendation.why}` : ''].filter(Boolean).join('\n\n')),
      undecided && review.findings?.length ? `**What the review would have changed:**\n${list(review.findings)}` : '',
      notes.length ? `**Notes that do not hold it:**\n${list(notes)}` : '',
    ].filter(Boolean).join('\n\n'),
    recommendation: blocked ? { option: blocked.option, why: blocked.todo }
      : undecided ? { option: null, why: 'the review left the decision to you.' }
      : { option: 'land', why: `The review would approve it, and nothing stands in the way. It is still checked together with ${onto} before it merges.` },
    artifacts: [],
  };
}

function list(items: { what: string; where: string }[]) {
  return items.map(item => `- ${item.what}${item.where ? ` (${item.where})` : ''}`).join('\n');
}
