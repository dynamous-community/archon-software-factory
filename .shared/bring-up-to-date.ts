// What a builder is told about generated files when it merges the landing branch into a change
// (the land stage's `behind`, the host round's `behind`). Inside the merge commit they are part of
// the merge, so an operator's earlier `land` can still cover the change (landgate/scripts/ruling.ts).
// A commit after the merge is new code nobody approved, and the operator is asked again.
export const REGENERATE_IN_MERGE =
  'When the merge makes generated files stale, run their generators before you commit the merge (`git merge --no-commit`), so that what they write is in the merge commit and not in a commit after it.';
