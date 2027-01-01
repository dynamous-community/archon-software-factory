// Merge a change whose combined tree was checked, for the two stages that land one (land,
// land-outside). It merges the change at the checked head, and only onto the landing branch the
// combined tree was checked on: the branch can move between that check and this merge, so it is
// re-read right before the merge, and a branch that moved is checked again instead of merged onto
// unchecked.
//
// GitHub pins a merge to the change's head but cannot pin it to the base, so the seconds
// between this read and the merge call stay open. The landed commit's first parent says
// whether the merge went onto the checked base: `onto_checked` records it.
import { execFileSync } from 'node:child_process';
import { forge, ForgeError, HostCommandError } from 'archon:script';

type Ref = { repo: { host: string; path: string }; number: number };
/** The `combined` script's result, as far as the merge needs it. */
export type Checked = { result: string; onto: string; base: string; head: string };

export function mergeChecked(ref: Ref, { result, onto, base, head }: Checked, method: 'squash' | 'merge') {
  // Only a checked tree pins the base: with no combined-tree command there is nothing to pin.
  const checked = result === 'passed';
  if (checked) {
    const line = execFileSync('git', ['ls-remote', 'origin', `refs/heads/${onto}`], { encoding: 'utf8' }).trim();
    const now = line.split(/\s+/)[0] ?? '';
    if (now !== base) return { outcome: 'moved' as const, now };
  }
  let merged;
  try {
    merged = forge('pr.merge', { ref, method, conditions: { head } });
  } catch (error) {
    // Never retried: past an unknown outcome the change may be merged. The caller reads the
    // forge again before it does anything else with the change.
    // The refusal's typed kind (`rate_limited`, `conflict`, ...) and the write's outcome, as
    // fields, so whoever reads the stop sees why without reading the message.
    const refusal = error instanceof ForgeError ? { kind: error.kind, mutation: error.mutation?.outcome ?? null } : null;
    const what = refusal ? `${refusal.kind}${refusal.mutation ? `, ${refusal.mutation}` : ''}: ${(error as Error).message}`
      : error instanceof HostCommandError ? `no answer from the host, so it may be merged: ${error.message}` : null;
    if (what === null) throw error;
    return { outcome: 'stop' as const, refusal, said: `The forge did not confirm a merge (${what})` };
  }
  const landed = merged.landed?.commit ?? '';
  const parent = merged.landed?.parents?.[0] ?? null;
  return {
    outcome: 'landed' as const, landed, parent: parent ?? '', onto_checked: checked && parent === base, pr: merged.pr,
    said: checked && parent !== null && parent !== base
      ? `Merged as ${landed}, but onto ${parent}, not the checked base ${base}: the landing branch moved in the moment between the last read and the merge.`
      : `Merged as ${landed}${checked ? ` onto the checked base ${base}` : ''}.`,
  };
}
