# Land one change

Land this change on its landing branch, and only when it is sound to land.

The item:

$INPUTS.item

Where the change is proposed (empty when the project has no host):

$INPUTS.change

The landing branch: `$INPUTS.land_on`. When that is empty, it is `$BASE_BRANCH`. (A start by hand may give it under its older name: `$INPUTS.landing_branch`.)

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

The land policy says how this project lands a change. Read the pack's default at `$PACK_DIR/policy/land.md`. The project's own, as the landing branch has it now, is below (empty when the project names none). Where they differ, the project's wins. Read it here, not from your checkout: your checkout is the change's branch, which can predate a change to the policy.

$policy.output

## The combined tree

Before you started, a script built the tree the landing branch would have after this change: the landing branch as it is now (`base`), with the change at `head` merged in and the merge committed as `commit`, in a throwaway worktree it has since removed. It ran the command the land policy names for that tree. What it found:

$combined.output

- **passed**: the combined tree is sound. Land exactly what was checked: `head` onto `base`.
- **failed**: nothing lands. On a host, the change's own checks can be green while this fails, because the landing branch moved under it: end `behind`, with the command and its failing lines in `returned`, so the builder brings the change up to date and fixes what they show. With no host, see below.
- **conflict**: nothing lands. End `behind`, with the conflicting files in `returned`.
- **skipped**: on a host, no command was named for the combined tree, and the host reports checks at the change's head. Land as below on the host's checks alone.
- **unchecked**: nothing would have checked this change: no command for the combined tree, none declared, and on a host no checks at its head. Nothing lands. Stop, and say the project needs a CI on its host, a `validate_command`, or a combined-tree command in its land policy.

Do not run the check yourself, and do not build the tree again.

## When the change is proposed on a host

Landing is merging the proposed change into the branch it targets. You decide whether it merges; you do not merge it yourself. Use `archon forge` to read the host; run `archon forge --help` once. Read the facts yourself, now: they may have changed since the change was called ready.

What must hold:

- The branch the change targets is the landing branch. When it is proposed against another branch, stop and name both. Do not retarget it and do not merge it.
- It still merges with that branch, and the host's checks at its head commit are green. When the only thing wrong is that it no longer merges with the landing branch, or the host wants it up to date with that branch, it is behind. When a check is red, return it and say what a builder needs to fix. When checks at the head have not finished, or one has not started, end `waiting` and say which: the stage then waits for them and starts again when they settle, as it would for any check that is still running. Stop only for a check that is missing for good.
- The head you read the checks at is the combined tree's `head`. When the change moved since, it is behind.
- A change still in draft is not a reason to stop: its checks may not have run, because drafts often skip them. When the only thing missing is checks a draft never ran, end `merge`. The merge step takes it out of draft, which starts them, and the stage waits for them before anything merges. When the host starts none, the combined tree that passed is what checked the change, and it merges.
- A pull request that was already merged when this stage began never reaches you: a step before you records it as landed.
- Change nothing on the host, and nothing in the checkout.

When all of that holds, end `merge`, with `method` as the land policy says (`squash` unless it says otherwise). A script then re-reads the landing branch and merges the change pinned to `head`, only onto the base the combined tree was checked on; when the branch moved, nothing is merged and the change comes back here through catch-up.

## When the project has no host

You are in the change's checkout, on its branch; leave that branch as it is. The change, as build reported it, when this was started by hand:

$INPUTS.build

The combined tree above was built from the local landing branch and this checkout's head, and checked with the project's check. When it failed, end `returned` with its failing lines: with no host, it is the only check the change gets here.

What must hold:

- The landing branch moves only to the checked `commit`, and only when the combined tree passed.
- It moves only from `base`: `git update-ref refs/heads/<landing branch> <commit> <base>` refuses when it moved since. When it moved, end `behind`.
- Never move a branch that is checked out in another working tree. If the landing branch is, stop and say so.
- Push nothing.

## How it ends

Read `$PACK_DIR/.shared/ask.md` before you end: it says when a decision is yours to make and when it is an ask, and what we expect in one.

End in one of six outcomes:

- **merge**: on a host, everything above holds and the change should merge now.
- **landed**: with no host, the landing branch now points at the checked tree.
- **behind**: nothing is wrong with the change except that the landing branch moved: it no longer merges, the host wants it up to date, or on a host the combined tree failed. Say in `returned` which files conflict, when you can see them. Its builder brings it up to date and it comes straight back here when nothing but that changed.
- **returned**: the change does not land as it is, because a check fails, or something besides the landing branch moving is wrong. Say what a builder needs to know to fix it. It goes back to its builder and comes here again.
- **stop**: something outside the change prevents landing. Say what, and what you recommend. An operator is told.
- **ask**: finishing needs a decision that is not yours. Leave it as an ask and end here.
