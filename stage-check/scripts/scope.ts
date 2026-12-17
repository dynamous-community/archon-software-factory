// What this check round reads. The first round since the item was last planned reads the
// whole change. A later round reads what changed since the commit the previous round
// reviewed: only the files whose own lines changed (own-diff.ts), so a merge of the landing
// branch into the change counts as no change. When every such file is a test, only the test
// check runs; when every such file is documentation, only the product check runs; when each
// is one or the other, both of those run and the review does not.
//
// A later round falls back to a full round, with the reason in `why`, when it cannot say
// what changed: the previous round recorded no commit, or the comparison failed.
//
// Inputs: `onto`, the landing branch; `earlier_rounds`, the stage's earlier runs on the item
// since it was last planned (`history_of`). Reads the item and git; writes nothing. It
// judges nothing: what the reviewers make of the range is theirs.
import { execFileSync } from 'node:child_process';
import { emit, input, item } from 'archon:script';
import { fetchedBranch } from '../../.shared/fetched.ts';
import { ownDiffers } from '../../.shared/own-diff.ts';

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

type Run = { run_id: string };
const earlier: Run[] = (() => { try { return JSON.parse(input('earlier_rounds') || '[]'); } catch { return []; } })();
const round = earlier.length + 1;
const head = git('rev-parse', 'HEAD');

// A test file: under a test directory, or named as a test. Documentation: a prose file
// outside a dot-directory, where `.md` files are agent prompts and project guidance, which
// the review reads as code.
const isTest = (path: string) =>
  /(^|\/)(__tests__|tests?|spec|e2e|__fixtures__|fixtures)\//.test(path)
  || /\.(test|spec)\.[^/]+$|_test\.[^/]+$|(^|\/)test_[^/]+\.py$/.test(path);
const isDoc = (path: string) =>
  !/(^|\/)\./.test(path) && /\.(md|mdx|rst|adoc|txt)$/i.test(path);

const full = (why: string) => emit({
  round, mode: 'full', review: 'run', tests: 'run', product: 'run', reviewed: '', files: [], why,
  text: round === 1
    ? 'This is the first check round since the item was last planned: read the whole change.'
    : `This is round ${round}, read as a full round: ${why} Read the whole change.`,
});

const last = earlier.at(-1);
if (!last) {
  full('');
} else {
  const run = (item()?.runs ?? []).find(r => r.id === last.run_id);
  // The commit the previous round's result holds at, else the one its size was measured at.
  const reviewed = run?.resultCommit ?? run?.changeSize?.commit ?? null;
  let onto: string;
  try { onto = fetchedBranch(input('onto').trim()); }
  catch { onto = git('rev-parse', `refs/heads/${input('onto').trim()}`); }
  const differs = reviewed ? ownDiffers(reviewed, head, onto) : { error: 'the previous round recorded no commit it reviewed' };
  if ('error' in differs) {
    full(`what changed since the previous round cannot be read (${differs.error.split('\n')[0]}).`);
  } else {
    const files = [...differs.files, ...differs.dropped];
    const code = files.filter(f => !isTest(f) && !isDoc(f));
    const tests = files.some(isTest);
    const docs = files.some(f => isDoc(f) && !isTest(f));
    // Only tests and documentation changed: each runs the check that matches it. Anything
    // else, and a round where the change's own lines did not change at all, runs all three.
    const narrow = files.length > 0 && code.length === 0;
    const short = reviewed!.slice(0, 10);
    emit({
      round,
      mode: narrow ? (tests && docs ? 'tests-and-docs' : tests ? 'tests' : 'docs') : 'changed',
      review: narrow ? 'skip' : 'run',
      tests: !narrow || tests ? 'run' : 'skip',
      product: !narrow || docs ? 'run' : 'skip',
      reviewed: reviewed!,
      files,
      why: '',
      text: [
        files.length
          ? `This is round ${round}. The previous round reviewed ${short}. Since then the change's own lines changed in ${files.length} file(s):`
          : `This is round ${round}. The previous round reviewed ${short}. Since then the change's own lines did not change.`,
        ...files.map(f => `- ${f}`),
        `Read that diff (\`git diff ${short} HEAD -- <file>\`), the code it calls and the code that calls it, and confirm that each finding returned before is closed. Lines a merge of the landing branch brought in are not this change. The rest of the change was read and passed in an earlier round: go back to it only where this diff changes what it means.`,
      ].join('\n'),
    });
  }
}
