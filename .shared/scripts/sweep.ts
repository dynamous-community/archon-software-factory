// After a landing: delete the test branches nothing needs any more. The full-run stage does the same
// before it makes a new one; this one clears the last branch when no further run comes. Left undone it
// harms nothing, so a failure is said here and does not fail the stage.
//
// Input: `change`, where the landed change was proposed; the checks are read through it.
import { emit, forge, input, item } from 'archon:script';
import { sweep } from '../test-branches.ts';

try {
  const where = forge('resolve', { remote: input('change').trim(), web: true });
  const project = item()?.item.projectKey;
  emit(where.kind === 'resolved' && where.subject?.kind === 'pr' && project
    ? { deleted: sweep({ repo: where.repo, number: where.subject.number }, project), said: '' }
    : { deleted: [], said: 'The change names no pull request on the forge, so no checks could be read.' });
} catch (error) {
  emit({ deleted: [], said: `Test branches could not be cleaned up: ${error instanceof Error ? error.message : String(error)}` });
}
