<p align="center">
  <img src="assets/banner.jpg" alt="Archon Software Factory: work items move along a line of stations from intake to merged" width="100%" />
</p>

<h1 align="center">Archon Software Factory</h1>

<p align="center">
  Issues in, merged pull requests out.<br/>
  A software factory you run on your own machine, built on <a href="https://github.com/coleam00/Archon">Archon</a>.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
  <a href="https://github.com/coleam00/Archon/releases"><img src="https://img.shields.io/badge/Archon-0.21.0%2B-blue" alt="Archon 0.21.0+" /></a>
  <a href="https://archon.diy/docs/"><img src="https://img.shields.io/badge/docs-archon.diy-blue" alt="Docs" /></a>
</p>

You hand it an issue, a PRD or a work order. It decides whether the work is worth building, plans it, builds it, checks it, and brings you a pull request that is ready to merge. It asks you when a decision is yours.

The **operator** is whoever runs the factory: you, or more often your coding agent. This page is for both.

## Is it for you

It fits a project that:

- is on GitHub, with CI that runs on pull requests. Without CI you name one command that proves a change.
- has a written idea of what good work is: an `AGENTS.md` or `CLAUDE.md`, and tests that catch a wrong change. The factory holds changes to what the project says, so a project that says little gets more questions.
- has work that can be described. The factory builds from the issue as it was ordered.

Know before you start:

- **It spends your agent accounts.** One item takes about a dozen agent steps, and more each time a check sends it back. There is no shorter path for small work.
- **It runs on your machine, as you.** Agents run commands and the project's tests with what your user can reach (`archon docs reference/security`). An order takes in the issue and its comments, whoever wrote them.
- **It asks before every merge** until you switch that off. It builds only what you order, and fixes for a landing branch that broke. What its agents notice on the way it files as issues.

