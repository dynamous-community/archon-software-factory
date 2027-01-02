// Every change on its way to the landing branch, as facts, for the agent that runs the merge
// queue. It judges nothing and changes nothing but fetched commits. A script, because an agent
// that compared every pair of open changes by itself cost a processor core all day (2027-01-01).
//
// A change is an item in flight with an open pull request against the landing branch. `cleared`:
// its item waits for the land stage to start, which only a land gate's `land`, an operator's
// answer or a catch-up of such a change leads to, and no hold keeps it. `ready`: its checks are
// through and it is at the land gate or past it, cleared or not. `approved` is the commit
// that was cleared, when the run before says it. `collides_with` are the changes git cannot merge
// with it; only pairs that touch a common file are tried, since others cannot conflict.
//
// `ordered` is the rest of what the project has ordered: items with no open change yet, with what
// their plan says they will change when the plan is the last thing that ran on them.
//
// Input: `onto`, the landing branch.
import { emit, forge, input, item, runResult } from 'archon:script';
import { fetchedBranch } from '../../.shared/fetched.ts';
import { type Listed, git, itemsInFlight, merged, startWaits } from '../../.shared/test-branches.ts';

type InFlight = Listed & {
  run: (Listed['run'] & { outcome?: string | null; completedAt?: string | null }) | null;
  pullRequest?: { url: string; merged: boolean } | null;
};

const onto = input('onto').trim();
const project = item()?.item.projectKey;
if (!project) throw new Error('This stage runs on an item: it reads the changes of the project the item is in.');
const tip = fetchedBranch(onto);

const items = itemsInFlight(project) as InFlight[];
const unread: { item: string; change: string; why: string }[] = [];
const open = items.flatMap(entry => {
  const url = entry.pullRequest?.url;
  if (!url || entry.pullRequest?.merged) return [];
  const not = (why: string) => { unread.push({ item: entry.item.key, change: url, why }); return []; };
  const where = forge('resolve', { remote: url, web: true });
  if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') return not('It names no pull request on the forge.');
  const pr = forge('pr.view', { selector: { kind: 'number', ref: { repo: where.repo, number: where.subject.number } } })?.pr;
  if (!pr?.head_revision) return not('The forge gave no head commit.');
  if (pr.state !== 'open' || pr.base !== onto) return [];
  return [{ entry, url, head: pr.head_revision, title: pr.title ?? '', draft: pr.is_draft === true }];
});
if (open.length) git('fetch', '-q', 'origin', ...open.map(one => one.head));

const read = open.map(({ entry, url, head, title, draft }) => {
  const rows = git('diff', '--numstat', '--no-renames', `${tip}...${head}`).split('\n').filter(Boolean).map(line => line.split('\t'));
  const sum = (column: number) => rows.reduce((total, row) => total + (Number(row[column]) || 0), 0);
  const onTip = merged(tip, head);
  return {
    item: entry.item.key, change: url, title, head,
    cleared: cleared(entry),
    ready: ready(entry),
    ...(cleared(entry) ? { approved: approvedAt(entry) } : {}),
    draft,
    ...stands(entry),
    size: { files: rows.length, added: sum(0), removed: sum(1) },
    behind_by: Number(git('rev-list', '--count', `${head}..${tip}`)),
    conflicts_with_branch: 'conflicts' in onTip ? onTip.conflicts : [],
    files: rows.map(row => row[2]),
    onTip: 'conflicts' in onTip ? '' : onTip.commit,
  };
});

/** The stages a change reaches only with its checks through. One that comes back is at another stage by then. */
function ready(entry: InFlight): boolean {
  return cleared(entry) || ['landgate', 'land', 'catchup'].includes(entry.run?.pack?.workflow ?? '');
}

/** Where the item stands: its last run, and what it waits on. */
function stands(entry: InFlight) {
  return {
    stage: entry.run ? `${entry.run.pack?.workflow ?? ''} ${entry.run.status} ${entry.run.outcome ?? ''}`.trim() : '',
    run: entry.run?.id ?? '',
    waits_on: entry.waitsOn.map(on => [on.on, on.workflow?.split(':').at(-1) ?? on.event].filter(Boolean).join(' ')),
  };
}

/** What the plan of an item that is not built yet will change, when its last run was that plan. */
function planned(entry: InFlight) {
  if (entry.run?.pack?.workflow !== 'plan' || entry.run.outcome !== 'planned') return {};
  const { result } = runResult(entry.run.id);
  const plan = result?.kind === 'result' ? result.value as { recommend: string; options: { name: string; does: string; size: string }[]; carried_by: string; disappears: string } | null : null;
  if (!plan) return {};
  const option = plan.options.find(one => one.name === plan.recommend);
  return { plan: { does: option?.does ?? '', size: option?.size ?? '', carried_by: plan.carried_by, disappears: plan.disappears } };
}

function cleared(entry: InFlight): boolean {
  return startWaits(entry, 'land') && !entry.waitsOn.some(on => on.on === 'hold');
}

/** The head the land gate or catch-up read, from the result of the run that led to this landing. */
function approvedAt(entry: InFlight): string {
  const result = entry.run ? runResult(entry.run.id).result : null;
  const value = result?.kind === 'result' ? result.value as { head?: string; approved?: string } | null : null;
  return value?.approved || value?.head || '';
}

const collides: Record<string, string[]> = Object.fromEntries(read.map(one => [one.item, []]));
read.forEach((a, i) => read.slice(i + 1).forEach(b => {
  if (!a.onTip || !b.onTip || !a.files.some(file => b.files.includes(file))) return;
  if (!('conflicts' in merged(a.onTip, b.head))) return;
  collides[a.item].push(b.item);
  collides[b.item].push(a.item);
}));

const seen = new Set([...read.map(one => one.item), ...unread.map(one => one.item)]);
emit({
  onto, tip, unread,
  ordered: items.filter(entry => entry.item.key !== item()?.item.key && !seen.has(entry.item.key))
    .map(entry => ({ item: entry.item.key, ...stands(entry), ...planned(entry) })),
  changes: read.map(({ onTip: _, files, ...one }) => ({
    ...one, collides_with: collides[one.item],
    // All of them for what can land now; the others are one `git diff` away.
    ...(one.ready ? { files } : {}),
  })).sort((a, b) => Number(b.cleared) - Number(a.cleared) || Number(b.ready) - Number(a.ready)),
});
