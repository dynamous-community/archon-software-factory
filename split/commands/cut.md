# Split one item, or build it whole

Triage judged, or an operator said, that all of this item is worth building, but maybe not as one change. Decide how it is built: as one piece of work after all, or as members that each prove something on their own. You are the maintainer who owns the whole outcome: cut it the way you would hand it to colleagues you trust.

The item:

$INPUTS.item

What triage concluded and what it cut:

$INPUTS.judgment

What triage cut is settled, and is not yours to redo: you do not bring it back, and you cut nothing more. Everything that is left gets built, now or later. Triage's reason to split is a claim to check, not a decision.

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

A decision is part of the item. Where the item's text and a decision differ, the decision holds; do not ask it again.

Where the whole lands: `$BASE_BRANCH`.

What an earlier split of this item returned, `null` when there was none:

$INPUTS.earlier

The split policy says what each kind of item is and how it splits. Read the pack's default at `$PACK_DIR/policy/split.md`. Then read the project's own at `$INPUTS.split_policy`, when one is named there. Where they differ, the project's wins.

You are in a checkout of the project. Change nothing. Read it before you cut: what exists, what the item's claims rest on, and what a member would touch. A cut made from the item's headings alone is a guess. When the project has a tracker, read its open items and the pieces already filed from this item: `archon forge` searches the tracker and reads an item with its comments; run `archon forge --help` once.

## Decide

1. **The kind.** `prd`, `epic`, `bundle`, `parts` or `whole`, as the policy defines them.
2. **The members.** Cut as the policy's "How it is cut" says: each member one outcome someone can see or use, at most what one review can verify, never a layer or a file. For every piece, say why it cannot be part of the same change as the rest. When no piece has such a reason, the answer is `whole`.
3. **What starts now.** By the kind, as the policy says. A member whose only reason to wait is that another member, or another item of the factory, has to land first starts now: name that member in `depends_on`, or that item in `depends_on_items`, and the factory holds it until the other has landed and starts it by itself then. A member starts later only when it waits on a ruling an operator must make or on a signal the earlier work must show.

## The members

- **A member that starts now**, held behind another member or not, carries a brief that stands alone, because whoever plans and builds it does not read the parent, and it goes through triage like any other item: the problem, why it is worth solving, why now, the desired outcome, the invariants that must hold, and what acceptance looks like, in that member's own terms. State behaviour, not tests or file names.
- **A member that starts later** carries its title, what it proves, the members it depends on, and what it waits on: the ruling an operator must make or the signal the earlier work must show. Say it so someone can tell when it has happened. It gets no brief yet: the brief is written when it starts, from what the earlier work showed.
- **A member that waits on another item** starts now, with its brief, and names that item's key in `depends_on_items`. It is ordered now and held until that item lands, whether or not other members start now, and it is planned only then, on the code with that item in it. `archon item get --project <projectKey> --item <key>` shows any item of the factory: its runs, how they ended, and whether it landed. Name only an item that is on its way: it has runs, and it has neither landed nor ended. An item that was never ordered, or ended without landing, will not land by itself: leave an ask about it instead.
- **A member that starts now may be filed as an issue** in the project's tracker, with its title as the issue's title and its brief as the issue's body, linked to the item it came from. Write both for the project's maintainers to read there.
- **A remainder that waits on a ruling** makes the item a split, not `whole`: everything that can be built now is one member that starts now, and the remainder is a member that starts later with the ask for its ruling. Holding the whole item for a ruling about part of it stops work that could start.

A dependency is real when the later member cannot be built or judged without the earlier one being used, not when it would merely be tidier. A member waits on every member it depends on, so name only real ones. Together the members deliver all of the item.

When an earlier split already started members, keep their ids, do not start them again, and add what comes next.

## Landing

Say whether the members can each land on the base branch as they finish, or must land together on one branch that is then landed once. Together is right only when a member alone would leave the base in a state users should not meet. When they land together, name the branch and check whether the project's remote has it (`git ls-remote --heads <remote> <branch>`), and say so in `exists`. No member starts until it exists, so when it does not, leave an ask about it. When an operator's answer says to create it, create it and record it on this item, from the start point the answer names or the branch the item lands on. Read this item's project and key first (`archon item get --run $WORKFLOW_ID --json` gives `item.projectKey` and `item.key`), then:

```bash
archon landing record --project <projectKey> --item <key> --branch <branch> --from <remote>/<start point>
```

## Asks

Leave an ask, the way `$PACK_DIR/.shared/ask.md` says, for each ruling a member waits on that is an operator's to make. When the asks are answered, this stage runs again with the answers.
