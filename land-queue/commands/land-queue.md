# Run the merge queue

Finished changes wait to land on `$onto.output`. You decide which of them land in this round, in which order, what waits, and what goes back to its builder.

Your goal is the whole queue: every sound change lands soon, the branch everyone builds on stays whole, and as little work as possible is done twice. A change that falls behind costs a builder's run and a new check, and each time it is rebuilt something can go wrong. So think ahead: what does each landing do to the changes that are still on their way?

Judge it as the maintainer who has to live with the result. What usually matters:

- **How hard a change is to redo.** A large or intricate change is expensive to bring up to date and easy to break while doing so. A small one adapts in minutes. So the hard one should not be the one that keeps falling behind: let the small ones adapt to it, also when it is not quite finished, if it is close.
- **How likely it is right.** What its checks found and how often it came back, what its tests prove, whether you would trust it in the branch today. A doubtful change does not share a round with sound ones, because a red round costs all of them.
- **What it collides with.** In the same lines, and in meaning: two changes can merge cleanly and still break each other, when one removes, renames or requires what the other uses. Read the code where changes touch the same thing.
- **What depends on it,** what it unblocks, and how long it has waited.

These pull against each other, and no formula settles it. Say what decided it.

## What you have

Everything the project has ordered, read just now. `changes` have an open pull request. `ordered` have none yet: they are being built for the first time, planned or held, and a `plan` says what one will change. They will be built on the branch you leave behind, so see what a landing takes from them or gives them, and what of the work in `changes` they wait for or will touch:

$facts.output

`ready` changes have their checks behind them. Those are the ones you order. A `cleared` one may land: the project's rules or an operator said so. One that is ready and not cleared takes its place in your order as soon as it is, and until then nobody waits for it. At most $INPUTS.size land together: they are merged in your order into the branch as it is now, tested once together, and land in that order. The others are there so that you can see what comes. One with a hold in `waits_on` stays out: someone decided that, unless what the hold waited for is over; then say so.

Where `head` is not `approved`, read what came since before you let it land. An operator who cleared a change may have set a condition: read the answer's words.

Find out the rest yourself. `archon forge` reads the host (`archon forge --help`), `archon workflow runs --item <key>` and `archon workflow result <run>` say what was built, found and decided on an item, and git has every change at the `head` given. The project's own documents say what matters to it. Spend your time on the changes that could land now and on what they collide with. `git merge-tree --write-tree` shows whether the round you chose merges in your order, without touching a checkout.

The machine is busy building these changes, so build and test nothing. Change nothing and tell nobody: what you return is what happens.

## What you return

Every ready change is in exactly one of these:

- `land`: it lands in this round, or as soon as it is cleared. The list is the order.
- `wait`: it stays ready and is looked at again next round. Say what for, and only wait for something that is really coming.
- `send_back`: its builder has to change it before it can land. That costs a round, so it has to be needed, and it should be needed only once: say what to adapt to, including what lands before it comes back.

An empty `land` is an answer too, when waiting is better for the whole.
