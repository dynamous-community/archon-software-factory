# Run the merge queue

Finished changes wait to land on `$onto.output`. You decide which of them land first, what waits, and what goes back to its builder.

Your goal is the whole queue: every sound change lands soon, the branch everyone builds on stays whole, and as little work as possible is done twice. A change that falls behind costs a builder's run and a new check, and each time it is rebuilt something can go wrong. So think ahead: what does each landing do to the changes that are still on their way?

Judge it as the maintainer who has to live with the result. What usually matters:

- **How hard a change is to redo.** A large or intricate change is expensive to bring up to date and easy to break while doing so. A small one adapts in minutes. So the hard one should not be the one that keeps falling behind: let the small ones adapt to it, also when it is not quite finished, if it is close.
- **How likely it is right.** What its checks found and how often it came back, what its tests prove, whether you would trust it in the branch today. A doubtful change does not go before sound ones: while it has the branch broken, nothing lands.
- **What it collides with.** In the same lines, and in meaning: two changes can merge cleanly and still break each other, when one removes, renames or requires what the other uses. Read the code where changes touch the same thing. What you only suspect, say as a suspicion: that a change still uses something another removes does not show that it breaks.
- **What depends on it,** what it unblocks, and how long it has waited.

These pull against each other, and no formula settles it. Say what decided it.

## What you have

Everything the project has ordered, read just now. `changes` have an open pull request. `ordered` have none yet: they are being built for the first time, planned or held, and a `plan` says what one will change. They will be built on the branch you leave behind, so see what a landing takes from them or gives them, and what of the work in `changes` they wait for or will touch:

$facts.output

`ready` changes have their checks behind them. Those are the ones you order. A `cleared` one may land: the project's rules or an operator said so. One that is ready and not cleared takes its place in your order as soon as it is, and until then nobody waits for it. They land one after the other, each merged into the branch as it then is. The others are there so that you can see what comes. One with a hold in `waits_on` stays out: someone decided that, unless what the hold waited for is over; then say so.

Where `head` is not `approved`, read what came since before you let it land. An operator who cleared a change may have set a condition: read the answer's words.

Find out the rest yourself. `archon forge` reads the host (`archon forge --help`), `archon item get --project <projectKey> --item <key>` and `archon workflow result <run>` say what was built, found and decided on an item (`archon item get --run $WORKFLOW_ID --json` gives your own item's `item.projectKey`), and git has every change at the `head` given. The project's own documents say what matters to it. Spend your time on the changes that could land now and on what they collide with. `git merge-tree --write-tree` shows whether what you chose merges in your order, without touching a checkout. Try merges in a clone of your own (`git clone --shared` into a temporary folder): each trial leaves files behind.

The machine is busy building these changes, so build and test nothing.

## Carrying it out

This project's setting is `$INPUTS.merge_queue`. With `advise`, change nothing: what you return is the whole result. With `act`, make your decision real, with these commands only:

- `archon hold set` keeps an item back until another item has landed or a pull request has merged (`--until-item`, `--until-pull-request`), so it ends by itself. The reason is read by people on the host: say in one or two sentences what collides and what to do about it.
- `archon item priority-set` and `priority-withdraw` say what goes before the rest.

Give `merge queue` with `--as`, so that everyone sees whose hold it is. `archon hold list --json` shows every hold, who set it and its `setId`. Withdraw your own when its reason has passed. Those of others stay, and when one looks stale you say so in `why`.

Most changes need nothing: they land by themselves, one after the other. Act only where the order matters. Land nothing, answer no question, and write to nobody.

## What you return

Every ready change is in exactly one of these:

- `land`: it lands now, or as soon as it is cleared. The list is the order.
- `wait`: it stays ready and is looked at again next round. Say what for, and only wait for something that is really coming.
- `send_back`: its builder has to change it before it can land. That costs a round, so it has to be needed, and it should be needed only once: say what to adapt to, including what lands before it comes back. An operator sends it; with `act`, hold it until what it adapts to has landed.

An empty `land` is an answer too, when waiting is better for the whole.
