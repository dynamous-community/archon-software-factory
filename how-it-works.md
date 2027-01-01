---
groups:
  - name: Intake
    blurb: Order, triage, split and link, and draining the backlog
    kind: intake
    stages: [drain, order, triage, split, link, complexity]
  - name: Plan and build
    blurb: Plan, then build
    kind: build
    stages: [plan, plan-review, stage-build]
  - name: Checks
    blurb: Checks, CI and PR reviews, catching up, and reviewing others' PRs
    kind: check
    stages: [stage-check, stage-host, full-run, catchup, inspect]
  - name: Landing
    blurb: Gate, merge, and what follows the merge
    kind: merge
    stages: [landgate, land-order, land, land-outside, landed, remaining, discoveries, close, order-done]
words:
  round: check round
  rounds: check rounds
  sentBack: sent back
  parked: Parked
  workOrder: work order
  workOrders: work orders
exit: landed
---

# How the factory works

Work comes in as a work order. Agents also find work while they do other work. Triage decides whether it is worth building. The link stage places it among the project's other work. Plan writes down how to build it. Build writes the change and opens a draft pull request. Three checks read it, then the project's own CI and the reviews on the pull request. The land gate lets it land or asks you, and the change lands on its branch.

You are asked only when a decision is yours. Each ask comes with its options, what each costs, and a recommendation when the stage has a basis for one.

## How work gets in

- **A work order.** Handed to the factory by an operator: one item, or several that belong together.
- **A label (optional).** Once label intake is set up, adding the `factory` label to an issue orders it.
- **A drain (optional).** The drain stage chooses which open issues to take now and in what order. It records the list, asks you to approve it, or orders it, as the `drain` setting says.
- **Found by agents.** Noticed outside their own task, and filed as new work after a change lands.

## Triage

Triage reads a new item and decides what should happen to it, the way the project's maintainers would.

- **The item.** A work order or a finding.
- **Judge.** Decides what happens, as maintainers would.
- **The call.** Build, narrow, split, shape, park or close. A call that does not start a build is shown to you; nothing is closed behind your back.

## Link

Link decides whether the item can be built now.

- **Place it.** Sets it among the project's other open work and records what it depends on.
- **Wait.** An item that cannot be built before another lands waits, and goes on by itself when that one lands.
- **You.** Asked when what it waits on will not land: keep waiting, start anyway, or drop it.

## Plan

Plan reads the project and writes down how to build the item. It changes nothing. When it asks you, your answer starts it again with the answer in hand.

- **Read the project.** Code, rules and history.
- **Weigh the ways.** The smallest, the complete, and any other.
- **The plan.** What a builder needs, with no questions left.
- **You.** Asked when the choice is yours.

## Build

Build writes the change in its own checkout and opens a draft pull request. What the checks and CI find comes back to the same builder to fix. A plan that cannot be built as written goes back to Plan. When everything the item asks for already holds, the builder shows it, and the item ends without a change.

- **Build the change.** Writes and tests it in its own checkout.
- **Draft pull request.** The change, ready to be read.
- **What comes back.** Findings from the checks and from CI.

## Checks

Three checks read every change; a later round reads only what changed since the last, and a round that changed only tests or only docs runs only the check that reads them. The verdict approves it, sends it back to the same builder with what they found, or sends it back to Plan when it needs a different approach. After three rounds it asks you, unless one more narrowed round of small fixes it can name settles it; it takes that round once by itself.

- **Review.** Reads the code.
- **Tests.** Judges the tests the change adds.
- **Product.** Tries what a user sees.
- **Verdict.** Approve, send back, or replan.

## CI and reviews

The host round reads what the project's own CI and the reviewers on the pull request say, and sends what must change back to the builder. When the project has a full test run of its own, and its host policy says this change needs it, the change goes to that run once CI and the reviews passed.

One full run goes at a time, and it tests changes together. While it goes, the changes that become ready gather. When it ends, all of them, up to a number the project sets, go into the next one, merged into the landing branch as it is then. When none goes, a change goes at once, also alone. After a green run each change goes on to its own land gate. When one of them is declined there, the others still land, although they were only tested together with it: each had its own checks green alone. After a red one each change reads the failure against its own code: the one that caused it goes back to its builder, and the others go into the next run. A run that no change in it caused to fail, such as one a flaky job turned red, is repeated once by itself; after that you are asked. A change that was in two red runs it did not cause is tested alone after that.

## Landing

- **Land gate.** Never asks about a change that is already merged; that one goes straight on as landed. Otherwise asks you before every merge, unless the project set `land_gate: policy`; then a change its land policy allows lands without asking. A change you already answered `land` on, which came back with nothing new but merges of its landing branch, lands on that answer without a second ask. A pull request that holds commits nobody approved is always asked about. When changes would conflict, it proposes which land first; `land` accepts that order.
- **Land.** Lands only the commit that was approved, or one that differs from it only by merges of the landing branch. While the landing branch is red, lands only its repair: any other change waits until the branch is green. Then checks the tree the change would land, merged into its landing branch as it is now, with the command the land policy names; then merges the change into its landing branch: the project's base branch, or the branch its work order names.
- **From outside.** A pull request someone else opened, which our review would approve or has a question about, is always asked about, whatever `land_gate` says. Your answer `land` merges it at the reviewed commit, after the same check of the tree it would land. When something stands in the way, nothing is merged and you are asked again. Nothing is ever pushed to the contributor's branch.
- **Landed check.** Looks at the branch after the landing, waits for CI still running there, and starts a fix when the change broke it. When the branch is red and the failure is not the change's, it opens one repair for the branch, as an issue the factory builds first.
- **Work left.** When the issue the item came from is still open after the landing, because the change only referred to it, plans the next change the plan or your rulings named, or asks you what happens to what remains.
- **Discoveries.** What the agents noticed along the way becomes new work.
- **Close.** A change you dropped is closed with your reason; one you sent back to shaping is closed too, its branch kept. A comment on the issue says what was decided and what has to happen first, and the item ends until it is ordered again. An item with nothing to change ends here too: its issue gets the evidence and is closed.
- **Order done.** When the last member of a work order is done, the order is reported: each member and how it ended. An issue the order came from gets the report and is closed; a PRD stays open for its verdict. Members that landed together on a branch of their own are proposed against the base branch as one change, which goes to the land gate.

## You

Answer what the factory asks. An answer is a decision: it starts what comes next and reaches that stage as already made.

## Checking a change to the factory

The pack keeps sets of past cases with known answers in `evals/`, and the results of earlier runs as baselines. The `eval-review` workflow runs the review stage on stored builds and scores it against their key; `evals/README.md` says how to run each set.

---

The explainer this page grew from was written by Cole Medin for the factory's first Console view.
