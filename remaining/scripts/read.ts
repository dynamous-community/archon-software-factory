// After a merge: is the issue this item was ordered from still open? A change that closes
// its issue closes it on the forge when it lands; one that only refers to it leaves it open.
// So the issue's state, read from the forge, decides whether there is anything to judge: the
// change's text is never parsed for that. A work order, or a member of one, is not judged
// here: the order-done stage owns what the order delivered and what it left open.
//
// Inputs: `ordered`, the order stage's result, whose `issue` is the issue the item was
// ordered from (null when none); `change`, where the landed change was proposed. A forge
// read that fails fails the run, so the check shows as failed rather than as done.
import { emit, forge, input, item } from 'archon:script';

const ordered = JSON.parse(input('ordered') || 'null');
const issueRef: { repo: { host: string; path: string }; number: number } | null = ordered?.issue ?? null;
const read = item();
const inOrder = read?.workOrder != null
  || (read?.links ?? []).some(link => link.kind === 'part_of' && link.direction === 'outgoing' && link.ended === null);

if (inOrder) {
  emit({ state: 'order', why: 'The item is a work order or part of one; the order-done stage reports what the order left open.' });
} else if (!issueRef) {
  emit({ state: 'none', why: 'The item was ordered from no issue, so it is done when its change lands.' });
} else {
  const issue = forge('workitem.view', { ref: issueRef });
  const seen = { url: issue.url, title: issue.title, body: issue.body };
  if (issue.state === 'closed') {
    emit({ state: 'closed', why: `${issue.url} is closed.`, issue: seen });
  } else {
    const remote = input('change').trim();
    const where = forge('resolve', { remote, web: true });
    if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') throw new Error(`${remote} names no pull request on the forge.`);
    const pr = forge('pr.view', { selector: { kind: 'number', ref: { repo: where.repo, number: where.subject.number } } });
    emit({
      state: 'open',
      why: `${issue.url} is still open after ${pr.pr.url} landed.`,
      issue: seen,
      change: { url: pr.pr.url, title: pr.title, body: pr.body },
    });
  }
}
