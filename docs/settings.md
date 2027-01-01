# Settings in detail

The list of settings is in the [README](../README.md#policy-files-and-project-settings).

## Models

No stage names a model. Each asks for a role, such as `@builder`, and falls back to a size when you define no alias for it. `archon docs getting-started/credentials#choose-models-tiers-and-aliases` says how to define one.

| Role | Does | Falls back to |
|---|---|---|
| `@planner` | Plans, and cuts items into pieces | `large` |
| `@builder` | Builds, and every fix | `large` |
| `@reviewer` | Reviews the change against the item | `large` |
| `@test-checker` | Judges the tests | `large` |
| `@product-reviewer` | Judges the change for the product's users | `large` |
| `@simplifier` | What a change could do without, in a review of someone else's pull request | `large` |
| `@verdict` | Merges the check reports into one verdict | `medium` |
| `@host` | Reads CI and reviews | `large` |
| `@land-gate` | Whether a change may merge without you | `large` |
| `@lander` | Lands | `medium` |
| `@judge` | Short judgments: triage, a drain's issues, the checks after a merge, used-up rounds, whether a full test run is needed | `medium` |
| `@link` | Whether an item can be built now | `medium` |
| `@manager` | What becomes new work, and what a drain takes | `large` |
| `@reporter` | The reports | `medium` |

Use your strongest model for `@planner` and `@builder`: a weaker one costs more in rounds than it saves. Run the checks on another provider than the builder if you can, so they do not share its blind spots. [`recommended.yaml`](../.pack/models/recommended.yaml) gives the reason for each model the maintainers use.

**Only for the factory.** A file passed as `--config` to `archon pack bindings` applies to the factory's runs and to nothing else on the install. An item keeps the file its last run started with, so an edit reaches new items only. `archon workflow config --project <project> --config <absolute path>` moves every open item to the file, and `--item <key>` one of them; what runs or is queued finishes as it was.

## Skills a project already has

The stages do not load the project's skills or plugins. To use one, write in the policy: "Build by the steps in `.claude/skills/tdd/SKILL.md`."

## How many items run at once

| Stage | Runs at once |
|---|---|
| Order, triage, link, plan, split, land gate, landed check, work-left check | 3 each |
| Build, check, host round (shared with catch-up), review of someone else's pull request | 5 each |
| Discoveries, close, order-done | 2 each |
| Land, full test run, backlog drain | 1 each |

Leave land and the full test run at 1: each change is tested against a branch that already has the one before. `archon capacity list` names the resources, and `archon capacity set --resource <name> --limit <n>` changes one. `concurrency.runs` in `~/.archon/config.yaml` limits the whole machine, which has no limit by default. See `archon docs reference/capacity`.

## Who has an issue

Ordering an issue assigns it: to whoever added the label, or, when you order it yourself, to the account the factory uses. A GitHub App cannot be assigned, so then nobody is. The assignee stays when the item ends. `in_work_label` adds a label as well, and removes it when the item ends. Nothing depends on either; when one cannot be set, a notice says so.

## Drain the backlog

A drain reads the open issues that were never ordered (the 300 updated last), judges up to 20 it has not judged before, and picks up to `drain_size` to take now.

| `drain` | What it does with its picks |
|---|---|
| `off` | Nothing runs, unless `shadows` is `on`, which runs it as `shadow` |
| `shadow` | Records them |
| `ask` | Asks you. `approve` orders them, `edit` takes your changes, `skip` does nothing |
| `auto` | Orders them, except those the admit policy reserves, which it asks about. Without an admit policy it asks about all of them. Not meant for a real project yet |

It closes an issue only on your answer. Start with `shadow`, and compare its picks with what you would have ordered.

Each drain needs a key of its own. Nothing starts one on a timer; run this by hand or from your own scheduler:

```bash
archon trigger fire --binding ~/.archon/bindings/<owner>/<name>/<file>-drain-<digest>.json --input key=drain-$(date +%Y-%m-%d)
```

## Shadows

A shadow is a new judgment that runs beside the factory and only records what it would have done, until it has been compared with what happened. `shadows: on` runs these:

- **Plan review** reads each plan beside the build and says what the checks will send back (`sf.plan_expected_returns`).
- **The backlog drain**, when `drain` is `off` and you fire it.

The land gate's verdict on your land policy is always recorded (`sf.landgate_would_land`), also without this setting. `archon metrics` reads the numbers.

## Metrics and notices

`archon metrics` shows what the factory counted, `archon metrics <name>` one number, and the Console shows the same.

| Metric | Counts |
|---|---|
| `sf.ended_ready` | Changes that reached the land gate |
| `sf.review_rounds`, `sf.round_findings`, `sf.round_notes` | Check rounds, and what they found |
| `sf.last_round_would_narrow` | Used-up rounds that one narrowed round would have settled |
| `sf.catchup_ready` | Changes that fell behind: 1 took the short way back, 0 the long way |
| `sf.landgate_would_land` | Changes the land policy would have landed without asking |
| `sf.landgate_ruling_carried`, `sf.landgate_resolution_reconciles` | Earlier `land` answers carried out again, and conflict resolutions judged for it |
| `sf.landgate_unchecked_commits` | Commits at the land gate that no check read |
| `sf.drain_proposed`, `sf.drain_picked`, `sf.drain_ordered`, `sf.drain_close_proposed` | What drains proposed, picked, ordered, and would close |
| `sf.plan_expected_returns` | What the plan review expects the checks to return |

News that needs no answer, such as the report of a finished order, is a notice: `archon workflow attention --watch --notices`.

**How hard an item is.** Triage's result has a `size`, from `xs` to `xl`; `l` and `xl` mean it crosses areas or changes something others depend on. The plan's result has `owners`: each fact the change touches, and every place that reads it. Read either with `archon workflow get <run-id> --json`.

## Older installs

- **`archon pack bindings --apply` refuses files that have no `pack` field.** An Archon before 0.19 wrote them. If you never edited them by hand, run it once more with `--force`, which replaces them.
- **The pack was `Wirasm/archon-software-factory` until 2026-11-26.** The old name keeps working. To move, at a moment when none of its runs or starts is open:
  1. `archon hold set --install`.
  2. `archon plugin remove Wirasm/archon-software-factory`, then `archon plugin add dynamous-community/archon-software-factory`.
  3. In the project, rename `.archon/packs/Wirasm.archon-software-factory.yaml` to `dynamous-community.archon-software-factory.yaml`, and land that.
  4. Delete the files in `~/.archon/triggers` whose names start with `Wirasm`, and remove the old event rules with `archon event remove`.
  5. Go on with the README's [update](../README.md#update-the-pack) from step 3, under the new name.
