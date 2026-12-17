// Backtest of the backlog drain: of the issues open on a date, which would a drain have picked,
// and which did the maintainers order in the three days after? See README.md beside this file.
//
//   bun evals/drain/backtest.ts <YYYY-MM-DD> --repo github.com/<owner>/<name> --checkout <dir> \
//     --pack <pack dir> --out <dir> [--run] [--size 3] [--judge 0] [--config <run config>]
//
// Without --run it writes the candidates and the orders and scores a result already in --out.
// The install's records are read from ARCHON_HOME (default ~/.archon); the drain itself runs in
// a scratch home under --out, so it writes nothing to the install.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const flag = (name: string, fallback = '') => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : fallback; };
const date = argv[0] ?? '';
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Give the date as YYYY-MM-DD, first.');
const [host, ...rest] = flag('repo').split('/');
const repo = { host, path: rest.join('/') };
const checkout = resolve(flag('checkout', '.'));
const pack = resolve(flag('pack', '.'));
const out = resolve(flag('out', `drain-backtest-${date}`));
const size = flag('size', '3');
const judge = flag('judge', '0');
const config = flag('config');
if (!repo.host || !repo.path) throw new Error('Give --repo <host>/<owner>/<name>.');
mkdirSync(out, { recursive: true });
const until = new Date(Date.parse(`${date}T00:00:00Z`) + 3 * 86400_000).toISOString();

const archon = (args: string[], env: Record<string, string> = {}) => {
  const run = spawnSync('archon', args, { cwd: checkout, encoding: 'utf8', maxBuffer: 1 << 30, env: { ...process.env, ...env } });
  if (run.status !== 0) throw new Error(`archon ${args.slice(0, 2).join(' ')} failed: ${(run.stderr || run.stdout).slice(0, 2000)}`);
  return run.stdout;
};
const json = (text: string) => JSON.parse(text.slice(text.indexOf('{')));
const valueOf = (runId: string) => {
  try { return json(archon(['workflow', 'get', runId, '--json'])).terminal_record?.returns?.value ?? null; } catch { return null; }
};

// The issues open on the date: created before it, and open now or closed on or after it.
const search = (query: string, state: 'open' | 'closed') => {
  const found: any[] = [];
  let text = query;
  for (let page = 0; page < 10; page++) {
    const v = json(archon(['forge', 'workitem.search', '--data', JSON.stringify({ repo, text, kind: 'issue', state, limit: 100 }), '--json'])).result.value;
    found.push(...v.items);
    const last = v.items.at(-1);
    if (!v.truncated || !last) break;
    text = `${query} updated:<${last.updatedAt}`;
  }
  return found;
};
const open = new Map<number, any>();
for (const i of [...search(`created:<${date}`, 'open'), ...search(`created:<${date} closed:>=${date}`, 'closed')]) open.set(i.ref.number, i);

