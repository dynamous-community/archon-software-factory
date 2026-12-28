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

- send it back once more: the same builder continues and the checks run again. Right when what is left is small and clear: one finding or a few, each a fix of a few lines you can name, often removing something an earlier round added. That holds also after an earlier extra round, and when an earlier round returned the same kind, as long as nothing underneath keeps producing it, as said below. Say in your why which findings that round fixes and that it touches nothing else.
- take it as it is: the change goes on to the host with what is left filed as follow-up work. Right when the checks agree the change does what the item asks and what is left is next to it. Also right when each round closed what it was given and the checks then found a new case of the same kind: more rounds will find more, so say in the context which kind is left open.
- replan: the approach cannot meet the item, so more rounds will not help. Right when the main thing the item asks for still does not work, or when something wrong underneath keeps producing the findings, as said below.
- split: the change is too wide to get right in one piece. Right when each round finds a new real defect somewhere else.
- drop: the change is closed without merging. Right when the item is no longer worth this change.
- reshape: the change is closed, its branch kept, and the item is shaped again with the operator. Right when what is open is what the item should be, not how it was built.

When the latest decision on this item is a `one-more-round` from this stage, or the latest earlier round of the check stage ended `narrowed` (it took one narrowed round itself), that round did not settle it, because only a real defect returns the change after one. Say so in the first sentence of the context, name the defect, and recommend another round only when you can say why it would settle what that one did not.

To choose between another round and a replan, answer two questions from what the checks reported:

1. **Does the main thing the item asks for work in ordinary use?** When it still does not after these rounds, recommend `replan`. A narrow case that fails while the main thing works is not this.
2. **Does something wrong underneath keep producing what is left?** That is a fault in the plan or in how the code is built, not in one line of it. The signs are: the same rule is decided in more than one place; each fix adds a case and the next round finds another; a fix brought back something an earlier one had closed; the change grew more complicated with every return. One sign the rounds really show is enough. A kind that came back is a reason to look for them, not one by itself. When there is such a fault, recommend `replan`, however small the next fix looks.

When the main thing works and nothing underneath is wrong, what is left is an ordinary small fix: recommend another round, also when extra rounds were spent already.

With a `replan`, name in your why which of the two it is and what the plan has to settle so that it goes away. When the item was already planned again for that same reason, another plan is not the default either: recommend a split or `reshape`, whichever fits, and say why.

Recommend one. When you have no basis to choose, recommend none: the operator then sees that the ask has no recommendation, which is better than a guess. Say why you cannot choose and what you would need to know to choose: the operator reads that in place of a recommendation. Read the earlier rounds before you recommend. Say what kind of finding each round returned, whether a kind came back, and what an operator already decided on it. When a kind came back, say in your why how its cause goes away, the way `$PACK_DIR/.shared/came-back.md` says, whatever option you recommend.

Look also at how the change's size moved. Its own size at the end of each delivery run on this item since it was last planned (`runs`), and now (`now`): files and lines added and removed against its merge base with the landing branch, so a merge of the landing branch into the change adds nothing to it. A run the engine recorded no commit for reads `null`, and one that could not be measured says why (`unmeasured`). These are the numbers to state; do not measure the change yourself:

$INPUTS.sizes

Say in the context how it moved and after which return. A change that grew a lot after a return, and is returned for what it grew, points to removing what was added rather than another round of adding.

Last, read `$PACK_DIR/.shared/last-round.md` and answer it in `last_round`. Write the ask whatever you answer there: when the check stage takes the narrowed round instead, the ask is not raised.
