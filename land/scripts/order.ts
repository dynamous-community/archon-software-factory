// Land, after the operator's yes and before anything is read or merged: does this change land after
// others? The land gate proposed the order in `lands_after`, its ask showed it, and an answer
// `land` accepted it. This holds the item until each of those pull requests has merged. The stage
// then ends `later`, which starts catch-up; the hold keeps that start back, and when the
// last of them is in, catch-up and this stage read the change against the branch as it is then.
// The hold is set here and not by the gate because it covers every start on the item, a
// `send-back` too.
//
// An order is carried out once: a land run after that gate that already dealt with it (`ordered`)
// leaves it alone, so an operator who withdraws the hold gets the change landed.
//
// Outcomes: `go`, nothing to wait for; `later`, the item is held; `ask`, a hold was refused.
// Two changes whose orders name each other cannot both wait: the engine refuses the second hold
// (`waits_on_itself`), and this change goes first, because the other one waits for it.
// `ordered`: this run dealt with an order. `why` says what was done.
import { emit, item, runId, runResult } from 'archon:script';

const read = item();
const own = read?.runs.find(run => run.id === runId())?.pack?.key;
const valueOf = (id: string) => {
  const { result } = runResult(id);
  return result.kind === 'result' ? result.value as { lands_after?: string[]; ordered?: boolean } | null : null;
};
const ended = (stage: string) => (read?.runs ?? [])
  .filter(run => run.pack?.key === own && run.pack?.workflow === stage && run.status === 'completed')
  .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
const gate = ended('landgate').at(-1);
const after = gate ? valueOf(gate.id)?.lands_after ?? [] : [];
const done = gate && after.length > 0 && ended('land').some(run => run.startedAt > gate.startedAt && valueOf(run.id)?.ordered === true);

if (!read || !after.length || done) emit({ outcome: 'go', ordered: false, why: '' });
else {
  const holds = after.map(url => ({ url, ...hold(read.item.projectKey, read.item.key, url) }));
  const waits = holds.filter(held => held.state === 'held');
  const refused = holds.filter(held => held.state === 'refused');
  emit({
    outcome: refused.length ? 'ask' : waits.length ? 'later' : 'go',
    ordered: true,
    why: [
      waits.length ? `It lands after ${waits.map(held => held.url).join(', ')}, as the accepted order says. The item is held until then.` : '',
      ...holds.filter(held => held.state === 'first').map(held => `It does not wait for ${held.url}, which already waits for this change.`),
      ...refused.map(held => `The accepted order could not be kept: waiting for ${held.url} was refused (${held.said}). An answer \`land\` now lands the change without it.`),
    ].filter(Boolean).join(' '),
  });
}

/** The script API has no call for a hold; this is the host CLI it runs itself, as in `prioritize`. */
function hold(project: string, key: string, url: string): { state: 'held' | 'met' | 'first' | 'refused'; said: string } {
  const argv = JSON.parse(process.env.ARCHON_CLI_COMMAND ?? '[]') as string[];
  const run = Bun.spawnSync([...argv, 'hold', 'set', '--project', project, '--item', key, '--until-pull-request', url,
    '--reason', 'The accepted landing order', '--json'], { env: process.env, stdout: 'pipe', stderr: 'pipe' });
  let answer: { ok?: boolean; hold?: { until?: { read?: { answer?: string } } }; refusal?: { code: string; message: string } } = {};
  try { answer = JSON.parse(run.stdout.toString()); } catch { /* said below */ }
  if (answer.ok) return { state: answer.hold?.until?.read?.answer === 'met' ? 'met' : 'held', said: '' };
  if (!answer.refusal) throw new Error(`order: archon hold set gave no answer (exit ${run.exitCode}): ${run.stderr.toString().trim()}`);
  return { state: answer.refusal.code === 'waits_on_itself' ? 'first' : 'refused', said: answer.refusal.message };
}
