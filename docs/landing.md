# From check to merge

What happens to a change after it is built, and why it can come back. [How the factory works](../how-it-works.md) has the short version of each stage.

## Rounds

- **The limit.** A check, and a host round (which reads CI and the reviews on the pull request), may each send a change back twice before they ask you: three check rounds and three host rounds. Planning the item again starts the count again. Your answer never does, and is never refused. To change the limit, change `starts` on the two bindings in [`.pack/pack.yaml`](../.pack/pack.yaml) and write the bindings again.
- **What costs no round.** Bringing a change up to date with its landing branch, and regenerating a stale generated file whose generator is a script in a `package.json`.
- **One round on its own.** When the rounds are used up and every finding left has a small fix that can be named, the stage takes one more round for exactly those fixes before it asks.
- **What sends a change back.** A finding inside the item (an outcome or an acceptance line that is not met), or a fault the change itself caused. Something that was wrong before, or that the item does not name, does not: it is noted, and may be filed as new work after the landing.
- **Later rounds** read what changed since the last one. When only tests changed, only the test check runs. When only documents changed, only the product check runs.
- **Proof.** The pull request's description ends with a `## Proof` section: for each acceptance line, the test, type or command that shows it. The checks judge each proof. A new test is asked for only where nothing else would fail.
- **Back to planning.** A builder that cannot build the plan, and a check that finds the approach wrong, each send the item back to plan once. After that they ask.
- **Nothing to change.** When everything the item asks for already holds, the builder shows it for each line, and the item ends with its issue closed.

## A full test run before landing

Some projects run only part of their tests on a pull request. With `full_run_command`, the factory starts the rest before a change lands, after its checks and the host have passed it:

```yaml
settings:
  full_run_command: gh workflow run full.yml --ref "$FULL_RUN_BRANCH"
  full_run_size: "5"   # 1 tests each change alone
```

Your host policy says which changes need it. When it does not say, every change does.

What you have to set up:

- **The command** runs from your base branch's settings, so a change cannot alter it. It gets `FULL_RUN_BRANCH` and `FULL_RUN_HEAD` (the commit). The last line it prints must be the address of the run, which a recent `gh` prints.
- **The checks must appear at `FULL_RUN_HEAD`,** and so must every check your landing branch requires by name. Otherwise the run never counts as finished.
- **The factory's token** needs to push a branch and start the workflow. For a GitHub App: Actions and Contents read and write, and Workflows read and write when changes touch `.github/workflows`.
- **Your own workflows** that run on every push also run on `factory/full-run/**`. Leave that out where you do not want it.
- **The wake timer** must run.

How it goes: one run at a time. Changes that become ready meanwhile gather, and go into the next one together, merged into the landing branch as it is then. After a green run each change goes to its own land gate. After a red one, each change reads the failure against its own code; the one that caused it goes back to its builder and the others go again. A run that fails for a reason none of them caused is repeated once, and then you are asked. A change that was in two red runs it did not cause is tested alone. Changes from forks are never included.

A run with no check at all after 180 minutes leaves its changes as `overdue_wait`. Start the `full-run` stage on those items by hand.

## The merge queue

Finished changes land one after the other, as each becomes ready. When many are on their way, the order matters: every landing can put the others behind, and a large change that keeps falling behind is rebuilt again and again. With `merge_queue`, an agent decides the order:

```yaml
settings:
  merge_queue: advise   # off, advise or act
```

Each time a full test run starts, it looks at every change on its way and at everything else you have ordered: how hard a change is to redo, how likely it is right, what it collides with and what waits for it. With `advise` it only records its decision, as the result of its `land-queue` run. With `act` it also holds an item until the change it collides with has landed, and gives priority. Its holds carry the name `merge queue`, end by themselves, and you can withdraw them.

It lands nothing and answers nothing. Your land policy still decides what may land, and every check before a landing stays. It needs a full test run, because that is what starts it. Start with `advise` and read a few of its decisions first.

## Before the merge

- The land stage builds the tree that would land, the landing branch as it is now with the change merged in, and runs the command your land policy names on it. Without one, it relies on the checks at the change's head.
- **The land policy is read from the landing branch,** so no change is judged by its own edit to it.
- **Only the approved commit lands,** or one that differs from it only by merges of the landing branch. Commits nobody approved are always an ask that lists them with their authors, also with `land_gate: policy`.
- If the landing branch moves between the check and the merge, nothing merges and the change comes back. GitHub cannot pin a merge to its base, so a few seconds stay open.
- After the merge the pull request's branch is deleted, when it is in the same repository. A change closed without merging keeps its branch.
- **Code nobody checked.** A fix for CI, or a conflict a builder resolved, goes back to the host round and not to the checks. The ask lists those commits, so read them before you answer.

## A change that fell behind

When an approved change no longer merges, or breaks together with the landing branch, its builder merges the landing branch in and fixes that only. If the lines the change adds and removes are still the same and CI is green, it goes straight back to land. Otherwise it goes through the host round and the gate again.

**Your `land` is not asked for twice.** The gate carries an earlier `land` out again when the commits since then only merged the landing branch in, CI is green, and no new review or failed policy line came up. It asks when a conflict was resolved with new logic, or when anything cannot be read.

**A condition in your answer** is kept: "land once the full Windows run on branch x is green" waits for that run and then merges. The run must have tested a commit that contains the change.

**An order between changes.** When open pull requests would conflict, the ask can list which should land first. `land` accepts that order, and the change waits until they have merged. To land it sooner, withdraw the hold that `archon hold list` shows.

## A red landing branch

Two changes that each passed can break the branch together. Red means that the checks your land policy names for the branch failed on its newest finished commit. With none named, no landing ever waits for the branch.

- **A break the change caused** is ordered as its own item, `<key>-fix-<n>`.
- **Any other red** gets one repair: an issue labelled `factory-repair`, ordered with priority.
- **While the branch is red, only a repair lands.** Other changes end `held` and go on by themselves when the branch is green. After a day they are listed as overdue.
- A branch that turned red without a landing of the factory, such as by a push, gets no repair by itself. Open an issue with the label `factory-repair` and order it.
- An open repair issue covers the branch whatever failed. Close one that is out of date.

## Pull requests from outside

The label `factory-review`, or this command, reviews someone else's pull request and posts a report on it. It runs the review, the test check and the simplify check, which says what the change could do without:

```bash
archon workflow run --workflow dynamous-community/archon-software-factory:inspect --project <project> --item pr-45 --input change=https://github.com/<owner>/<name>/pull/45
```

When the review would approve it or has a question, you are asked whether it may land. Without `--item` there is a report and no ask.

- **`land`** merges the commit that was reviewed, when its checks are green, the branch is not red, and it passes your land policy's command together with the branch. **That command runs the contributor's code on your machine, so read the change first.** If something is in the way, nothing merges and you are asked again. Words beside this answer are not read as a condition.
- **`mine`** leaves it to you.

Nothing from outside lands without that answer, whatever `land_gate` says, and the factory never pushes to the contributor's branch. New commits start no new review: remove the label and add it again. When someone merges or closes the pull request on GitHub, its ask stays until you answer or withdraw it.

## After the merge

- The **landed check** reads the branch and waits for CI that still runs there.
- The **work-left check** looks at the issue. If it is still open and the plan names a next change, that is planned on the same item. If something remains that nothing names, you are asked.
- **Discoveries** decides which of the things agents noticed become issues. Without a tracker it files nothing; its result lists them.
