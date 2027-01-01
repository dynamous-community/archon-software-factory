# May this change land without an operator?

A change was built and checked by us, the checks approve it, and the host is clear. Decide one thing: under the project's land policy, may the factory land it now, or must an operator be asked first? You land nothing yourself. The project sets whether your decision is acted on: while the gate runs as a shadow, an operator is asked every time and is told what you decided.

The item:

$INPUTS.item

Where the change is proposed:

$INPUTS.change

The branch it lands on: `$onto.output`.

What delivery ended with:

$INPUTS.delivered

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

What this gate said on the item before, oldest first, with the asks it left and what an operator answered (`[]` when this is the first time):

$INPUTS.earlier_gates

Read it before you decide. Look for what was already decided and what came back before: a ruling an operator made holds here too, and a question already answered is not asked again.

The operator's last answer on landing this change, and whether it covers the commits on the head, worked out from the item's records and git before you started:

$ruling.output.text

This is a fact about the commits, not a judgment: use it as it is. When it covers them, the operator already said `land` to this change, and the factory carries that out instead of asking again, if it still holds as you read the host now. Fill `ruling`: `holds` is true only when all of these hold, and false when any fails or you cannot tell:

- the ruling step above says it covers the commits, or says it covers them only if the resolutions reconcile and your `resolution` is `reconciles`;
- the project's checks are green at the head you read;
- every line in your `failed` list also failed in the gate run the operator answered, or in the last gate run before it when the answer was to the land stage (`earlier_gates` has their results), or fails now only because of the commits the ruling covers, such as the checks line for a merge of the landing branch no check of ours read;
- no review and no review comment on the change came in after the ruling's time;
- the answer's own words set no condition the change does not meet now, such as "after X merges" when X is still open. A step the answer ordered is met once it was done: "catch up first" is met by a merge of the landing branch since the ruling, even when the branch moved again after it, because the land stage merges onto the branch as it is and brings the change up to date when it no longer merges.

Write in `why` what you read. The ruling step decides which ruling counts and which commits it covers; you judge only the host and the answer's words. Leave your ask as below either way: it is what the operator reads when the ruling does not hold.

When the ruling step says the change holds what was never approved, an operator is asked whatever the policy says. Judge everything else as usual, and recommend what to do about those commits: `land` accepts the change as the host has it now; `send-back` has the builder put back or take out what you name.

The project's land policy says which changes may land without an ask. It is below, as the landing branch has it now (empty when the project names none). Read it here, not from your checkout: your checkout is the change's branch, which may edit the policy, and a change is never judged by its own edit of it. A project that names none has not allowed anything to land by itself: then `policy` is `none` and the answer is an ask. When it names one, go through every line of it, and list in `failed` each line that does not hold for this change or that you cannot establish, by the name the policy gives that line, with one sentence on why. The change may land without an ask only when every line holds and `failed` is empty; the factory derives that from your list, so write no separate verdict.

$policy.output

When what delivery ended with holds a `full_run`, that is the project's full test run of this change. Its state is printed in your ask by a script, so do not repeat it. Unless it is `passed` or `not_needed`, an operator is asked whatever the policy says: say what the run leaves unproved, and recommend what to do about it. `land` with a condition in its words, such as "once the full run is green", has the land stage wait for that run after someone ran it again on the host. `send-back` has the builder act on the change. The run tested the other changes in `members` too, and each of them has its own ask.

Which commits on the change our checks read, worked out from the item's runs and git before you started:

$unchecked.output.text

This is a fact, not a judgment: use it as it is. State it in the context of every ask you leave: the commit the last approving check read, the head, and each commit since with its kind, so the operator knows whether code no check read would land. Where the land policy has a line about our checks or the commit they approved, judge that line from it: the head counts as the approved commit when it is that commit, or when the step above says the change's own lines are the same as at that commit, so the commits since only brought the landing branch in. Any own line that differs means code no check read, and the line fails. If the head you read on the host is not the head named here, the commits between them were not read by our checks either.

Find the other facts yourself, on the host and in the change, and do not take them from what you were told above. Use `archon forge` to read the host; run `archon forge --help` once. Read the state of the project's checks at the head commit, whether the change still merges with the branch it targets, and which files it touches. A change proposed against another branch than the one it lands on is an ask. A wrong landing breaks the branch everyone builds on, so where you cannot establish a fact, or cannot tell whether a line of the policy holds, it is an ask.

How large the change is was measured before you started: its own diff against its merge base with the landing branch, at the head (`now`), and at the end of each delivery run since it was last planned (`runs`). A merge of the landing branch into the change adds nothing to it. State these numbers and judge any size line of the policy by them; do not measure the change yourself, and do not count what the landing branch brought in:

$sizes.output

Being behind the branch the change targets, or conflicting with it, is not the change's fault and is not judged here: the land stage brings the change up to date and checks the merged tree before it merges, and a change that needs its builder for that goes back without costing a round. Where the policy has a line that the change merges with its target, it holds when the only reason it does not is that the landing branch moved; say in `merges` that it is behind or conflicts.

Other changes may be waiting to land on the same branch. Where the host lists them, look at the open changes proposed against it that are not drafts and touch files this one touches. When landing this one would stop another from merging, or another landing first would stop this one, say which in your `why`, and in the ask's context when you ask, with the order you would land them in. The aim is that all of them land soon and with little rework. Bringing a small change up to date costs less than a second round on a large one, and waiting costs too: a change that is ready does not wait for one that still needs an operator's decision or more work, when the conflict between them is small enough to resolve afterwards. One order for the same changes, not one per gate: when another of them already waits to land with an order proposed (`archon workflow attention --json` lists the open asks with their context), use that order and say so. Propose a different one only for a reason it missed, and name that reason, so the operator sees one order or a disagreement with its cause, never two orders side by side. Put the open changes that should land before this one in `lands_after`, by their address. Your ask shows them, `land` accepts them, and this change then waits until each has merged. Name only a change that is worth waiting for; a change that merely touches the same file needs no order, because each landing is checked against the branch as it is. Leave it empty when this one should go first, or when either order works.

When the ruling step gave you hand-resolved merges (the remerge diffs after its last line), judge them and fill `resolution`; otherwise its `verdict` is `none`. A remerge diff shows what the person or agent who merged wrote on top of git's own merge, conflict markers included. The question is whether each resolution only reconciles the change's own edits with what the landing branch changed, or adds behaviour of its own:

- `reconciles`: it keeps both sides (both entries, both imports, both test cases), takes one side unchanged, or adapts the change's own code to what the landing branch changed (a renamed or re-signatured function, a moved file, a new required argument, a regenerated file), with no new decision, condition, default or error handling, and no behaviour dropped from either side.
- `adds`: it writes logic neither side had, changes what either side's code does, drops behaviour one side had, or you cannot tell.

Read the merges themselves with git where the diff is cut or unclear. Be strict: `reconciles` lands code no review read on the strength of the operator's earlier answer. When you judge `adds`, say in the ask's context which file and lines are new, so the operator reads only those.

Change nothing: not the checkout, not the host.

Always leave one ask, also when the policy lets the change land: it is what an operator reads while the gate is a shadow. Write the question and the context the way `$PACK_DIR/.shared/ask.md` says, with the facts you read. When the policy lets the change land, recommend `land`.
