// A red landing branch belongs to one repair. The landed check opens it as an issue with
// the label below when the branch is red for a cause that is not its own change's; the
// issue is the repair's one record, so "is a repair open" and "is this item the repair" are
// both read from the forge, not from a copy kept here. A change that broke the branch
// itself is fixed as its own `<key>-fix-<n>` item instead (the landed check's `broken_here`),
// and that fix counts as a repair too: while the branch is red, the land stage lands
// nothing but these.
import { forge, type ItemRead } from 'archon:script';

export const REPAIR_LABEL = 'factory-repair';

type Repo = { host: string; path: string };

/** The numbers of the open issues that carry the repair label. */
export function openRepairs(repo: Repo): number[] {
  return forge('workitem.list', { repo, label: REPAIR_LABEL }).items
    .filter(item => item.kind === 'issue')
    .map(item => item.ref.number);
}

/**
 * Whether this item may land while its branch is red: it was ordered from an open repair
 * issue, or it is the fix the landed check ordered for a change that broke the branch, the
 * item `<key>-fix-<n>` that depends on `<key>`.
 */
export function isRepair(read: ItemRead | null, orderedIssue: number | null, open: number[]): boolean {
  if (orderedIssue !== null && open.includes(orderedIssue)) return true;
  const key = read?.item.key ?? '';
  return (read?.links ?? []).some(link =>
    link.kind === 'depends_on' && link.direction === 'outgoing' && link.ended === null
    && new RegExp(`^${escape(link.other.key)}-fix-\\d+$`).test(key));
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The repair issue: a work order that stands alone, as the landed check read the red. */
export function repairIssue(red: {
  branch: string;
  at: string;
  subject: string;
  failing: { check: string; what: string; evidence: string }[];
  covered: string[];
  found_by: string;
  why: string;
}) {
  const short = red.at.slice(0, 9);
  const checks = [...new Set(red.failing.map(f => f.check))];
  // One marker per failing commit: a second check that reads the same red gets this issue
  // back instead of a second one. The body's first line must be the marker.
  const marker = `<!-- software-factory:repair ${red.branch} ${red.at} -->`;
  return {
    marker,
    title: `Repair ${red.branch}: ${checks.join(', ') || 'checks'} red at ${short}`,
    body: [
      marker,
      `\`${red.branch}\` is red: the newest finished checks on it failed at ${red.at} (${red.subject}). Until this repair lands, the factory lands nothing else on \`${red.branch}\`.`,
      '## What failed',
      red.failing.length
        ? red.failing.map(f => `- **${f.check}**: ${f.what}${f.evidence ? `\n\n  \`\`\`\n  ${f.evidence.trim().split('\n').join('\n  ')}\n  \`\`\`` : ''}`).join('\n')
        : `- ${red.why}`,
      '## What the run covered',
      red.covered.length
        ? `The failing run covered every change merged since the branch's last finished run. These merges may have caused it, alone or together:\n\n${red.covered.map(c => `- ${c}`).join('\n')}`
        : 'Compare the failing run with the last run on the branch that passed: the merges between them are where the failure came from.',
      `Found by the check after ${red.found_by} landed: ${red.why}`,
      '## What must be true when this lands',
      [
        `- The checks named above pass on \`${red.branch}\` with this change in it.`,
        '- The change is the smallest that makes them pass. When two merges are each sound and break the branch together, it names both and changes what makes them agree, not either one\'s purpose.',
        '- A failing test that flakes is made reliable, not skipped and not retried.',
        `- When \`${red.branch}\` is already green again by the time this is built, nothing is changed: say so and close it.`,
      ].join('\n'),
    ].join('\n\n'),
  };
}

/**
 * Give the repair's item, `key` in the project `projectKey` names, priority, so every stage it
 * queues at starts it ahead of ordinary work. The script API has no call for it; this is the
 * host CLI the API itself runs, named by `ARCHON_CLI_COMMAND`. A refusal exits 2.
 */
export function prioritize(projectKey: string, key: string): void {
  const argv = JSON.parse(process.env.ARCHON_CLI_COMMAND ?? '[]') as string[];
  const run = Bun.spawnSync([...argv, 'item', 'priority-set', '--project', projectKey, '--item', key, '--json'], { env: process.env, stdout: 'pipe', stderr: 'pipe' });
  if (run.exitCode !== 0) throw new Error(`archon item priority-set --project ${projectKey} --item ${key} failed (exit ${run.exitCode}): ${run.stdout.toString().trim() || run.stderr.toString().trim()}`);
}