You need [Archon](https://github.com/coleam00/Archon) 0.21.0 or newer, a coding agent (Claude Code, Codex or Pi) and the GitHub CLI, signed in.

`archon docs <page>` prints a page of Archon's own documentation. An Archon that does not know the command has the same subjects at [archon.diy/docs](https://archon.diy/docs/).

## Set it up with your coding agent

Open your project in your agent and ask:

```text
Set up https://github.com/dynamous-community/archon-software-factory for this project.
```

**If you are that agent,** follow [Guided setup](#guided-setup). Doing it by hand? The same steps work.

Taking the Dynamous AI Software Factory course? Start from the [course kit](https://github.com/dynamous-community/factory-bootcamp-kit) (members only). It ends in this same setup.

## How it works

<p align="center">
  <img src="assets/how-it-works.png" alt="The factory map: work comes in as a work order, an issue or something agents found; it goes through triage, link, plan, build and checks inside the factory, which runs on Archon; checks can send it back to the builder or back to planning; you answer what it asks; a ready change with green CI is merged after you answer land; what the checks notice becomes new work" width="100%" />
</p>

Each piece of work is an **item**, and each step is a **stage**: one Archon run that ends with an outcome. **Bindings** are the rules that start the next stage when one ends.

- **Triage** decides whether the item is worth building. **Link** holds it while it waits for other work. **Plan** writes down how to build it. **Build** makes the change in a checkout of its own.
- **Checks** review the change, judge its tests and try what a user sees. A problem goes back to the same builder, or to plan when the approach is wrong.
- **The land gate** asks you whether a ready change may merge. After the merge the factory checks the branch, and starts a fix when the change broke it.

[How the factory works](how-it-works.md) describes every stage.

## Guided setup

**Rules for the agent.** The person may be new to Archon. Before each step, say in a sentence or two what it is for and what it changes on their machine or in their repository. Ask one decision at a time, with the options, what each costs and what you recommend. Do not choose for them, also not by taking a default in silence. Run the commands yourself and check that each worked. When one needs something you cannot do, such as a password, give them the exact command and wait.

0. **Check the project.** `gh auth status` is signed in (if not, they run `gh auth login`). `git remote -v` names `github.com`. CI runs on pull requests; if there is none, step 9 asks for a command instead.
1. **Archon.** `archon --version` prints 0.21.0 or newer. If Archon is missing, offer the ways to [install it](https://archon.diy/getting-started/installation/) and let them pick; the install script is the usual one. Ask step 2's question first, because the script can install the providers too: `curl -fsSL https://archon.diy/install | bash -s -- --providers claude,codex`.
2. **Providers.** A provider connects Archon to an agent they already use: `claude`, `codex` or `pi`. Ask which they use and which is the default. Then `archon provider add <ids>` (a source install has them built in) and `archon ai default <id>`. They sign in with the agent's own CLI. `archon doctor` must pass before you go on.
3. **Models (optional).** Each job in the factory can run on a model they choose. Show the jobs in plain words and what you recommend from the providers they have. [`recommended.yaml`](.pack/models/recommended.yaml) is what the maintainers run, with reasons; it uses Claude Code and Codex. [`claude-only.yaml`](.pack/models/claude-only.yaml) needs only Claude Code. Copy the file they pick to `~/.archon/bindings/<owner>/<name>/models.yaml` and use the copy in step 7, because an update replaces the pack's own. Without a file, every job runs on Archon's `large`, `medium` or `small` model.
4. **A fresh checkout.** Every change is built in a new checkout. Find out what it needs before the project's full check can run: packages, optional dependencies, tools. A test that skips itself because something is missing looks like a pass. Put the commands under `worktree.postCreate` in the project's `.archon/config.yaml` ([worktrees](https://archon.diy/guides/worktrees/)), and try them in a fresh clone. Then say how many runs may go at once, and change it only if they want to ([settings](docs/settings.md#how-many-items-run-at-once)).
5. **Forge access.** The GitHub plugin is how the factory reads issues and opens, checks and merges pull requests. A source install has it built in.

   ```bash
   archon plugin add coleam00/Archon/plugins/forge-github
   ```

   Save this as `forge-check.json`, outside the repository, and run `archon forge check --data-file forge-check.json`. It exits 0, or names the reason and the remedy.

   ```json
   {
     "repo": { "host": "github.com", "path": "<owner>/<name>" },
     "operations": [
       "actor.self", "workitem.view", "workitem.comments", "workitem.comment.upsert", "workitem.create", "workitem.close",
       "workitem.assignee.add", "workitem.label.add", "workitem.label.remove", "workitem.label.added",
       "pr.view", "pr.head", "pr.reviews", "pr.threads", "pr.review.submit", "pr.merge-state", "pr.merge", "pr.close",
       "checks.state", "checks.logs", "checks.commit", "attachment.put"
     ]
   }
   ```

   It does not prove that the login may write. Tell them which GitHub account the factory acts as: `gh auth status` shows it.
6. **The pack.**

   ```bash
   archon plugin add dynamous-community/archon-software-factory
   archon project add --path <the project's checkout>
   ```

   In settings and `archon pack` commands its name has a dot: `dynamous-community.archon-software-factory`.
7. **Bindings.** Explain them: with them, an ordered item goes from stage to stage by itself and comes to them only with a question. Without them, an order runs one stage and stops. Ask who may start work by adding a label, since each label spends this machine's accounts. The usual answer is only their own login (`gh api user --jq .login`). In the project's checkout:

   ```bash
   archon pack bindings dynamous-community.archon-software-factory --repo github.com/<owner>/<name> --labellers <login> --config <the models file> --apply
   archon trigger check
   ```

   Leave `--config` out if they chose no models. **Without `--labellers`, anyone who can label in the repository can start work here.** The command prints each value it filled in, and the folder of the files it wrote: they name this machine's paths, so keep them out of the repository. It reads the base branch from the remote; for a checkout without one, set `worktree.baseBranch` in `.archon/config.yaml`. `trigger check` must exit 0, because one broken rule can refuse starts on the whole install. `archon validate workflows` prints `[stops]` warnings for this pack; they are expected.
8. **Skills.** They teach an agent to run Archon and this factory. Recommend installing them for the user, so that every session has them:

   ```bash
   archon skill add ~
   archon skill add --pack dynamous-community/archon-software-factory ~
   ```

   Without `~` they go into the project, to commit or to ignore.
9. **Settings and policies.** A policy is a short document in the repository that tells a stage what this project expects. None is needed to start, and they are easiest to write once the factory has asked a few questions. Ask, one at a time:
   - Which documents should it follow, such as a review checklist, testing rules or an architecture document? Point a policy at each.
   - What must send a change back? What harm cannot be undone here, which text or code do other agents act on or copy, and which promises to users matter most? A few lines make a review policy.
   - Who answers the factory's questions: which may an agent answer alone, and which always go to whom? That is the attend policy.
   - May it merge some changes without asking? Recommend no for now. Each ask says what a land policy would have done, so they can compare before they switch it on.
   - Should each piece of a large item become a GitHub issue? Yes is the default.
   - Only without CI: which command proves that a change works (`validate_command`)?

   Write the answers to the [settings file](#policy-files-and-project-settings). It counts once it has landed on the base branch, so it goes in by pull request.
10. **CI waits.** While CI runs, the factory stops its agent and waits. Something on this machine must read GitHub to see CI finish, or the item waits until someone starts it again. Recommend the wake timer, one background job for the install:

    ```bash
    archon workflow wake schedule install
    ```

    Mention [label intake](#label-intake) and [draining the backlog](docs/settings.md#drain-the-backlog); set them up only if asked.
11. **First order.** Offer to order a small issue ([below](#order-an-item)). End with a summary: what was installed and where, what changed in the repository, and what they do next.

## Order an item

```bash
archon item order --url https://github.com/<owner>/<name>/issues/123
archon workflow runs --item issue-123      # where it is, run in the project's checkout
```

Hand over large work whole: the factory decides whether to cut a PRD or an epic into pieces, and keeps them connected. Add `--input text="..."` for what the issue does not say, and `--priority` to put it first. Editing the issue afterwards does not change the item; say it in an answer.

Work that is in no tracker, and several items at once, go in as a file:

```json
{ "key": "export-csv", "text": "What to build, and how to tell it works." }
```

```bash
archon trigger fire --binding ~/.archon/bindings/<owner>/<name>/<file>-order-<digest>.json --inputs order.json
```

The bindings command printed that file's path. [Orders](docs/orders.md) has the other fields, several items in one order, and work that lands together on its own branch.

<a name="label-intake"></a><a name="label-intake-a-label-is-a-work-order"></a>
**Label intake.** With the wake timer or `archon serve` running, adding the label `factory` to an issue orders it. The label `factory-review` on a pull request reviews it and changes nothing in it; when the review has no objection, you are asked whether it may land ([pull requests from outside](docs/landing.md#pull-requests-from-outside)). Only logins named by `--labellers` count, and labels that were there before the first read start nothing. `archon event list` shows when labels were last read. More: `archon docs guides/event-sources`.

## Answer what it asks

```bash
archon workflow attention            # what needs someone; --watch keeps it open
archon workflow answer --ref <ask ref> --choose <option> --text "why"
```

The option decides what starts. The next agent reads your words as a decision already made. When a run left several asks, answer them all. To keep an item waiting, leave its ask open.

| Option | What happens |
|---|---|
| `land` | The change merges, if it still merges and its checks are green. You can add a condition: "once the Windows run is green" |
| `send-back` | The same builder gets your answer, and the checks look again |
| `one-more-round` | The builder fixes what was returned. After that only a real defect sends it back, and then you are asked again |
| `take-as-is` | It goes on to the next stage as it is |
| `replan` | Planning starts again, then the build |
| `build`, `split` | After triage: build it as it stands, or cut it into pieces |
| `wait`, `start-anyway` | For an item that waits for another: keep waiting, or plan it now |
| `fix`, `dismiss` | After a merge: order the fix the check proposes, or leave it |
| `continue`, `leave` | The issue is still open after its change landed: plan what remains, or leave it |
| `reshape` | The pull request is closed and its branch kept. The issue says what to settle first, and the item ends |
| `drop` | The pull request is closed and the item ends, with your reason on the issue. The issue stays open |

Each ask offers only the options that fit it. `--choose other --text "..."` answers in your own words, except on a pull request from outside. Plan and split write their own options.

The factory keeps one report on the pull request: the rounds, what each line of the item was proven by, and what is left to change. In a browser, `archon serve` shows the same asks. If you passed `--host` to `archon pack bindings`, start it with `ARCHON_TRIGGER_HOST=<that host>`, or your answer is recorded and nothing starts.

To stop new work without cancelling any, `archon hold set --install`; `archon hold withdraw --install` starts what was kept. It holds every project on the install, and a stage that already runs may still land a change.

## Policy files and project settings

Everything has a working default. The project's choices are in `.archon/packs/dynamous-community.archon-software-factory.yaml`:

```yaml
settings:
  review_policy: .archon/factory/policy/review.md
  land_policy: .archon/factory/policy/land.md
```

A stage reads the pack's default in [`policy/`](policy/) first and then the project's file, and the project's line wins. Create a file before you name it: a missing one refuses the run, and so does an unknown key. `archon validate workflows` finds both. How the file is read: `archon docs guides/workflow-packs#settings`.

| Policy | What it says |
|---|---|
| `triage_policy` | What is worth building |
| `plan_policy`, `build_policy` | What a design, and the code of a change, are held to |
| `split_policy` | When an item is cut, and how |
| `review_policy` | What must send a change back. The default asks three questions: can it do harm that cannot be undone, will an agent act on it or copy it and go wrong, does it break what the item promised |
| `send_back` | What is worth another round, in one or two sentences of your own. The default sends back what gives somebody a wrong result, breaks a promise of the item or decides one rule in two places; the rest stays on the report as a note. `""` sends back every finding |
| `test_policy` | Which tests a change needs |
| `product_policy` | What the product is for and how it should feel |
| `host_policy` | How to read CI and reviews, and which changes need the full test run |
| `land_policy` | Which changes may merge without an ask, which paths they must not touch, how to merge, which command must pass on the tree that would land, and which checks must pass on the branch afterwards |
| `discoveries_policy` | What to file from what agents notice |
| `drain_policy`, `admit_policy` | What a backlog drain should take, and what it may order without asking |
| `attend_policy` | Which asks your agent may answer. Without one it brings you all of them |

Keep a `rulings.md` beside your policies, with questions you have already answered. Every stage reads it before it asks.

| Setting | Default | What it does |
|---|---|---|
| `land_gate` | `shadow` | `shadow` asks before every merge and says what the land policy would have done. `policy` merges what the land policy allows |
| `validate_command` | none | Proves a change when the project has no CI |
| `full_run_command`, `full_run_size` | none, `5` | Starts your [full test run](docs/landing.md#a-full-test-run-before-landing) before landing, for up to this many changes together |
| `member_issues` | `on` with a tracker | Files each piece of a split item as an issue |
| `in_work_label` | none | A label, which must exist, that an issue carries while its item is in work |
| `drain`, `drain_size` | `off`, `3` | Lets the factory [choose work from the backlog](docs/settings.md#drain-the-backlog), up to this many issues at a time |
| `shadows` | `off` | Runs judgments that are still being tried out: they record and do nothing, and cost agent runs |

[Settings in detail](docs/settings.md) covers models per role, how many items run at once, drains and shadows. [Archon's own policies](https://github.com/coleam00/Archon/tree/dev/.archon/factory/policy) are an example from a large project.

### Optional parts

None of these is needed, and each works when you turn it on or call it.

| You want | Where |
|---|---|
| Order by label, or switch a label rule off | [Label intake](#label-intake); `archon event remove` with the name `archon event list` shows |
| Labels and CI noticed at once, not at the next read | Webhooks: `archon docs guides/event-sources#receive-github-webhooks` |
| A review of someone else's pull request, and landing it | [Pull requests from outside](docs/landing.md#pull-requests-from-outside) |
| Your full tests before a change lands | [Full test run](docs/landing.md#a-full-test-run-before-landing) |
| An agent that decides the order finished changes land in | [Merge queue](docs/landing.md#the-merge-queue) |
| Work chosen from the backlog | [Drain](docs/settings.md#drain-the-backlog) |
| Several items in one order, one branch for them, or a PRD cut by hand | [Orders](docs/orders.md) |
| An urgent item first, also when it is already ordered | `archon item priority-set --project <project> --item <key>` |
| An item that waits for something you name | `archon docs guides/starts#hold-an-item-until-something-has-landed` |
| A model for each role, and a file of models for the factory only | [Models](docs/settings.md#models) |
| A second opinion on plans, recorded only | [Shadows](docs/settings.md#shadows) |
| Numbers, and news that asks nothing | [Metrics and notices](docs/settings.md#metrics-and-notices) |
| One stage started by hand | [Start a stage yourself](docs/orders.md#start-a-stage-yourself) |

## Troubleshooting and updates

<a name="when-nothing-starts"></a>

Start with `archon workflow attention` and `archon workflow runs --item <key>`, in the project's checkout. They say what an item waits for and print the commands that help. `archon docs getting-started/operate` explains each entry, and `archon docs guides/starts` why a start has not run. What is particular to the factory:

| You see | Do this |
|---|---|
| The item is `stopped` after `plan` | The planner gave up, and the entry says why. Settle that, end the item with `archon item end`, and order it again |
| The item is `stopped` after a split that ended `waiting` | Its pieces wait for a signal nobody watches. Start the split again when it has come |
| `overdue_wait` on checks | The wake timer is not running, the GitHub plugin is old, or a check waits for a maintainer's approval. Fix that and start the stage on the item again |
| A land run ended `held` | The landing branch is red. Only its repair lands until it is green ([a red landing branch](docs/landing.md#a-red-landing-branch)) |
| An outcome starts nothing | `archon trigger check`, then `archon pack graph dynamous-community.archon-software-factory`, which shows each rule and whether it is active here |

<a name="update-the-pack"></a>
### Update the pack

Do this after every update of Archon or the pack, once for each repository. The hold keeps a stage from ending while half of the rules are new.

1. `archon hold set --install`, then wait until `archon workflow status --all` shows no run of this pack. A run that ends during the update can lose its next start.
2. `archon plugin update dynamous-community/archon-software-factory`, and `archon plugin update coleam00/Archon/plugins/forge-github` (not on a source install).
3. Run the `archon pack bindings` command from setup step 7 again, **with every flag you used then**. A flag you leave out goes back to its default; only `--labellers` is remembered. To see the plan first, add `--dry-run --run-as <the runAsUserId that archon trigger whoami prints>`.
4. `archon trigger check` must exit 0.
5. Install the pack's skill again (setup step 8).
6. `archon hold withdraw --install`.

`archon docs getting-started/updating` says what happens to rules you removed or edited. An install from before 2026-11-26, or whose files an Archon before 0.19 wrote, has [one step more](docs/settings.md#older-installs).

## More

- [How the factory works](how-it-works.md): every stage, also shown in the Console.
- [Orders](docs/orders.md): several items, pieces, waiting, a shared branch.
- [From check to merge](docs/landing.md): rounds, the full test run, changes that fell behind, a red branch, pull requests from outside.
- [Settings in detail](docs/settings.md).
- [Changing this pack](CONTRIBUTING.md), and the [evals](evals/README.md) its prompts are measured with.

[MIT](LICENSE)
