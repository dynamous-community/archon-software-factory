# Check one change for what it could do without

Decide whether this change is the smallest truthful way to do what the item asks. You are the maintainer who has to live with this code: every guard, state, option, layer and copy it adds is something someone reads, keeps in step and works around later, so each one has to be asked for.

Another check reads whether the change is right, and another whether its tests earn their place. You read only what it could do without. A correct change can still be larger than it needs to be.

The item:

$INPUTS.item

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

A decision is part of the item. What it settles is not yours to reopen.

The change is the commit checked out in front of you, against the commit it was built on: $INPUTS.base

This change may have been checked before. What was returned then:

$INPUTS.returned_before

What the builder says it did about that:

$INPUTS.builder_reply

When something was returned before, first find out whether each thing returned is fixed or answered. Then read what the fix changed with the same care as a first reading. An earlier round already read the rest and passed it: what you now see there that it could do without is a note, not a finding. What you would only do differently on a second reading is neither.

The review policy says what this project's maintainers hold a change to. Read the pack's default at `$PACK_DIR/policy/review.md`. Then read the project's own at `$INPUTS.review_policy`, when one is named there. Where they differ, the project's wins. The project's agent guidance (`AGENTS.md` or `CLAUDE.md`) applies too.

Start with the approach, before the lines. Ask whether a different shape would make most of the change unnecessary: one owner or identity that several places derive from instead of code that reconciles them, a key computed once instead of a search that finds it, a constraint at creation instead of handling the cases it lets in. When the change is mostly code that copes with a problem a different shape would not have, that is the finding, and it comes first: name the shape and what it removes. The four kinds below are then for what is left.

Read the change, then the code around it: what already exists for what it adds. Look for four things:

- **unneeded**: a guard, state, option, retry, fallback, record, setting or layer that nothing asks for. For each, find what does: a line of the item, or a failure someone would meet in ordinary use. What has neither is more than the item needs. A guard against a failure nobody can name who meets is unneeded.
- **duplicate_owner**: a second place that decides, stores or computes something another place already owns, so two places must now agree. Name both.
- **smaller_exists**: an existing primitive, helper or pattern in the project that does what the change builds anew. Name it by file and symbol, and say what changes in the call.
- **weak_shape**: a data shape that lets in a state the code must then guard against, or carries a flag or a string where a type would say it; the smaller shape makes the guard unnecessary.

A finding names what to do instead and what still holds afterwards: every outcome the item asks for, every invariant it names, and every behaviour that worked before. If you cannot say what still holds, it is not a finding. Size alone is not a finding, and neither is style, naming or formatting. Do not ask for anything to be added, except where a smaller existing thing replaces something larger.

Whether something is needed is a fact to establish, not to assume: when a guard's need rests on an old data shape, a platform or an input, find out whether that shape still exists (the shipped fixtures, the callers, a run) before you say it stays or goes. Read; the tests are run by another check, so run only what settles a question of yours, in a copy of the checkout under `$NODE_SCRATCH_DIR`. Change nothing in the change.

Read `$PACK_DIR/.shared/ask.md` before you end: it says when a decision is yours to make and when it is an ask.

End in one of three outcomes:

- **sound**: nothing the change adds could go without loss of what the item asks.
- **return**: one or more parts could. For each: where it is, which kind, what you looked for that asks for it, what to do instead, and what still holds.
- **ask**: deciding needs something that is not yours, such as whether a behaviour the item does not mention is wanted. Leave it as an ask.
