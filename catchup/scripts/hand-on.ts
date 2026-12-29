// How the catch-up run ends: `ready` when the change is the one approved and green, `waiting`
// with a wait on its checks when only they are still running, `changed` otherwise.
import { emit, input } from 'archon:script';
import { checksWait } from '../../.shared/checks-wait.ts';
const parse = (name: string) => { try { return JSON.parse(input(name) || 'null'); } catch { return null; } };
const same = parse('same') ?? {};
const checks = parse('checks');
const change = input('change').trim();
const ready = same.same === true && checks?.checks === 'green' && checks?.merges === true;
// Checks still running on an unchanged change: wait for them to settle on the pull
// request's head. With no head to wait on, it goes the long way through the host round, and
// says why in its summary.
const waited = same.same === true && checks?.checks === 'waiting' ? checksWait(change, 'head') : { waits: [], why: '' };
const { waits } = waited;
const why = same.unapproved ? same.unapproved
  : same.same !== true ? `The change itself differs from what was approved: ${same.why ?? 'not compared'}`
  : checks?.checks !== 'green' ? `The change is unchanged, but its checks are ${checks?.checks ?? 'unread'}. ${checks?.summary ?? ''} ${waited.why}`.trim()
  : checks?.merges !== true ? 'The change is unchanged and green, but the host says it still does not merge.'
  : same.dropped?.length
  ? `The lines the change adds and removes are the ones that were approved, but for ${same.dropped.join(', ')}: the change no longer touches ${same.dropped.length === 1 ? 'it' : 'them'}, and the landing branch's version is there now, so the change only shrank and the approval and any ruling to land it carry over. The checks are green at the new head.`
  : 'The change is the one that was approved, and the checks are green at the new head.';
emit({
  outcome: ready ? 'ready' : waits.length ? 'waiting' : 'changed',
  change,
  waits,
  summary: why,
  // For the host round, when it is not ready: what this stage was looking at.
  returned: same.unapproved || 'The land stage found the change behind its landing branch, and the builder brought it up to date.',
  reply: why,
  noticed: parse('landing')?.noticed ?? [],
  compared: same,
  metrics: [{ name: 'sf.catchup_ready', unit: 'changes', subject: input('change').trim() || null, kind: 'count', value: ready ? 1 : 0 }],
});
