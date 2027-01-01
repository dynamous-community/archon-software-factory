// Checks the agent's decision against the facts and stacks the changes it would land, in its order,
// on the landing branch. The stack is commits nobody is shown: nothing is pushed, tested or merged.
//
// A decision that leaves a cleared change out, names one twice, or lands one that is not cleared
// fails the stage.
//
// Inputs: `facts`, `decided`, `size`.
import { emit, input } from 'archon:script';
import { merged } from '../../.shared/test-branches.ts';

type Named = { change: string };
const facts: { tip: string; changes: { item: string; change: string; head: string; cleared: boolean }[] } = JSON.parse(input('facts'));
const decided: { land: Named[]; wait: Named[]; send_back: Named[]; why: string } = JSON.parse(input('decided'));
const limit = Number(input('size'));
const cleared = facts.changes.filter(one => one.cleared).map(one => one.change);
const named = [...decided.land, ...decided.wait, ...decided.send_back].map(one => one.change);
const wrong = [
  ...cleared.filter(change => named.filter(other => other === change).length !== 1).map(change => `${change} must be in exactly one list`),
  ...named.filter(change => !cleared.includes(change)).map(change => `${change} is not cleared to land`),
  ...(decided.land.length > limit ? [`${decided.land.length} changes land, and a round takes at most ${limit}`] : []),
];
if (wrong.length) throw new Error(`The decision cannot be used: ${wrong.join('; ')}.`);

let onTop = facts.tip;
const stacked: string[] = [];
const conflicts: { change: string; files: string[] }[] = [];
for (const { change } of decided.land) {
  const next = merged(onTop, facts.changes.find(one => one.change === change)!.head);
  if ('conflicts' in next) conflicts.push({ change, files: next.conflicts });
  else { onTop = next.commit; stacked.push(change); }
}
emit({ outcome: 'decided', ...decided, base: facts.tip, commit: stacked.length ? onTop : '', stacked, conflicts });