// The install's items up to three days after the date: what was ordered before it, what was
// ordered in the three days after, and the judgments made before it.
const items: any[] = [];
let page = json(archon(['workflow', 'items', '--since', '180d', '--until', until, '--limit', '100', '--json']));
items.push(...page.items);
while (page.next) { page = json(archon(['workflow', 'items', '--after', page.next, '--json'])); items.push(...page.items); }
const name = (w: string) => w.slice(w.lastIndexOf(':') + 1);
const orderedBefore = new Set<number>();
const orderedAfter = new Map<number, string>();
const surveys = new Map<number, any>();
const judgments = new Map<number, any>();
for (const it of items) {
  const key = String(it.item.key);
  const done = it.runs.filter((r: any) => r.status === 'completed' && r.hasResult && (r.completedAt ?? '') < date);
  const surveyed = /^survey-(\d+)$/.exec(key);
  if (surveyed) { const run = done.filter((r: any) => name(r.workflow) === 'survey').at(-1); if (run) surveys.set(Number(surveyed[1]), run); continue; }
  for (const run of done.filter((r: any) => name(r.workflow) === 'drain')) {
    for (const j of valueOf(run.id)?.judged ?? []) judgments.set(Number(j.issue), j);
  }
  const issue = /^issue-(\d+)$/.exec(key);
  const orders = it.runs.filter((r: any) => name(r.workflow) === 'order').map((r: any) => String(r.startedAt)).sort();
  if (!issue || !orders.length) continue;
  if (orders[0] < date) orderedBefore.add(Number(issue[1]));
  else if (orders[0] < until) orderedAfter.set(Number(issue[1]), orders[0]);
}
const candidates = [...open.values()].filter(i => !orderedBefore.has(i.ref.number)).map(i => {
  const n = i.ref.number;
  let judgment = judgments.get(n) ?? null;
  const run = surveys.get(n);
  if (!judgment && run) {
    const v = valueOf(run.id);
    if (v?.recommend) judgment = { recommend: v.recommend, size: v.size, why: v.why, summary: v.summary, at: run.completedAt };
  }
  return { number: n, title: i.title, url: i.url, judgment };
});
writeFileSync(join(out, 'candidates.json'), JSON.stringify(candidates, null, 1));
writeFileSync(join(out, 'ordered.json'), JSON.stringify(Object.fromEntries(orderedAfter), null, 1));
console.log(`${date}: ${open.size} issues open, ${open.size - candidates.length} of them ordered before it, ${candidates.length} candidates, ${candidates.filter(c => c.judgment).length} of them judged before it.`);
console.log(`Ordered from them in the three days after: ${[...orderedAfter.keys()].filter(n => open.has(n)).map(n => `#${n}`).join(', ') || 'none'}.`);

// The drain, in shadow, in a scratch home: a judgment the install made is passed in with each
// candidate, and up to --judge issues with none are judged by the drain itself.
const resultFile = join(out, 'result.json');
if (argv.includes('--run')) {
  const home = join(out, 'home');
  mkdirSync(home, { recursive: true });
  const installed = process.env.ARCHON_HOME || join(homedir(), '.archon');
  if (!existsSync(join(home, 'plugins'))) symlinkSync(join(installed, 'plugins'), join(home, 'plugins'));
  copyFileSync(join(installed, 'config.yaml'), join(home, 'config.yaml'));
  const key = `backtest-${date}-${Date.now()}`;
  // The scratch home knows only the checkout, registered here as the run's project. `--json`
  // returns once the start is admitted; `workflow wait` blocks until the run ends.
  const project = json(archon(['project', 'add', '--path', checkout, '--json'], { ARCHON_HOME: home })).project.id;
  const started = json(archon(['workflow', 'try', '--workflow', 'drain', '--source', pack, '--project', project, '--no-worktree', '--item', key,
    '--input', 'drain=shadow', '--input', `as_of=${date}`, '--input', `drain_size=${size}`, '--input', `judge_limit=${judge}`,
    '--input-file', `candidates=${join(out, 'candidates.json')}`,
    ...(config ? ['--config', resolve(config)] : []), '--json'], { ARCHON_HOME: home }));
  const id = String(started.runId ?? '');
  if (!id) throw new Error(`The drain was not started: ${JSON.stringify(started).slice(0, 2000)}`);
  archon(['workflow', 'wait', id, '--json'], { ARCHON_HOME: home });
  const got = json(archon(['workflow', 'get', id, '--json'], { ARCHON_HOME: home }));
  if (got.status !== 'completed') throw new Error(`The drain run ${id} ended ${got.status}; its log is under ${join(home, 'logs')}.`);
  writeFileSync(resultFile, JSON.stringify({ run: id, usd: got.usage?.totals?.usd ?? null, value: got.terminal_record?.returns?.value ?? null }, null, 1));
}
if (!existsSync(resultFile)) process.exit(0);

const { value, usd } = JSON.parse(readFileSync(resultFile, 'utf8'));
const picks: any[] = value?.picks ?? [];
const where = (n: number) =>
  picks.some(p => p.issue === n) ? 'picked'
  : (value?.held ?? []).some((x: any) => x.issue === n) ? 'held'
  : (value?.needs_shaping ?? []).some((x: any) => x.issue === n) ? 'needs shaping'
  : (value?.duplicates ?? []).some((x: any) => x.issue === n) ? 'duplicate'
  : (value?.not_judged ?? []).includes(n) ? 'not judged'
  : 'not named';
const ordered = [...orderedAfter.keys()].filter(n => open.has(n));
console.log(`\nThe drain picked (${usd == null ? 'cost unknown' : `$${usd.toFixed(2)}`}):`);
for (const p of picks) console.log(`- #${p.issue} ${p.title}: ${orderedAfter.has(p.issue) ? 'ORDERED' : 'not ordered'} in the three days after`);
console.log('\nWhat the maintainers ordered, and where the drain had it:');
for (const n of ordered) console.log(`- #${n}: ${where(n)}`);
console.log(`\n${picks.filter(p => orderedAfter.has(p.issue)).length} of ${picks.length} picks were ordered; ${ordered.filter(n => where(n) === 'picked').length} of ${ordered.length} orders were picked.`);
