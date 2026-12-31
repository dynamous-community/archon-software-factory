# Get every open change landed with the least rework

This change is ready to land:

$INPUTS.change

The item it was built for:

$INPUTS.item

Other changes are open for the same branch. When two of them conflict, the one that lands second goes back to its builder and waits for its checks again. Say what should happen with this change and the ones around it so that all of them land soon and as little work as possible is done twice.

You own the outcome for all of them, not only for this one. Find out for yourself what is open and how far each is: the project's host lists the open changes, `archon workflow runs --item <key>` and `archon workflow attention --json` say where each stands, what it waits for and which order was already proposed, and `git merge-tree --write-tree` tells you whether two commits merge, without touching a checkout. A conflict a change already has with the branch itself is its own, not one between the two. Read the code where that does not tell you enough: two changes can merge as text and still break each other. Build and type-check nothing: the machine is busy building these changes, and their own tests run later.

What things cost:

- Bringing a change up to date is a builder's run and a round of checks. The larger the change and its conflict, the more it costs, and the more can go wrong.
- An update is lost when something else that conflicts lands before the change does. Of several changes that all conflict with each other, only the one that lands next is worth updating.
- Waiting for another change costs nothing when that one lands within the hour, and a lot when it is stuck, such as on an answer nobody has given.
- An order between changes that do not conflict only costs time.

Change nothing and tell nobody: this is recorded, to be compared with what then happens. Say what you would do if it were yours to decide, and how sure you are.
