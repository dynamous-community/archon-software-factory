// Turns the read and the judgment into what the bindings route on. `next` starts planning
// again on the item (`plan-after-remaining`). `ask` leaves one ask naming the open issue and
// what remains; `continue` on it starts planning with the answer. Every other outcome is
// only recorded.
import { emit, input } from 'archon:script';
import { complexityLine } from '../../.shared/complexity-line.ts';

const parse = (name: string) => { try { return JSON.parse(input(name) || 'null'); } catch { return null; } };
const read = parse('read');
const judged = parse('judged');
const change = input('change').trim();
const issue = String(read?.issue?.url ?? '');

if (read?.state !== 'open') {
  emit({ outcome: read?.state, why: read?.why ?? '', issue, change, next: '', remains: '', asks: [] });
} else {
  const outcome = judged.outcome as 'done' | 'next' | 'ask';
  const remains = outcome === 'done' ? '' : String(judged.remains ?? '');
  const complexity = outcome === 'ask' ? complexityLine() : '';
  emit({
    outcome,
    why: [complexity, judged.why].filter(Boolean).join(' '),
    issue,
    change,
    next: outcome === 'next' ? String(judged.next ?? '') : '',
    remains,
    asks: outcome === 'ask' ? [{
      question: `${change} landed and ${issue} is still open, and no next change is planned for this item. Plan the next change on this item, or leave what remains?`,
      context: [complexity, `What remains: ${remains}`, judged.why].filter(Boolean).join('\n\n'),
      recommendation: judged.recommend === 'none'
        ? { option: null, why: judged.why }
        : { option: judged.recommend, why: judged.why },
      artifacts: [],
    }] : [],
  });
}
