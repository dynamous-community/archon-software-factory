// What the full-run stage finds, before anything is chosen or started. It changes nothing.
//
// `in_run`: a run with this change in it goes, or ended and was not read yet. `goes_without`: a run
// without it goes. `not_started` and `behind`: it cannot be tested, with the reason. `choose`: no
// run goes, and `waiting` holds the facts about every change that waits for one, this one too.
//
// Who waits is read from the engine, who is in a run from the test branch's parents. When this
// change's own last run was red and its host round named the cause, or said that no change caused
// it, the changes of that run whose host rounds still read it wait too, except the named ones, so
// that they go together.
//
// A run whose end started this stage has ended, also when its checks read as going again because
// someone ran a job again: another wait at that commit might never be met.
//
// Inputs: `woken`, the wait that was met, empty when none was; `command`, the `full_run_command` setting; `size`, the most changes one run may test;
// `change`; `onto`, the landing branch; `rounds`, every host round on the item, the last of which
// said that the change needs a run.
import { emit, input, item, runResult } from 'archon:script';
import { fetchedBranch } from '../../.shared/fetched.ts';
import { REDS_BEFORE_ALONE, type Found, type FullRun, type Member, type Waiting } from '../../.shared/full-run.ts';
import { contentOf } from '../../.shared/own-diff.ts';
import { type Listed, changesIn, git, itemsInFlight, merged, proposedAt, runOn, startWaits, stillReads, testBranches } from '../../.shared/test-branches.ts';

const change = input('change').trim();
const onto = input('onto').trim();
const limit = Number(input('size'));
if (!Number.isInteger(limit) || limit < 1) throw new Error(`The setting \`full_run_size\` must be a whole number of at least 1, not '${input('size')}'.`);
const own = item()?.item;
if (!own) throw new Error('This stage runs on an item: it reads who else waits from the project the item is in.');
const { key, projectKey } = own;

const woken: { about?: unknown } | null = JSON.parse(input('woken') || 'null');
const rounds: { result?: { full_run?: FullRun } | null }[] = JSON.parse(input('rounds') || '[]');
const asked = rounds.at(-1)?.result?.full_run;
const head = git('rev-parse', 'HEAD');
const tip = fetchedBranch(onto);

emit(look());

function look(): Found {
  if (!input('command').trim()) return { state: 'not_started', said: 'The project names no `full_run_command` any more.' };
  const mine = proposedAt(change, head);
  if ('not' in mine) return { state: 'not_started', said: mine.not };
  const clean = merged(tip, head);
  if ('conflicts' in clean) return { state: 'behind', files: clean.conflicts };

  const newest = testBranches()[0];
  const read = newest ? runOn(mine.ref, newest) : { state: 'none' as const };
  const last = read.state === 'going' && woken?.about === newest.commit ? { ...read, state: 'ended' as const } : read;
  if (newest && last.state !== 'none') {
    const content = contentOf(head, tip);
    const inside = changesIn(newest).some(commit => commit === head || contentOf(commit, tip) === content);
    // A second wait at a commit whose result the item was already woken for is never met.
    const seen = rounds.some(round => round.result?.full_run?.at === newest.commit);
    const run = { at: newest.commit, url: last.record.url, members: last.record.members ?? [] };
    if (inside && !seen) return { state: 'in_run', ...run };
    if (last.state === 'going') return { state: 'goes_without', ...run };
  }

  const before = newest && last.state === 'ended' ? { commit: newest.commit, members: last.record.members ?? [] } : null;
  const me: Member = { item: key, change, head, since: asked?.since ?? new Date().toISOString(), reds: asked?.reds ?? 0 };
  const others = itemsInFlight(projectKey).filter(entry => entry.item.key !== key).flatMap(entry => waits(entry, before));
  return { state: 'choose', newest: newest?.name ?? '', limit, waiting: facts([me, ...others]) };
}

/** The change an item in flight waits to have tested on this landing branch, or none. */
function waits(entry: Listed, before: { commit: string; members: Member[] } | null): Member[] {
  if (entry.waitsOn.some(on => on.on === 'hold')) return [];
  if (startWaits(entry, 'full-run') || entry.waitsOn.some(on => on.on === 'event' && on.event === 'turn')) {
    if (!entry.run) return [];
    const { result } = runResult(entry.run.id);
    const value = result.kind === 'result' ? result.value as { change?: string; full_run?: FullRun } | null : null;
    const run = value?.full_run;
    return value?.change && run?.since && run.onto === onto ? [{ item: entry.item.key, change: value.change, head: run.head, since: run.since, reds: run.reds ?? 0 }] : [];
  }
  const cause = asked?.caused_by ?? [];
  const cleared = asked?.at === before?.commit && (asked?.state === 'broken' || cause.length > 0);
  const member = cleared ? before?.members.find(other => other.item === entry.item.key) : undefined;
  if (!member || cause.includes(member.change) || !stillReads(entry, before!.commit)) return [];
  // One due to be tested alone waits until its own host round has cleared it.
  return member.reds + 1 < REDS_BEFORE_ALONE ? [{ ...member, reds: member.reds + 1 }] : [];
}

function facts(members: Member[]): Waiting[] {
  const read = members.map(member => {
    const at = proposedAt(member.change, member.head);
    if ('not' in at) return { ...member, files: [], not_now: at.not, onTip: '' };
    const files = git('diff', '--name-only', `${tip}...${member.head}`).split('\n').filter(Boolean);
    const onTip = merged(tip, member.head);
    return 'conflicts' in onTip ? { ...member, files, not_now: `It conflicts with ${onto} in ${onTip.conflicts.join(', ')}.`, onTip: '' }
      : { ...member, files, not_now: '', onTip: onTip.commit };
  });
  const clash = (a: typeof read[number], b: typeof read[number]) => a !== b && a.onTip !== '' && b.onTip !== '' && 'conflicts' in merged(a.onTip, b.head);
  return read.map(({ onTip: _, ...one }, i) => ({ ...one, conflicts_with: read.filter(other => clash(read[i], other)).map(other => other.item) }));
}
