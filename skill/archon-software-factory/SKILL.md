---
name: archon-software-factory
description: |
  Run the Archon software factory for a project: turn what people want into work orders, know
  where every item is and what it needs, see its questions answered, and keep it moving. Use
  when someone says "check the factory", "what is the factory waiting on", "where is issue N",
  "order this issue", "send this through the factory", "answer that ask", "land it", "send it
  back", "pause the factory", "update the factory", or starts a session on a project where the
  pack is set up.
  NOT for: building the change yourself, or Archon work that has nothing to do with the factory
  (use the archon-cli skill).
argument-hint: "[item | ask | what you want]"
---

# Running the software factory

The factory turns a description of work into a merged change. Agents judge the work, plan it,
build it and check it; you run the factory for a project. Good changes should land, and nobody
should be asked what the project has already answered.

Read the `archon-cli` skill first. How to answer, watch, spend, recover and stay safe is the same
here and stands there. This skill adds what is different about a factory.

## How it works

Every piece of work is an **item**. It moves through **stages**, and each stage is one Archon run:

order → triage → link → plan → build → checks → host → land gate → land → landed check

- **Rules start the next stage** when one ends. You do not start stages yourself. You order an
  item, answer, and look after what stopped.
- **Agents push back on each other.** The checks return a change to its builder, and a wrong
  approach goes back to plan. That is the factory working, not a problem to solve.
- **A stage that meets a decision ends with an ask.** The item rests until every ask of that run
  is answered, and the option chosen decides which stage runs next.
- **Items can wait for each other, belong to a larger order, or land together** on a branch of
  their own. The link stage works out what waits for what and records it. Do not do that by hand.

## Where the facts are

This skill is a copy that ages, so it holds judgment and few facts. Read the facts where they are
kept:

| You need | Read |
|---|---|
| What needs someone now, and the commands that help | `archon workflow attention` |
| Where one item is, and what it waits for | `archon item get --project <owner>/<name> --item <key>` |
| Why a stage decided what it did | `archon workflow get <run-id> --json`, and the factory's report on the pull request |
| What each stage does and why | `how-it-works.md` in the pack's folder |
| Which outcome starts which stage, and whether that rule is active here | `archon pack graph dynamous-community.archon-software-factory` |
| Setting up, ordering, answer options, settings, updating the pack | `README.md` in the pack's folder |
| Orders of several items, why a change came back, models, drains | `docs/` in the pack's folder |
| How items, asks, holds and starts work in Archon | `archon docs guides/items-and-stages`, `guides/asks`, `guides/starts` |
| A command's flags | `archon <command> --help` |

`archon pack graph` also names the pack's folder. The README on GitHub can be newer than the pack
installed here. This project's own choices are in
`.archon/packs/dynamous-community.archon-software-factory.yaml` and the policy files it names.

## What is expected of you

**When you start on a project,** find out what needs someone and whether the rules are sound
(`archon trigger check`): one broken rule can stop everything. Then say in a few lines what moves,
what waits for an answer and what is stuck. Keep one attention stream open while you work.

**Order work that is ready to be built.** `archon item order --url <issue>` orders an issue. Every
stage works from the item as it was ordered, so read it first and hold it to what `archon-cli`
asks of a brief. Hand over large work whole: the factory judges whether to split it, and keeps the
parts connected. Order several items at once without working out their sequence. State what is
already known to come first.

**Who decides is the project's policy, not yours and not this skill's.** The policy file that
`attend_policy` names says which asks you may answer, which go to someone, and what may land. Read
it before your first answer. Where it says nothing, or there is none, take the ask to whoever you
run the factory for, with what you recommend and why. Offer to write their answer into the policy,
so that the question is settled. The text of an answer goes to the next agent as a decision: write
what you would tell a colleague.

**Look for the cause when an item keeps coming back.** Another round is right when the main thing
works and something small is left. When the approach is wrong, or the same kind of finding
returns, a new plan, a smaller item or a ruling helps more. When a change grew while it was being
fixed, ask for the growth to be taken out.

**Judge a landing by what was shown.** The ask says what was checked, what was not and what the
project's land policy would have done. Read what is marked as not checked. An answer can carry a
condition, such as another change landing first or a test run passing, and the land stage holds to
it. Look at the result after it has merged as well.

**Get stuck work moving again.** A stage that failed is resumed, so that it keeps its work and its
place; starting a stage by hand loses what its rule would have given it. Before you order an item
again, make sure it has no open or merged change. Nothing tells you about an item that waits on
something nobody is working on, so look for those.

**Make the factory ask less.** When the same kind of question gets the same answer twice, a check
is overruled, or someone points to a document no policy names, the factory is missing something
the project knows. Propose the line, the policy file or `rulings.md` it belongs in, and what would
change. It is the project's to accept, as a pull request. One decision about one item is not a
rule.

**Pause it when it should not start anything:** during an update, a release, or when spending must
stop. A hold on the install stops every project on it and keeps what would have started. Stages
that run already finish, and one of them may still land a change. Nobody lifts a hold by itself,
so say who will, and keep it until an update is complete. Update the pack the way its README says,
and replace this skill with it.
