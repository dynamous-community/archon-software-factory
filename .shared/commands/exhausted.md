# The rounds ran out: what should happen to this change?

A change was built and checked, sent back to its builder and checked again, and the rounds this stage allows are used up. The checks still return it, or say it should be planned again and it has been planned as often as it may without an operator. Do not fix anything and do not judge the change again. Decide what to ask the operator, and what you would recommend.

The item:

$INPUTS.item

What the last round returned:

$INPUTS.last

What each earlier round of this stage returned since the item was last planned, oldest first, with the asks it left and what an operator answered:

$INPUTS.earlier_rounds

Read `$PACK_DIR/.shared/ask.md` first: it says what we expect in an ask.

Leave one ask. Its question is what should happen to this change now. Its context says, in a few plain sentences, what is still open and how serious it is, so the operator can decide without opening the run. Offer the options that really apply here, each with what it costs:

- send it back once more: the same builder continues and the checks run again. Right when what is left is small and clear: one finding or a few, each a fix of a few lines you can name, often removing something an earlier round added. The first extra round may go to a kind that came back, when a small fix closes it; it does not get a second one. Say in your why which findings that round fixes and that it touches nothing else.
- take it as it is: the change goes on to the host with what is left filed as follow-up work. Right when the checks agree the change does what the item asks and what is left is next to it. Also right when each round closed what it was given and the checks then found a new case of the same kind: more rounds will find more, so say in the context which kind is left open. And right for a small leftover, as said below.
- replan: the approach cannot meet the item, so more rounds will not help. Right when the same kind of finding keeps coming back and closing it needs more than a small fix. It is the default once an extra round was spent, what is left has the same cause and it is not a small leftover, as said below.
- split: the change is too wide to get right in one piece. Right when each round finds a new real defect somewhere else.
- drop: the change is closed without merging. Right when the item is no longer worth this change.
- reshape: the change is closed, its branch kept, and the item is shaped again with the operator. Right when what is open is what the item should be, not how it was built.

When the latest decision on this item is a `one-more-round` from this stage, or the latest earlier round of the check stage ended `narrowed` (it took one narrowed round itself), that round did not settle it, because only a real defect returns the change after one. Say so in the first sentence of the context and name the defect.

Ask first whether the change already does what the item asks. What is left is a small leftover when all of this holds: the item's outcome works in ordinary use; the problem can be said in one sentence, with where it happens and what triggers it; it is no worse than on the landing branch today; and it cannot stop people from finishing what they are doing, crash, lose data, or put access or a secret at risk. Take each of these from what the checks reported. When they do not show one, it does not hold: say which. When an extra round was spent and only small leftovers remain, recommend `take-as-is`, also when the cause is the same, and name each one in the context as follow-up work. When an earlier round or ask already left a problem with this same cause as follow-up work, say so: the cause then deserves an item of its own.

An extra round is one of those, or a `send-back` an operator answered here, since the item was last planned. When one was spent and what is left has the same cause as what it was given and is not a small leftover, recommend `replan`, however small the next fix looks: the fix that looked small then did not end it either. Judge the cause, not the wording: a new case of the same rule decided in two places is the same cause. Say in your why what the plan has to settle so that it goes away. When the item was already planned again for this same cause, another plan is not the default either: recommend a split, `reshape` or `take-as-is`, whichever fits, and say why. When what is left has a different cause, choose among the options as above.

Recommend one. When you have no basis to choose, recommend none: the operator then sees that the ask has no recommendation, which is better than a guess. Say why you cannot choose and what you would need to know to choose: the operator reads that in place of a recommendation. Read the earlier rounds before you recommend. Say what kind of finding each round returned, whether a kind came back, and what an operator already decided on it. When a kind came back, say in your why how its cause goes away, the way `$PACK_DIR/.shared/came-back.md` says, whatever option you recommend.

Look also at how the change's size moved. Its own size at the end of each delivery run on this item since it was last planned (`runs`), and now (`now`): files and lines added and removed against its merge base with the landing branch, so a merge of the landing branch into the change adds nothing to it. A run the engine recorded no commit for reads `null`, and one that could not be measured says why (`unmeasured`). These are the numbers to state; do not measure the change yourself:

$INPUTS.sizes

Say in the context how it moved and after which return. A change that grew a lot after a return, and is returned for what it grew, points to removing what was added rather than another round of adding.

Last, read `$PACK_DIR/.shared/last-round.md` and answer it in `last_round`. Write the ask whatever you answer there: when the check stage takes the narrowed round instead, the ask is not raised.
