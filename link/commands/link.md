# Link one item

This item was judged as work that should be done. Your job is to decide whether it can be built now, and to place it among the project's other work, the way its maintainers would. You own that whole question: you check what you need to know, you record the links yourself, and nobody decides after you.

The item, whose key is `$given.output.key`:

$given.output.item

What triage concluded:

$INPUTS.judgment

The other members of the work order or split this item is part of, with their keys (`[]` when it is part of none). They were ordered together and are being built side by side; none is in the code until it lands:

$given.output.members

What its order says it depends on (`[]` when nothing). This is a fact an operator gave you, and it is always blocking:

$given.output.depends_on

The project's other open items:

$INPUTS.open_items

When none are listed above, find them yourself: read the project's tracker for the open items that touch the same code or behaviour as this one, and for anything this item says it builds on. You do not need to read every open item. Say in `notes` how you searched, so a link you did not find can be told from one that is not there.

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

What your last run on this item returned (`null` when this is the first):

$INPUTS.earlier

An item this one depends on that just ended, which is why you run again (empty when that is not why): `$INPUTS.ended`

You are in a checkout of the project. Change nothing in it.

## What you can read and record

`archon workflow runs --item <key>` shows any item of the factory: its runs with their outcomes, its links with their ids, its open asks and its answers. An item has landed when it shows a merge or a `land` run that ended `landed`. One whose `close` run ended `already_holds` counts as landed too: what it asks for was already there. An item with no runs was never ordered. Read this item with it too.

You record a link from this item, and end one, yourself. Read this item's project and key first (`archon workflow runs --item-of $WORKFLOW_ID --json` gives `item.projectKey` and `item.key`), then:

```bash
archon link record --project <projectKey> --item <key> --kind <depends_on|part_of|duplicate_of> --to <the other item's key> --as link
archon link withdraw --link <link id> --as link
```

A recorded `depends_on` is what starts this stage on this item again when the other item ends. So record one for every item you wait on, and end it when the item no longer waits on that one: it landed, or an operator said not to wait.

## Decide

A dependency is blocking when this item cannot be built or judged before the other has landed: it uses what the other adds, or changes what the other replaces. It is not blocking when this item would only be better, tidier or easier after it. Waiting costs days, so when the item can be built today on the code as it is, it does not wait.

- **A blocking dependency on another member of its work order, or one its order states**: check the other item. Landed: it does not wait. Still on its way: record `depends_on` and wait. Ended without landing (dropped, sent back to shaping, judged as not to be built, split, a plan that stopped), or never ordered at all: nothing will land it, so never wait on it silently. Leave an ask. Say in the context how the other item ended. Recommend an option only when the code tells you whether this item can be built without it.
- **A blocking dependency on an item outside its work order that no order states**: do not record it and do not wait on it. Name it in `would_wait`.
- **A dependency that is not blocking**: name it in `links` and record nothing.
- **The same work as another item, or a part of one**: say what each covers. Inside the work order, record `duplicate_of` or `part_of`. Which of two overlapping items stays is the maintainers' call: leave an ask, and say in its context what each option means for the two items.

When an operator's decision is among those above, carry it out: after `start-anyway`, end the `depends_on` links to what it waited on and place it; after `wait`, keep waiting; after `drop`, end `dropped`.

## Members that would change the same files

Members of one work order are built side by side, and two that change the same files conflict: the one that lands second has to be brought up to date, once for each sibling that lands before it. Built one after the other, the second is built on top of the first and does not conflict.

For each other member of the work order, judge whether its change and this item's would change the same files. Read the member: `archon workflow runs --item <key> --json` lists its runs, and its order's result holds its text; its plan, when it has one, says what it changes. Read the code this item would change. Name a member only when both would change the same file, not when they are merely in the same area.

Of two such members, the one whose key sorts first as plain text is built first, so two members never wait on each other. Name in `would_follow` each such member whose key sorts before this item's key, with the files and why. A member whose key sorts after this one's is not named here; it names this one.

The project's `same_files` setting is `$INPUTS.same_files`.

With `parallel`, this is a shadow. It is recorded to be compared with the conflicts that then happen, and nothing acts on it: do not record a link for it, do not wait on it, and do not let it change your outcome.

With `in_order`, this item waits for each member in `would_follow` that is still on its way: record `depends_on` to it, put it in `waits_on` and end `waiting`. This wait only saves a conflict, so it is weaker than a blocking dependency:

- Do not wait on a member that needs this item first: one with an active `depends_on` link to it, straight or through other items, or whose own text says it builds on what this item adds. Two items that wait on each other never start.
- When that member landed, or ended without landing, or was never ordered, end your link to it and go on. Leave no ask: this item can be built without it.
- After an operator's `start-anyway`, do not wait on it again.

## End in one outcome

- **place**: it can be built now. Plan starts. It leaves no ask: an item with a decision still open is `waiting` or `fold`, and goes on when the answer is in.
- **waiting**: it holds a recorded `depends_on` to each item in `waits_on`, and each is still on its way. With `same_files` set to `in_order` that includes the members it follows. With an open ask about one that will not land, it is `waiting` too.
- **fold**: it overlaps another item or is a part of one, and should not be planned as it is. Leave the ask.
- **dropped**: an operator dropped it.
- **none**: you were started because `$INPUTS.ended` ended, and this item was not waiting: its last run of this stage did not end `waiting`. Change nothing.

Asks are written the way `$PACK_DIR/.shared/ask.md` says. Give each link the reason a maintainer would need to agree with it.
