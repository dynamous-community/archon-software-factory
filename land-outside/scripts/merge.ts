// The merge of a pull request from outside, after its combined tree was checked. The rule is
// `.shared/merge.ts`: at the reviewed commit only, and onto the checked base only. Unlike the
// land stage it leaves the pull request's branch alone: that is the contributor's, also when it
// is a branch of this repository.
import { emit, forge, input } from 'archon:script';
import { mergeChecked } from '../../.shared/merge.ts';

const change = input('change').trim();
const where = forge('resolve', { remote: change, web: true });
if (where.kind !== 'resolved' || where.subject?.kind !== 'pr') throw new Error(`land-outside: ${change} names no pull request on the forge`);
emit(mergeChecked({ repo: where.repo, number: where.subject.number }, JSON.parse(input('combined')), input('method') === 'merge' ? 'merge' : 'squash'));
