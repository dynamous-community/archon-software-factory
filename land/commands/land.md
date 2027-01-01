# Land one change

Land this change on its landing branch, and only when it is sound to land.

The item:

$INPUTS.item

Where the change is proposed (empty when the project has no host):

$INPUTS.change

The landing branch: `$onto.output`.

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

What the land gate last ended with, with the project's full test run of this change in `full_run` when there was one:

$INPUTS.gated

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
  One red is not a reason to return it: the project's full test run, when the gate below showed the operator that this same run failed or proved nothing and they chose `land` with no condition about it.
- The head you read the checks at is the combined tree's `head`. When the change moved since, end `moved`: what was pushed since is not what was approved, and catch-up reads it.
- Every condition the operator set when they chose `land` is met. Read the words of the latest answer that chose it, such as "once the full Windows run on that branch is green" or "after the docs change is in". A condition about a run is judged from that run, read now on the host:
  - Find the commit it runs at: the change's head, or the newest commit of the branch the answer names. A run at another commit counts only when that commit contains the change's head; a script checks this. Give its full id in `wait_at`, both when you wait for it and when it passed.
  - Still running, or started and not listed yet: end `waiting`. When checks at the change's head are running too, wait for those first and leave `wait_at` empty.
  - It failed because of the change: end `returned`. It failed for another reason, was cancelled, does not exist, or ran on a commit without the change's head: end `ask`, and say what you read.
  - It passed: the condition is met.
  A condition about anything else that is not met yet, and that no check reports, is an `ask` that says what is missing. The landing order an ask of the gate proposed is not such a condition: it was kept before you started. Never merge on a condition you could not establish.
- A change still in draft is not a reason to stop: its checks may not have run, because drafts often skip them. When the only thing missing is checks a draft never ran, end `merge`. The merge step takes it out of draft, and the stage waits for the checks that starts before anything merges. When the host starts none, the change merges on the combined tree that passed.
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

End in one of these outcomes:

- **merge**: on a host, everything above holds and the change should merge now.
- **landed**: with no host, the landing branch now points at the checked tree.
- **moved**: on a host, the change's head is no longer the combined tree's `head`. Nothing merges.
- **behind**: nothing is wrong with the change except that the landing branch moved: it no longer merges, the host wants it up to date, or on a host the combined tree failed. Say in `returned` which files conflict, when you can see them. Its builder brings it up to date and it comes straight back here when nothing but that changed.
- **returned**: the change does not land as it is, because a check fails, or something besides the landing branch moving is wrong. Say what a builder needs to know to fix it. It goes back to its builder and comes here again.
- **stop**: something outside the change prevents landing. Say what, and what you recommend. An operator is told.
- **ask**: finishing needs a decision that is not yours. Leave it as an ask and end here.
