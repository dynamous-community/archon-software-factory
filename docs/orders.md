# Orders

An order puts work on an item. This page is for work that is more than one issue and one change. Ordering a single issue is in the [README](../README.md#order-an-item).

## The order file

| Field | Meaning |
|---|---|
| `key` | The item's key. Required |
| `source` | The issue's URL. Its title, body and comments become the item |
| `text` | The work as text, added below what the source says. An order needs `source`, `text` or `items` |
| `land_on` | The branch the change lands on. Empty: the project's base branch |
| `part_of` | The key of the larger item this one is a piece of |
| `depends_on` | Keys of items that must land first, separated by commas. You never have to say it: the link stage finds what an item waits for |
| `items` | The members of an order of several items |

An order that names only a `key` orders that item again, from its own last order. An item that is still open, also one that stopped, has to be ended first (`archon item end`).

## Several items at once

```json
{
  "key": "wo-12",
  "land_on": "",
  "items": [
    { "key": "issue-41", "source": "https://github.com/<owner>/<name>/issues/41" },
    { "key": "issue-42", "source": "https://github.com/<owner>/<name>/issues/42", "depends_on": "issue-41" },
    { "key": "wo-12-docs", "text": "Work that is in no tracker." }
  ]
}
```

Each member becomes an item of its own, recorded as part of `wo-12`, and goes through triage like any other. Firing the same order again orders only the members that were not ordered before. `archon item get --project <owner>/<name> --item wo-12` names the members that keep the order open.

## Work that lands together on its own branch

Create the branch on the order's item, then fire the order with the same branch in `land_on`:

```bash
archon landing record --project <project> --item wo-12 --branch <branch> --from origin/<base branch>
```

The members land on that branch one at a time. When the last one is done, the branch is proposed against the base branch as one change, and the land gate asks about it. That also happens to a branch you meant to keep apart, such as a release branch: answer `drop`.

A single item can land on another branch in the same way. This last step, from a shared branch to the base branch, has not run on a real order yet. If that change goes back to a builder, the land stage stops with an ask that names both branches.

## When an order is done

An order is done when every member has landed, ended, or was itself cut into pieces that are done. The `order-done` stage then writes one report: what was ordered, how each member ended, and what is left open. Read it with `archon workflow get <run-id> --json`, under `result.value.report`. An issue the order came from gets the report and is closed, except a PRD, whose verdict comes from real use. The issue also stays open when pieces were kept for later or went back to shaping, and with `member_issues: off`.

The report is written once. A member you end by hand with `archon item end` starts nothing; when it was the last one, start the stage yourself:

```bash
archon workflow run --workflow dynamous-community/archon-software-factory:order-done --project <project> --item <order key>
```

## Pieces of a large item

Triage sends an item to the split stage when all of it is worth building but not as one change. [`policy/split.md`](../policy/split.md) says when something is cut and how. A piece becomes an item `<item key>-<piece>` and, with `member_issues` on, an issue that links back.

- A piece that depends on another waits for it and starts by itself.
- A piece that waits for a ruling leaves an ask on the item. Your answer starts the split again, which starts the piece.
- A piece that waits for a signal, such as a number from real use, starts only when you start the split again. Nothing watches the signal.
- When an issue cannot be filed, the piece is ordered as text and a notice says so.

To cut an item without triage, order it first and then start the stage:

```bash
archon workflow run --workflow dynamous-community/archon-software-factory:split --project <project> --item <key> --input-file item=<a file with the item's text>
```

## Items that wait

The link stage holds an item only when it cannot be built before another has landed. When that one lands, the item goes on by itself. When it ends without landing, you are asked: `wait`, `start-anyway` or `drop`.

The link stage also asks when what the item needs is not on its way in the factory: an issue nobody ordered, or someone else's pull request. To wait for one of those without an ask, set a hold: `archon docs guides/starts#hold-an-item-until-something-has-landed`.

Nobody tells a waiting item that the other one is stuck, such as on an ask nobody answers. It stays `waiting` until someone moves the other.

## Start a stage yourself

The rules start every stage. By hand is for an item whose next start was lost, or to skip what comes before. What a rule would have passed on, such as earlier findings, is not there, so resume a failed run instead when you can.

```bash
archon workflow run --workflow dynamous-community/archon-software-factory:stage-build --project <project> --item <key> --input-file item=<a file with the item's text>
```

`archon pack graph dynamous-community.archon-software-factory` lists the stages. When the run ends, the rules go on from there.
