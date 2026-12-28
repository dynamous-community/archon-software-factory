// Turns the check's finding into what the engine and the bindings act on. A fix is its own
// item, `<key>-fix-<n>`, recorded as depending on this one: recording the link writes the
// item, and `order-after-landed` orders each item `fix` lists. Checks still running at the
// commit `runs` chose on the landing branch leave a wait on them, which `landed-after-checks`
// wakes when they settle. A branch red for a cause that is not this change's (`broken_before`,
// `unclear`) gets a repair: an issue labelled for it, unless one is open already, ordered with
// priority as its own item by `order-repair-after-landed`. An outcome that needs an operator
// becomes an ask, so it shows in attention.
import { emit, forge, input, item, linkItem } from 'archon:script';
import { complexityLine } from '../../.shared/complexity-line.ts';
import { checksWait } from '../../.shared/checks-wait.ts';
import { openRepairs, prioritize, repairIssue, REPAIR_LABEL } from '../../.shared/repair.ts';
const f = JSON.parse(input('found'));
const parse = (name: string) => { try { return JSON.parse(input(name) || 'null'); } catch { return null; } };
// Where to wait: the commit `runs` chose on the landing branch, never one the agent named.
// The bound on waiting: a check that already waited at that same commit and still reads its
// checks unfinished asks instead of waiting again. Settled checks have no run left, so this
// is a check that could not read them, not CI that is slow. A wait at a later commit is
// progress: the run it waited on was replaced by a newer push, which a new run proves.
const runs = parse('runs');
const waitAt = String(runs?.wait_at ?? '');
// Checks that never start on this branch have nothing to wait for, whatever the policy names.
if (f.outcome === 'waiting' && runs?.never_checked) {
  f.outcome = 'none';
  f.would = 'nothing';
  f.why = `Nothing checks ${runs.branch} after a landing: no check ran at the merge or at the commits before it, as on a project whose CI runs only on pull requests. The land policy names checks that never start there. ${f.why}`;
}
const earlier = parse('earlier');
const waitedBefore = earlier?.outcome === 'waiting' && (earlier?.waits ?? []).some((wait: { about?: string }) => wait.about === waitAt);
const waited = f.outcome === 'waiting' && !waitedBefore ? checksWait(input('change').trim(), { revision: waitAt }) : { waits: [], why: '' };
const { waits } = waited;
const change = input('change').trim();
// The repair. The red the check read is at `runs.proof`, the newest finished commit of the
// branch; the issue says what failed there and which merges the run covered. One open repair
// is enough for a branch: a second check that reads the red finds it and orders nothing.
const repair: { key: string; title: string; source: string }[] = [];
let repairSaid = '';
let repairOpen = false;
if (['broken_before', 'unclear'].includes(f.outcome) && runs?.merged && runs?.proof) {
  try {
    const where = forge('resolve', { remote: change, web: true });
    if (where.kind !== 'resolved') throw new Error(`the forge did not resolve ${change}`);
    const repo = where.repo;
    const open = openRepairs(repo);
    if (open.length) {
      repairOpen = true;
      repairSaid = `A repair is already open for the branch: issue ${open.join(', ')}.`;
    } else {
      forge('repo.label.ensure', { repo, name: REPAIR_LABEL, color: 'b60205', description: 'The software factory repairs its red landing branch' });
      const proof = (runs.commits ?? []).find((c: { revision: string }) => c.revision === runs.proof);
      const issue = repairIssue({
        branch: runs.branch,
        at: runs.proof,
        subject: String(proof?.subject ?? ''),
        failing: (f.failures ?? []).map((x: any) => ({ check: String(x.check), what: String(x.what), evidence: String(x.evidence ?? '') })),
        covered: f.candidates ?? [],
        found_by: change,
        why: f.why,
      });
      const made = forge('workitem.create', { repo, title: issue.title, body: issue.body, marker: issue.marker, labels: [REPAIR_LABEL] });
      repairOpen = true;
      // A create that found its marker returns the issue an earlier check opened and ordered.
      if (made.changed) {
        const key = `issue-${made.workitem.ref.number}`;
        // The engine starts the order only on items linked to this one (`items: /repair`).
        linkItem({ kind: 'depends_on', from: key });
        // The repair's issue is an item of this item's project.
        const projectKey = item()?.item.projectKey;
        if (projectKey === undefined) throw new Error('This run is on no item, so the repair has no project to be given priority in.');
        prioritize(projectKey, key);
        repair.push({ key, title: issue.title, source: made.workitem.url });
      }
      repairSaid = `Repair ${made.changed ? 'opened' : 'already open'}: ${made.workitem.url}.`;
    }
  } catch (error) {
    repairSaid = `Opening a repair for the branch failed: ${error instanceof Error ? error.message : String(error)}`;
  }
}
// A red branch with a repair open needs no operator: the repair is the factory's.
const needs = (['unclear', 'broken_before'].includes(f.outcome) && !repairOpen) || f.outcome === 'not_landed' || (f.outcome === 'waiting' && waits.length === 0);
const order = f.work_order || [f.why, ...(f.failures ?? []).map((x: any) => `${x.check}: ${x.what}`)].filter(Boolean).join('\n');
const fix: { key: string }[] = [];
// The fix lands where this change landed: the branch the engine records on this item.
const land_on = item()?.landing?.branch ?? '';
if ((f.outcome === 'broken_here' || f.outcome === 'fix') && order) {
  const read = item();
  const key = read?.item.key;
  if (!key) throw new Error('landed: the run is on no item, so its fix cannot be linked to one');
  const before = (read?.links ?? []).filter(link => link.kind === 'depends_on' && link.direction === 'incoming' && link.other.key.startsWith(`${key}-fix-`));
  const fixKey = `${key}-fix-${before.length + 1}`;
  linkItem({ kind: 'depends_on', from: fixKey });
  fix.push({ key: fixKey });
}
// The item's complexity, beside the ask and in the summary attention shows (`why`).
const complexity = needs ? complexityLine() : '';
const failures = (f.failures ?? []).map((x: any) => `- ${x.check}: ${x.what} (${x.whose})`).join('\n');
emit({
  ...f,
  why: [complexity, f.why].filter(Boolean).join(' '),
  work_order: order,
  fix,
  repair,
  repair_said: repairSaid,
  land_on,
  waits,
  asks: needs ? [{
    question: f.outcome === 'waiting'
      ? `After this change merged, its checks are still not finished: ${f.why} ${waitedBefore ? `The check already waited for them once at ${waitAt}.` : 'There was nothing to wait on.'} Order a fix, or leave it?`
      : `After this change merged, the check reads "${f.outcome}": ${f.why} Order a fix, or leave it?`,
    context: [
      complexity,
      `Branch ${f.facts?.branch || '(unknown)'} at ${f.facts?.landed_at || '(not merged)'}. Checks: ${f.facts?.checks || '(not read)'}.`,
      failures ? `What failed:\n${failures}` : '',
      (f.candidates ?? []).length ? `Changes it may belong to: ${f.candidates.join(', ')}` : '',
      waited.why,
      repairSaid,
      f.for_next,
    ].filter(Boolean).join('\n\n'),
    recommendation: f.would === 'fix_forward'
      ? { option: 'fix', why: f.why }
      : { option: null, why: `The check would ${f.would}; it has no basis to choose between fixing and leaving it.` },
    artifacts: [],
  }] : [],
});
