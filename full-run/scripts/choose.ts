// Which waiting changes the next full run tests, from the facts the step before gathered, and
// nothing else: the longest waiting first, up to the limit, without one that conflicts with a
// change already chosen. One that was in enough red runs it did not cause is tested alone, when it
// is the longest waiting. The step after this checks the choice, so whatever makes it can change.
//
// Input: `found`. Output: a `Choice` (.shared/full-run.ts).
import { emit, input } from 'archon:script';
import { REDS_BEFORE_ALONE, type Choice, type Found } from '../../.shared/full-run.ts';

const found: Extract<Found, { state: 'choose' }> = JSON.parse(input('found'));
const members: string[] = [];
const left_out: Choice['left_out'] = [];
let full = '';
for (const next of found.waiting.toSorted((a, b) => a.since.localeCompare(b.since))) {
  const alone = next.reds >= REDS_BEFORE_ALONE;
  const clash = next.conflicts_with.find(item => members.includes(item));
  const why = next.not_now || full || (alone && members.length ? `It was in ${next.reds} red runs it did not cause, so it is tested alone, and others have waited longer.` : '')
    || (clash ? `It conflicts with ${clash}, which has waited longer.` : '');
  if (why) { left_out.push({ item: next.item, why }); continue; }
  members.push(next.item);
  if (alone) full = `${next.item} is tested alone, because it was in ${next.reds} red runs it did not cause.`;
  else if (members.length === found.limit) full = `The run is full: it tests at most ${found.limit}, and those have waited longer.`;
}
emit({ members, left_out } satisfies Choice);
