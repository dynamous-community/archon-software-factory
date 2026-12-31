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

<p align="center">
  <a href="#set-it-up-with-your-coding-agent">Set it up with your agent</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#run-it-day-to-day">Day to day</a> ·
  <a href="#when-nothing-starts">Troubleshooting</a>
</p>

---

The Archon Software Factory is a workflow pack for Archon. You hand it work: an issue, a PRD, a work order. Hand it a PRD or an epic whole: it judges whether that is one change and cuts it into pieces itself. It triages the work, plans it, builds it, checks it and lands it as a merged pull request. It comes to you only when a decision is yours.

You run it with your coding agent next to you. Claude Code, Codex or Pi sets it up, orders work, and answers or brings you the factory's questions. Below, the **operator** is whoever runs the factory: you, or more often your coding agent. This README is written for both.

> [!IMPORTANT]
> **For agents.** When someone asks you to set up this factory, do not follow the Quick start. Follow [Guided setup](#guided-setup) and walk them through it step by step: one decision at a time, in plain words, with the options and your recommendation. Do not make their choices for them, and do not skip a choice because a default exists.

## Set it up with your coding agent

Open your project in Claude Code, Codex or Pi and ask:

```text
Set up https://github.com/dynamous-community/archon-software-factory for this project.
```

The agent reads this README and walks you through [Guided setup](#guided-setup).

> [!TIP]
> **Taking the Dynamous AI Software Factory course?** Use the [course kit](https://github.com/dynamous-community/factory-bootcamp-kit) (Dynamous members): it sets up your machine, gets your PRD ready with one skill and adds a starter stack, then runs this guided setup with you.

## How it works

<p align="center">
  <img src="assets/how-it-works.png" alt="The factory map: work comes in as a work order, an issue or something agents found; it goes through triage, link, plan, build and checks inside the factory, which runs on Archon; checks can send it back to the builder or back to planning; you answer what it asks; a ready change with green CI is merged after you answer land; what the checks notice becomes new work" width="100%" />
</p>

- **Work comes in** as a work order, or as something the factory's agents noticed.
- **Triage** decides whether it's worth building, **link** checks whether it waits on other work, **plan** writes down how to build it, and **build** makes the change in its own copy of your code.
- **Checks** review it, run the tests and play the app. When they find a problem, the change goes back to the builder, or back to planning when the plan was wrong.
- **You** answer what it asks: each ask comes with the facts, the options and a recommendation, and your answer starts what comes next.
- **A ready change** with green CI waits at the land gate. Answer `land` and the factory merges it. Anything unrelated the checks noticed becomes new work.

## Quick start

For a person setting it up by hand. (Setting it up with your coding agent is the easiest: follow [the instructions above](#set-it-up-with-your-coding-agent).) An agent follows [Guided setup](#guided-setup) instead.

You need [Archon](https://github.com/coleam00/Archon) 0.21.0 or newer, a coding agent (Claude Code, Codex or Pi), the GitHub CLI signed in, and a project on GitHub with CI.

1. **Install the pack and the forge plugin:**

   ```bash
   archon plugin add dynamous-community/archon-software-factory
   archon plugin add coleam00/Archon/plugins/forge-github
   ```

   Installed Archon from a release (Homebrew or the install script)? Add your agent's provider too: `archon provider add claude` (or `codex`, `pi`), then `archon ai default claude`. A source install has them built in.

2. **Hand the rest to your agent.** Open your project in your coding agent and paste the prompt from [Set it up with your coding agent](#set-it-up-with-your-coding-agent). It checks Archon and your forge, writes the factory's bindings for your repository and registers them.
3. **Order your first item** and watch it move: `archon workflow runs --item <key>`, or the Factory section of the Console (`archon serve`).

## Guided setup

<a name="guided-setup"></a>

These are the agent's instructions. The person you set up for may be new to Archon: explain each step in a sentence or two of plain words, what it is for and what it changes on their machine or in their repository, before you ask or act. Ask one decision at a time, each with the options, what each costs, and your recommendation. Run the commands yourself and check each one worked. When a command needs something you cannot do, such as a password for `sudo`, say so, give the person the exact command to run (in Claude Code they can type `! <command>`), and wait until they tell you it is done. Do not pick an option the person has not chosen, even when it is the default.

0. **Before you start.** Check three things with the person, and stop to fix any that fails before you go on:
   - The GitHub CLI is signed in: `gh auth status`. If it is not, the person runs `gh auth login`.
   - The project has a GitHub remote: `git remote -v` names `github.com`.
   - The project has CI that runs on pull requests, such as GitHub Actions in `.github/workflows/`. The factory reads a change's CI before it lands it. Without CI it can still work, and step 9 asks for the command that proves a change instead.
1. **Archon.** Run `archon --version`. When it is not found, read Archon's setup guide first, the `archon-cli` skill's [setup and config](https://github.com/coleam00/Archon/blob/main/.claude/skills/archon-cli/setup/setup-and-config.md), and present the install options from [archon.diy/getting-started/installation](https://archon.diy/getting-started/installation/):
   - **curl** (recommended). Call it curl when you present it; it downloads the release binary and installs it:

     ```bash
     curl -fsSL https://archon.diy/install | bash
     ```

     It installs into `/usr/local/bin` when it can write there, otherwise into `~/.local/bin` or `~/bin` when that folder is on the PATH, with no `sudo`, and says where it put it. When neither works it needs `sudo`; in your shell it then stops and prints two choices: the person runs the same command in their own terminal and types their password, or you install into a folder they own and add it to their PATH (`curl -fsSL https://archon.diy/install | INSTALL_DIR="$HOME/.local/bin" bash`). Offer both.

     Add the providers chosen in step 2 after `-s --`, exactly like this: `... | bash -s -- --providers claude,codex`, with the ids separated by commas. Without `-s --`, bash reads `--providers` as its own option and fails. Ask about providers before you show the command, or install them in step 2 with `archon provider add`.
   - **Homebrew**: `brew install coleam00/archon/archon`. Updates come with `brew upgrade`; providers are added by hand in step 2.
   - **From source**: for someone who works on Archon itself. It pairs with this pack's `dev` branch ([CONTRIBUTING.md](CONTRIBUTING.md)).
2. **Providers.** A provider connects Archon to an agent CLI the person already uses: `claude` (Claude Code), `codex` or `pi`. Ask which they use and which one should be the default, then `archon provider add <ids>` (the install script can do this with `--providers`) and `archon ai default <id>`. Archon runs each agent with that CLI's own login, so check the person is signed in: for Claude Code they run `claude` and type `/login`, for Codex `codex login`. `archon doctor` must pass. When the agent CLI for a chosen provider is missing, ask before installing it, and say what it installs and where. After installing one, run `archon doctor` again before you set any binary path: Archon finds the usual install locations itself, and a path set by hand only needs changing later.
3. **Models (optional).** Explain it without Archon's terms first: the factory has a dozen jobs (plan, build, review, test check, and so on), and each job can run on the model the person picks. Show a short table of job, what it does in one line, the model you recommend from the providers they chose, and why. Read [`.pack/models/recommended.yaml`](.pack/models/recommended.yaml), which is what the maintainers run, with the reason for each model, and adapt it: it uses Claude Code and Codex, and [`.pack/models/claude-only.yaml`](.pack/models/claude-only.yaml) needs only Claude Code, so a person without Codex does not need to install it. Say what they get if they skip this: every job runs on Archon's default model for its size (`large`, `medium` or `small`, which `archon doctor` shows), and they can set models later. Only then ask: the recommended setup, their own picks, or the defaults. To use a file, copy it to one of the person's own, for example `~/.archon/bindings/<repo-name>/models.yaml`, and give that copy to `--config` on the bindings in step 7: the installed pack's copy changes when the pack is updated. A file only the factory uses also keeps these models off the person's other Archon work.
4. **Archon settings.** Show what `archon doctor` reports for the install and explain the settings that change how the factory behaves on this machine: the default provider and tiers, and how many items may run at once ([How many items run at once](#how-many-items-run-at-once)). Change only what the person chooses.
5. **Forge access.** Every GitHub project needs this, not only label intake: the forge plugin is how the factory reads issues and opens, checks and merges pull requests. Install it and run the check in [step 2 of Set it up](#2-check-forge-access). The check names only where the credential came from, so run `gh auth status` and tell the person which GitHub account the factory will act as.
6. **The pack.** `archon plugin add dynamous-community/archon-software-factory`.
7. **Bindings.** Before you ask anything about them, tell the person in your own words what they do, at least this: *bindings are the rules that let the factory run by itself. Each one says "when this stage ends this way, start that stage", so once they are registered an issue you order goes from triage to plan, build, checks and the land gate on its own, and comes to you only with a question. Without them, an order runs one stage and stops.* Then follow [step 4 of Set it up](#4-write-the-bindings-for-your-repository-and-register-them): run the command in the project's checkout with only `--repo` and `--apply`. It chooses the machine's name, the Archon user, the checkout and a folder outside the repository by itself and prints each; tell the person what it chose in plain words rather than asking them to pick values they have never seen. Ask only whether this machine should have a fixed name, which matters when the bindings will be written again later, and who may start work by label, in plain words, for example: *adding the `factory` label to an issue orders it, and `factory-review` on a pull request starts a review, and both spend this machine's agent runs and accounts. Who should be able to start work that way?* The default is the person's own forge login (`gh api user --jq .login`); add others only when they name them. Pass the answer as `--labellers <login,...>`: the label bindings then start only for those logins. Without `--labellers`, anyone who can label an issue or a pull request in the repository starts work on this machine.
8. **Skills.** Recommend installing both skills for the person's user, so every project and every new session has them, rather than into this repository:
   - `archon skill add ~` installs `archon-cli`, which teaches an agent Archon's own commands.
   - `archon skill add --pack dynamous-community/archon-software-factory ~` installs the factory's skill: where items are, what waits on the person, ordering and answering.

   Both write to `~/.claude/skills` and `~/.agents/skills`. Installing into the repository instead (`archon skill add`, run in the project) means committing the folders or ignoring them.
9. **Project settings and policies.** Before you ask anything, tell the person in your own words what policies are, at least this: *a policy is a short document in the repository that tells one stage of the factory what your project expects, for example what a review must check, which tests a change needs, or which changes may merge without asking you. Every stage already follows the project's agent guidance (`AGENTS.md` or `CLAUDE.md`) and the pack's short defaults; a policy adds your own rules where those are not enough, and a `rulings.md` file records questions you have already answered so the factory stops asking them.* Then explain the [settings file](#policy-files-and-project-settings) that names the policies. Ask whether the project has internal documents the factory should follow, such as a review checklist, testing rules, a design or architecture document, or a list of decisions already made, and offer to point a policy at each one. Then ask what should send a change back to its builder in this project, with the three questions of the pack's review policy: what harm here cannot be undone (data, money, access), which text and code other agents act on or copy, and which promises to users matter most. When their answers add to the default, write them as a few lines in a review policy. Ask for the command that proves a change works (`validate_command`) only when the project has no CI: the land stage runs it then on the tree that would land, and with neither nothing lands. A project with CI does not need it. Ask once whether split pieces should become GitHub issues, in plain words, for example: *when you order something large, such as a PRD or an epic, the factory cuts it into pieces and builds each one. Should each piece also become a GitHub issue, linked to the issue you ordered, so you get a backlog you can read and each pull request closes its piece's issue? Yes is the default, because the project has a tracker; no keeps the pieces inside Archon only, and you follow them with `archon workflow runs`.* Write `member_issues` (`on` or `off`) to the settings file only when they choose differently from the default (`off` here, or `on` for a project whose repository has no tracker). The file must be committed and pushed to take effect, so it goes in through a pull request. Say that none of this is needed to start: policies are easiest to write once the factory has asked a few questions, and the skill suggests them as you go. Then ask once about landing, in plain words, for example: *every ready change waits for you before it merges. The factory can instead merge the ones your land policy allows by itself, such as small changes with green checks that touch nothing you protect. We recommend starting with that off: the factory still judges every change against the policy and tells you, in each ask, what it would have done, so you can see whether you agree before you let it act. Turning it on later is one line, `land_gate: policy`, and turning it off again is the same line.* Leave `land_gate` unset unless they choose to turn it on now, and explain shadows in plain words, for example: *a shadow runs a new judgment or workflow beside the factory without letting it act: it records what it would have done, so you can compare that with what really happened before you turn it on. The pack ships a few, which we use to test behaviour before wiring it. Turn `shadows: on` if you want to test new edges or workflows before you build or extend your factory; they cost agent runs, so the default is off.* Leave `shadows` off unless they choose it; turning it on needs a land policy, because with none the gate asks every time. When they want one, offer to write the land policy with them: which checks must be green, how large a change may be, and which paths it must not touch.
10. **CI waits, then optional extras.** Set up [CI waits](#ci-waits) with the [wake timer](#the-wake-timer) for a project with CI, and say why in plain words: *when CI is still running, the factory stops the agent and waits for it; something on this machine has to read GitHub to know CI finished, and without it the item waits until you start it again.* Then mention [label intake](#label-intake-a-label-is-a-work-order) (a label on an issue orders it) [the wake timer](#the-wake-timer) and [draining the backlog](#drain-the-backlog), and set them up only when asked. For the drain, recommend `drain: shadow` first, so its lists can be read against what the person would have ordered. Archon carries the GitHub plugin that watches for the label, so there is nothing to install.
11. **First order.** Explain what ordering does and how to watch it ([step 5](#5-order-an-item)), and offer to order a small issue to try it. Finish with a short summary in plain words: what was installed and where, what was changed in the repository, and what the person does next.

The numbered steps below are the reference the guided setup draws on. A person can follow them by hand too.

## Set it up

Do the six steps in order. Each command is one line, so it runs the same in a POSIX shell and in PowerShell. Text in `<angle brackets>` is yours to fill in.

On Windows, Archon recommends WSL2 for git worktrees and shell steps ([Archon on Windows](https://archon.diy/deployment/windows/)). Inside WSL2, follow the Linux notes below.

<details>
<summary><b>1. Check that Archon is installed</b></summary>
<a name="1-check-that-archon-is-installed"></a>

```bash
archon --version
```

- **It prints a version.** It must be 0.21.0 or newer; if it is older, [update Archon](https://archon.diy/getting-started/updating/).
- **The command is not found.** Archon is a prerequisite and this pack never installs it. If you are an agent, present the install options as [Guided setup](#guided-setup) step 1 says and let the person choose before installing anything. The install instructions for macOS, Linux and Windows are at [archon.diy/getting-started/installation](https://archon.diy/getting-started/installation/).

Then check that Archon can run an agent:

```bash
archon doctor
```

It must pass before you order anything. On a new install it fails until a default provider is set: `archon ai default <provider>` (for example `claude`). Without one, an order is taken but the next stage is refused, and `archon workflow runs --item <key>` does not say why; `archon trigger list` shows the refusal.

When `doctor` reports a login it cannot use, log in again in the agent's own CLI (for Claude Code, run `claude` and type `/login`; for Codex, `codex login`) and run `doctor` once more. A subscription you connected through Archon itself is renewed with `archon ai login anthropic` (or `openai`).

You also need a git checkout of your project. Archon must keep its state in its database, which it does unless its config sets `store: files`.

</details>

<details>
<summary><b>2. Check forge access</b></summary>
<a name="2-check-forge-access"></a>

The pack reads and writes issues and pull requests through Archon's forge plugin for the project's host. For GitHub, install the plugin (a source checkout of Archon already runs it from source):

```bash
archon plugin add coleam00/Archon/plugins/forge-github
```

Keep the plugin as new as Archon: `archon plugin update <id>`, with the id `archon plugin list` shows. The build stage records the pull request it opened on the item, and when a run on the item ends the engine reads the forge and records the merge and its landing branch, however the change was merged: by the land stage, by hand, or with `gh pr merge` (`archon workflow runs --item <key>` shows both). It needs a plugin that reports a pull request's merge commit; update it if the merge is not recorded.

Then check the plugin and its credential for what the pack's stages call. Save this as `forge-check.json`:

```json
{
  "repo": { "host": "github.com", "path": "<owner>/<name>" },
  "operations": [
    "actor.self", "workitem.view", "workitem.comments", "workitem.comment.upsert", "workitem.create", "workitem.close",
    "workitem.assignee.add", "workitem.label.add", "workitem.label.remove",
    "pr.view", "pr.head", "pr.reviews", "pr.threads", "pr.review.submit", "pr.merge-state", "pr.merge", "pr.close",
    "checks.state", "checks.logs", "checks.commit", "attachment.put"
  ]
}
```

```bash
archon forge check --data-file forge-check.json --json
```

It exits 0 and names the credential source it found, or exits 1 with the reason and, when you can fix it, a remedy. It does not name the GitHub login; `gh auth status` does. [Label intake](#label-intake-a-label-is-a-work-order) also needs `workitem.label.added`; add it to the list when you set that up.

</details>

<details>
<summary><b>3. Install the pack</b></summary>
<a name="3-install-the-pack"></a>

```bash
archon plugin add dynamous-community/archon-software-factory
```

`archon plugin list` shows it as `dynamous-community/archon-software-factory`. In `archon pack bindings` and in the settings file name the pack is written with a dot, `dynamous-community.archon-software-factory`, and its workflows run as `dynamous-community/archon-software-factory:<stage>`, for example `dynamous-community/archon-software-factory:inspect`.

</details>

<details>
<summary><b>4. Write the bindings for your repository and register them</b></summary>
<a name="4-write-the-bindings-for-your-repository-and-register-them"></a>

**What bindings are.** Bindings are the rules that let the factory run by itself: each one says "when this stage ends this way, start that stage". Once they are registered, an ordered item moves from triage through plan, build, the checks and the land gate on its own, and stops only to ask you something. Without them, an order runs one stage and nothing follows.

The pack declares these rules; a declaration starts nothing. This step writes them as files for one repository and one machine, and registers them with Archon.

Run this in the project's checkout:

```bash
archon pack bindings dynamous-community.archon-software-factory --repo github.com/<owner>/<name> --apply
```

`--apply` writes the files and registers them: the rules go into Archon's triggers directory (`~/.archon/triggers/`, or `triggers/` under `ARCHON_HOME`), where each is active at once. The command fills in the rest itself, printing each value it chose:

| Flag | Default | Give it when |
|---|---|---|
| `--repo` | Required: the repository the factory works on, as `<host>/<owner>/<name>`. | Always. |
| `--host` | `ARCHON_TRIGGER_HOST` when it is set, else this machine's host name. A name for the machine that runs the work. | You want a fixed name. A host name can change (a Mac's `.local` name on another network), so an install that writes its bindings more than once should pass the same `--host` every time. |
| `--run-as` | The Archon user `archon trigger whoami` prints. Runs act as this user. | Runs should act as another Archon user. |
| `--cwd` | The checkout you run it in, when one of its remotes is `--repo`. | You run it from somewhere else; it then refuses until you pass the checkout. |
| `--out` | `~/.archon/bindings/<owner>/<name>`, outside the repository. | You want the files elsewhere. Keep them out of the repository: they name this machine's paths. |
| `--labellers` | None: anyone who can label in the repository starts work with the [labels](#label-intake-a-label-is-a-work-order). | Always, when you set up label intake: the forge logins, separated by commas, that may start work by adding a label, usually only your own. |

The command needs the project's base branch, the branch changes land on. It reads it from the checkout's remote, so on a fresh setup check two things first:

- **The remote can be reached.** `git -C <path to the checkout> ls-remote origin HEAD` prints a line. A remote that exists but cannot be read (a typo, a private repository without credentials) fails the command with `repository not found`, and nothing is written.
- **Or the base branch is named.** For a checkout with no remote, or one you do not want read, name the branch in the project's `.archon/config.yaml`:

  ```yaml
  worktree:
    baseBranch: main
  ```

The command prints what it did in three parts:

- **Run-ended bindings** and **asks-settled bindings**: over a hundred rules. The apply registered them and prints how many it added; there is nothing more to do for these.
- **Order and fire-only bindings**: two files. The apply registers the order file (`...-order-<digest>.json`), and `archon item order` in step 5 finds it by the issue's repository. The drain file (`...-drain-<digest>.json`) stays unregistered; do not add it. You fire it when you [drain the backlog](#drain-the-backlog).
- **Event bindings**: nine files. `--apply` does not register them, and `archon trigger add` must not: it takes the file, and `archon trigger check` then fails. Each file's `binding` object goes into a sources file, which two setups below describe. `...-order-on-label-<digest>.json` and `...-inspect-on-label-<digest>.json` are for [label intake](#label-intake-a-label-is-a-work-order); leave them unless you set that up. `...-stage-host-after-checks-<digest>.json`, `...-catchup-after-checks-<digest>.json`, `...-full-run-after-full-run-<digest>.json`, `...-stage-host-after-full-run-<digest>.json`, `...-land-after-checks-<digest>.json`, `...-land-after-branch-green-<digest>.json` and `...-landed-after-checks-<digest>.json` are for [CI waits](#ci-waits), which a project with CI needs.

Then check everything that is registered:

```bash
archon trigger check
```

`archon validate workflows` lists a `[stops]` warning on many of the pack's workflows: an outcome that starts nothing on the item, such as `built`, leaves it stopped when no binding picks it up. The pack's bindings pick each one up, so the warnings are expected once the bindings are registered.

`archon trigger check` prints every binding as JSON and exits nonzero when one has a problem; a binding with a problem has a non-empty `problems` list, and exit 0 means there are none. Fix that before ordering anything: one invalid file in the triggers directory refuses item runs on the whole install.

To pass a [run config](#the-run-config-a-binding-launches-with) with your model aliases to every start, add `--config <file>` to the `pack bindings` command.

</details>

<details>
<summary><b>5. Order an item</b></summary>
<a name="5-order-an-item"></a>

Register the project once, from its checkout, then order an issue by its URL:

```bash
archon project add --path .
archon item order --url https://github.com/<owner>/<name>/issues/123
```

The item is `issue-123`, the same one the [`factory` label](#label-intake-a-label-is-a-work-order) makes. An item already in work is refused, and the refusal says what frees it. Add `--input <field>=<value>` for what the issue does not say: `text`, `land_on`, `part_of` or `depends_on`, as in the table below. `--priority` puts it first.

For work that lives in no tracker, or [several items at once](#order-several-items-at-once), fire a work order: a small JSON file. `key` and one of `source` or `text` are required.

```json
{
  "key": "issue-123",
  "source": "https://github.com/<owner>/<name>/issues/123",
  "text": "Anything you want to add to what the issue says.",
  "land_on": "",
  "part_of": ""
}
```

| Field | Meaning | Default |
|---|---|---|
| `key` | The item's key. Every run on the item is found by it. | Required. |
| `source` | A link to the item on the forge. Its title, body and comments become the item. | Empty: the work lives in no tracker. |
| `text` | The work as text. With a source, it is added below what the source says, as the operator's own words. | Empty. |
| `land_on` | The branch the change lands on. See [landing branch](#landing-branch-and-work-that-is-part-of-a-larger-item). | Empty: the project's base branch. |
| `part_of` | The key of the larger item this one is a piece of, when you already know it. The order records the link. | Empty: it stands alone. |
| `depends_on` | Keys of items that must land first, separated by commas, when you already know them. The link stage takes it as a fact, and the item [waits](#items-that-wait) until each has landed. You are never required to say it: the factory finds what an item depends on. | Empty. |
| `items` | For [an order of several items](#order-several-items-at-once): the members, each with its own `key`, a `source` or `text`, and optionally `depends_on`. | Empty: an order of one item. |

```bash
archon trigger fire --binding ~/.archon/bindings/<owner>/<name>/<the order file> --inputs order.json
```

Either command returns as soon as the order is taken; the stages that follow run in the background. The order becomes a work item, and the engine starts each next stage when the one before ends: triage, the split when triage calls for one, the link stage, plan, build, check and host rounds, the land gate, the land stage, the landed check, the work-left check and the discoveries drain. After the last member of a work order, the [order-done stage](#when-a-work-order-is-done) reports the order. An order that names only a `key` orders that item again from its own last order.

```bash
archon workflow runs --item issue-123
```

That shows where the item is: its runs with their outcomes, starts that wait, open asks and the answers given. Run it from the project's checkout. For a few seconds after a stage ends, the next one reads as admitted and not started; it starts by itself.

</details>

<details>
<summary><b>6. Answer what it asks, and read the report</b></summary>
<a name="6-answer-what-it-asks-and-read-the-report"></a>

A stage that needs a decision ends and leaves an ask with options and a recommendation.

```bash
archon workflow attention
archon workflow answer --ref <ask ref> --choose <option id> --text "why"
```

`archon workflow attention` lists the current project's asks, each with its ref (`ask:<id>`); add `--all` for the whole install.

The answer starts what comes next, and what you wrote reaches that run as a decision already made. Rule by answering: a run reads the item as it was ordered, so an edit or a comment on the issue after the order reaches no later stage. To keep an item waiting, leave its ask open and answer when you know. A stage that has no basis to choose leaves its ask without a recommendation and says in the recommendation's place why it cannot choose; it does not guess one.

Which options an ask offers depends on the stage that left it:

| Ask left by | Options |
|---|---|
| Triage | `build`, `split`, `drop`, `reshape`. An answer in your own words starts triage again with it. |
| Plan, split | The stage's own options, written for that question. An answer starts the same stage again with the answer. |
| Link | `wait`, `start-anyway`, `drop`. An answer starts the link stage again, which carries it out. |
| Build | `send-back`, `replan`, `take-as-is`, `drop`, `reshape`. |
| Check, host | `send-back`, `one-more-round`, `replan`, `take-as-is`, `drop`, `reshape`. |
| Land gate, land | `land`, `send-back`, `drop`, `reshape`. |
| Landed (the check after a merge) | `fix`, `dismiss`. |

Except for plan and split, a stage's options are declared in its workflow (`returns.options`), with what each does and costs, so every ask of the stage offers the same set and `archon workflow attention --json` shows it. On those asks the choices the question is about are in its context: pick the route, and say in your answer which choice you want. Every ask can also be answered in your own words (`--choose other --text "..."`); on a delivery or landing ask that goes to the builder, like `send-back`.

| Option | What starts |
|---|---|
| `send-back` | The builder, in the checkout it left, with your answer. Then the checks look at the change again. (After a build that was itself a host fix, the host round looks at it.) |
| `one-more-round` | The builder, with what was returned, and then one more round: after a check ask the checks run again; after a host ask the change goes straight back to the host round. That round returns the change only for a real defect, and then asks you again; anything smaller is left for follow-up work and the change goes on. |
| `build` | On a triage ask: the link stage, then plan. The item is built as it stands. |
| `split` | On a triage ask: the split stage, which cuts the item into members. |
| `replan` | Plan, then delivery. |
| `fix` | On an ask of the check after a merge: the check runs again and orders its work order as a new item, `<key>-fix-<n>`, linked to the landed one. `dismiss` leaves it. |
| `continue` | On an ask of the work-left check: plan, on the same item, with what remains of its open issue and your answer, then delivery. `leave` changes nothing and the issue stays open. |
| `take-as-is` | After a build ask: the checks, on the change as it is. After a check ask: the host round. After a host ask: the land gate. |
| `land` | The land stage, which merges the change when it still merges, its checks are green and the tree it would land passes the land policy's combined-tree check. |
| `drop` | The close step: the change is closed without merging, with your answer written on it. A comment on the issue says what was decided and why, and the item ends. The issue stays open. On a link ask there is no change yet: the link stage writes the comment and ends `dropped`. A plan's ask has options the planner wrote, so no fixed one starts the close step: say in your answer that the item is to be dropped, and the plan stage writes the comment and ends `dropped`, which ends the item. |
| `wait` | The link stage, which ends `waiting` again. The item goes on when what it waits on lands. |
| `start-anyway` | The link stage, which ends the item's links to what it waited on and ends `place`, so plan starts. On an ask about two items that overlap, the item is planned as it is. |
| `reshape` | The close step: the change is closed without merging, its branch kept, with your answer written on it. A comment on the issue says what was decided, why, and what has to happen before work starts again, and the item ends. The issue stays open. Shape it and order it again; the next build starts a new change. |

When a run left several asks, answer all of them: the next stage starts when the last one is answered. A build, check, host or land run leaves one ask that lists all its questions, because a set whose answers chose different options starts nothing; choose one option and answer each question in your words. `archon workflow answer` says when a settlement starts nothing.

Delivery keeps one report on the pull request and replaces it after every round: the rounds, what is still to change, what the item asks for and how each was checked, and how the run ended. Findings that name a file and a line are also posted on those lines as one review per round.

</details>

## Run it day to day

Four things to know:

- **Where to look.** `archon workflow attention` lists everything that waits on you: an ask to answer, an item that stopped, a run whose owner is gone. `archon workflow attention --watch` keeps the list open and prints each new one as it comes. When it is empty, nothing waits on you. The web UI (`archon serve`) shows the same and can answer asks; it is optional, and nothing starts it for you. To answer from the web UI, start it with the host your bindings name: `ARCHON_TRIGGER_HOST=<host> archon serve`, where `<host>` is the `--host` you gave `archon pack bindings`, or the host name it printed when it chose one. Without it the answer is recorded but the next stage does not start until you run `archon trigger drain --host <host>`.
- **Bindings** are the rules that start the next stage when a run ends or an ask is answered. The pack declares them; step 4 writes them for your repository and registers them. Two of the files it writes are not rules but ways in: the order file (`archon item order`) and the label file.
- **The label is optional.** With [label intake](#label-intake-a-label-is-a-work-order) set up, adding the label `factory` to an issue orders it.
- **Every stage ends in something you can see.** A stage that will not go on by itself (triage judging that an item should be shaped, closed or parked, a check that used up its rounds) leaves an ask in attention with its reason and its options. Answering it starts what you chose.

| You want to | Run |
|---|---|
| See what waits on you | `archon workflow attention` (add `--watch` to keep it open) |
| Answer an ask | `archon workflow answer --ref <ask ref> --choose <option> --text "why"` |
| See where an item is | `archon workflow runs --item <key>` |
| Order an item | `archon item order --url <issue URL>` |
| Put an urgent item or work order first | `archon item priority-set --project <project> --item <key>` (`archon item priority-withdraw` with the same flags takes it back) |
| Watch it in a browser | `ARCHON_TRIGGER_HOST=<host> archon serve`, then the Factory section of the Console |
| Stop new work for a while | `archon hold set`, then `archon hold withdraw` |

**Merging.** The land gate asks before every merge unless the project sets `land_gate: policy`. Nothing enters on its own. See [what is not there yet](#what-is-not-there-yet).

<details>
<summary><b>Install the skill</b> <sub>lets your agent run the factory with you</sub></summary>
<a name="install-the-skill"></a>

The pack ships a skill at [`skill/archon-software-factory/`](skill/archon-software-factory/SKILL.md) that teaches a coding agent to operate the factory: where every item is, what waits on an operator, ordering, answering asks, pausing, and what to check when a session starts. It builds on Archon's own `archon-cli` skill, which teaches Archon's commands. Install both for your user, after the pack itself is installed:

```bash
archon skill add ~
archon skill add --pack dynamous-community/archon-software-factory ~
```

They are copied into `~/.claude/skills/` and `~/.agents/skills/`; Claude Code reads the first, Codex and Pi the second. An agent that reads neither folder needs the skills copied to wherever it looks for skills. Run both again after an Archon or pack update: each replaces its folders whole.

To keep them with one project instead, run the same commands in the project without `~`. They are then new files in the repository: commit them, or add `.claude/skills/` and `.agents/skills/` to `.gitignore`.

</details>

<details>
<summary><b>Pause everything</b></summary>
<a name="pause-everything"></a>

To stop new work from starting without cancelling anything, set the install hold:

```bash
archon hold set
archon hold withdraw
```

While the hold is set, no new run starts from any source on the install, not only the factory's. Runs already going finish. Orders, labels and answers are still recorded, and the starts they cause are kept. `archon hold withdraw` starts what was kept, in the order it arrived. The hold survives restarts, and nothing lifts it on a timer. `archon workflow status` says when it is set, who set it and which starts it keeps.

</details>

## Optional settings

Everything in this section has a working default. Change a setting when its "change it when" line applies to you.

<details>
<summary><b>Models: which model runs which role</b></summary>
<a name="models-which-model-runs-which-role"></a>

**What it does.** No workflow in the pack names a provider or a model. Each agent node names a role as a model alias with a tier to fall back on, such as `['@builder', large]`. The first alias your config defines wins; an alias you do not define runs on the tier.

**Default.** No alias is defined, so every role runs on the `large`, `medium` or `small` tier of your Archon config.

**Change it when** you want a role on a specific model: a stronger planner, a reviewer from another provider than the builder, a cheaper judge.

| Alias | Role | Falls back to |
|---|---|---|
| `@judge` | Triage's judgment, the judgment of each issue in a backlog drain, the complexity label, split's cut review shadow, the landed check, the work-left check, the recommendation when an item's rounds are used up, and whether a change needs the project's full test run | `medium` |
| `@land-gate` | The land gate: whether a change may merge without asking you | `large` |
| `@link` | The link stage: whether an item can be built now, and how it relates to other work | `medium` |
| `@planner` | Plan, and the split | `large` |
| `@builder` | Build, and every fix round | `large` |
| `@reviewer` | The review: is the change right against the item | `large` |
| `@test-checker` | The test check: do the tests the change adds earn their place | `large` |
| `@product-reviewer` | The product review: is the change right for the product's users | `large` |
| `@simplifier` | The simplify check: what the change could do without. Runs in `inspect` only | `large` |
| `@verdict` | Merging the three check reports into one verdict | `medium` |
| `@host` | Reading what the host's own checks and reviews say | `large` |
| `@lander` | The land stage | `medium` |
| `@reporter` | Writing the report on the pull request, and the report of a work order that is done | `medium` |
| `@manager` | The discoveries drain, and the backlog drain's choice of what to take now | `large` |

**How.** Define aliases for the whole install:

```bash
archon ai alias set @reviewer codex gpt-6.2-sol
```

or write them under `aliases:` in `~/.archon/config.yaml` or the project's `.archon/config.yaml`, or keep them in a run config that only the factory's starts use (next section).

**A recommended setup.** [`.pack/models/recommended.yaml`](https://github.com/dynamous-community/archon-software-factory/blob/main/.pack/models/recommended.yaml) is what the maintainers run, with the reason for each model beside it. It changes when what they run changes. It uses Claude Code and Codex. [`.pack/models/claude-only.yaml`](https://github.com/dynamous-community/archon-software-factory/blob/main/.pack/models/claude-only.yaml) is the same with Claude Code only: the Codex roles move to `opus`, and the checks then lose the second view a different provider gives. You do not need Codex for the factory. Each role's fallback tier in the table above matches the recommended file: the roles on `opus` or `gpt-6.x-sol` fall back to `large`, the ones on `sonnet` to `medium`.

Copy the file you choose to a file of your own and give the copy to `--config` on `archon pack bindings` (see the next section), or copy its `aliases:` into your own config. Do not point `--config` at the installed pack's file: it changes when you update the pack. These are recommendations, not requirements.

| Role | Recommendation | Reason |
|---|---|---|
| `@planner`, `@builder` | Your strongest coding model | The plan and the first build decide how many rounds follow. A weaker model here costs more in fix rounds than it saves. |
| `@manager` | Your strongest model | It decides what becomes new work in the project's tracker, and it runs at most once per landed change, and the backlog drain once for each drain. |
| `@reviewer`, `@test-checker`, `@product-reviewer`, `@simplifier` | A strong model from a different provider than the builder | A check that shares the builder's model tends to share its blind spots. The bench results behind each model are in the file's comments. |
| `@host` | A strong model | It reads CI logs and review comments and decides what goes back to the builder. |
| `@land-gate` | Your strongest model | Once the gate acts on its decision, a wrong one merges a change into the branch everyone builds on. |
| `@judge`, `@link` | A mid-size model | Short judgments from a policy and a few facts. They run often. |
| `@verdict` | A mid-size model | It merges the three check reports into one verdict. |
| `@lander`, `@reporter` | Leave unset | The medium tier does this work. |

</details>

<details>
<summary><b>The run config a binding launches with</b></summary>
<a name="the-run-config-a-binding-launches-with"></a>

**What it does.** A run config is a YAML file with the settings one start should use, such as `aliases:` and `tiers:`. `archon pack bindings --config <file>` writes it into every generated binding as `launch.configSource`, so the factory's runs use it and nothing else on the install does.

**Default.** None. Starts run on the install's config and the project's `.archon/config.yaml`.

**Change it when** the factory should run on different models than your other Archon work, or you want to try a model setup without touching the install config.

**How.** Write the file, for example `factory-run-config.yaml` holding the `aliases:` block above, then write and register the bindings with it, passing every other option you wrote them with before:

```bash
archon pack bindings dynamous-community.archon-software-factory --repo github.com/<owner>/<name> --config <path to factory-run-config.yaml> --apply
```

The apply replaces each registered file that now carries the config. Then run `archon trigger check`.

An item keeps the config its most recent run started with, so editing the file changes new items and not items in flight. To change one item, start a run on it by hand with the new file: `archon workflow run --workflow <workflow> --project <project> --item <key> --config <file>`. Later starts on the item carry that config.

</details>

<details>
<summary><b>Policy files and project settings</b></summary>
<a name="policy-files-and-project-settings"></a>

**What it does.** What a stage holds a change to is not in its prompt. Each stage reads the pack's default in [`policy/`](policy/) first, then the project's own file when the project names one, and the project's line wins where they differ.

**Default.** No project policy, no `validate_command` and no `in_work_label`; `land_gate` is `shadow`; `shadows` and `drain` are `off`; `drain_size` is 3; `member_issues` is not set, so split pieces are filed as issues when the project has a tracker. The pack's defaults are short on purpose: a project with no policy of its own is held to its own guidance, the agent guidance file at its root and the documents that file points to.

**Change it when** the factory keeps asking something your maintainers have already decided, holds changes to the wrong bar, or should land some changes without asking.

**How.** Put a settings file in the project at `.archon/packs/dynamous-community.archon-software-factory.yaml` and commit and push it. A run in a worktree reads it from the project's base branch as fetched when it starts, with uncommitted files of the project's checkout on top. So a changed setting counts for open changes too once it has landed, and not before. A policy file it names is opened in the run's own checkout: when a setting names a new file, merge the base branch into the open changes that lack it, or their runs are refused. The land policy's text is always read from the landing branch.

```yaml
settings:
  review_policy: .archon/factory/policy/review.md
  test_policy: .archon/factory/policy/tests.md
  land_policy: .archon/factory/policy/land.md
  validate_command: "<the command that proves a change>"
```

The paths are examples. Create each file before you name it, or leave its key out: a setting that names a missing file refuses the runs that read it. Paths are relative to the project, or absolute. An unknown key refuses the run before its first node and names the file and the key. `archon validate workflows` checks the file without starting a run.

| Setting | What the document says | Read by |
|---|---|---|
| `triage_policy` | What maintainers judge work items against | Triage |
| `plan_policy` | What maintainers hold a design to | Plan |
| `split_policy` | When an item is built as several changes, and how a PRD, an epic and a bundle are cut | Split |
| `build_policy` | What maintainers hold the code of a change to | Build |
| `review_policy` | What maintainers hold a change to before it lands. The pack's default asks three questions of a finding: can it do harm that cannot be undone, will another agent act on it or copy it and go wrong, does it break what the item promised. Say here what they mean in your project | Build (to read its own change), review, verdict, `inspect` |
| `test_policy` | What maintainers hold tests to | Test check, `inspect` |
| `product_policy` | What the project is for, who uses it and how it wants to feel | Product review |
| `host_policy` | How to read what the host says about a change, and which changes need the [full test run](#a-full-test-run-before-landing) | Host round |
| `land_policy` | Which ready changes may land without an ask, how a change is merged, what must hold after | Land gate, land, landed check |
| `discoveries_policy` | What maintainers want filed from what agents notice | Discoveries drain |
| `admit_policy` | Which items may start without an operator being asked | The backlog drain with `drain: auto`: a pick the policy reserves is asked about, not ordered. No policy reserves every pick. |
| `drain_policy` | What the backlog drain should take now and what never, or which direction document and open epics say so | The backlog drain |
| `attend_policy` | What an agent answering asks for the operator may do: which asks are always the operator's, which kinds it may answer alone, the rulings already made | No stage: the factory skill points the operator's agent at it |
| `validate_command` | Not a document: the command that proves a change works, run from the project's root | The land stage when its land policy names no combined-tree check and the project has no host, or its host reports no checks at the change's head |
| `full_run_command` | Not a document: the command that starts the project's [full test run](#a-full-test-run-before-landing) on finished changes | The full-run stage |
| `full_run_size` | Not a document: how many finished changes one full test run may test together, `5` unless set | The full-run stage |
| `in_work_label` | Not a document: the label an issue carries while its item is in work | The order stage, and every stage that ends an item |
| `land_gate` | Not a document: `shadow` (the default) or `policy`. Whether the land gate acts on the land policy | Land gate |

A policy can point at other files in the project, and the stage reads and follows them. To bring a skill you already use into the build or the review, write in the policy, for example, "Build by the steps in `.claude/skills/tdd/SKILL.md`." The stages don't load project skills or plugins as skills: what they are given stays the same on every project, so the pack's evals measure what runs. For a plugin's skill, copy the part you rely on into the repository.
| `shadows` | Not a document: `off` (the default) or `on`. Whether the factory runs its shadows: judgments and workflows that run beside the factory and record what they would have done, to test behaviour before it is turned on (split's cut review, and the backlog drain as a shadow when `drain` is `off`). Use it to test new edges or workflows before you build or extend your factory | Complexity, attend, check, cut review, drain |
| `drain` | Not a document: `off` (the default), `shadow`, `ask` or `auto`. What the [backlog drain](#drain-the-backlog) does with its list: nothing runs, record it, ask you to approve it, or order its picks itself except the ones the admit policy reserves | Drain |
| `drain_size` | Not a document: how many issues one drain may pick, and so order. Default 3 | Drain |
| `member_issues` | Not a document: `on` or `off`. Whether each piece a split orders is filed as an issue too. Not set: `on` when the project's repository has a tracker, `off` otherwise ([items that are not one change](#items-that-are-not-one-change)) | Split, order done |

Two settings matter most:

- **`land_policy` and `land_gate`.** A land policy names which ready changes may land by themselves, the command that checks the tree a change would land before it merges (with none, the host's checks at the change's head are all the land stage reads), for example by size, by green checks and by paths the change must not touch, and what must hold on the branch after a landing. Protected paths are written in the policy itself, as a list of what a change must not touch (a database schema, a public API, CI workflows, a folder); there is no separate setting for them, and the gate judges each one by reading the change. The land gate judges every ready change against it. With `land_gate: shadow`, the default, nothing acts on that judgment: the gate asks an operator before every merge, and the ask's context says what the policy would have done ("the land policy would have landed this without asking", or "would have asked, because ..."). The gate's result carries the same as `would` (`land` or `ask`), with `failed`, the policy lines that did not hold, each named as the policy names it, and the metric `sf.landgate_would_land` counts it, so you can compare the policy with your own answers before you trust it. Set `land_gate: policy` to let it act: a change the policy lets land then starts the land stage with no ask. The landed check reads the policy's after-landing part either way. In both settings the gate does not ask twice about what you already ruled: see [a ruling is not asked again](#a-ruling-is-not-asked-again).
- **Rulings.** Keep a file named `rulings.md` beside your policy files: one entry per question your maintainers have already answered, with the answer. Every stage reads it before it leaves an ask, and a question a ruling answers is not asked again. [`policy/rulings.md`](policy/rulings.md) says how it is kept.

For an example from a mature project, see [Archon's own policy files](https://github.com/coleam00/Archon/tree/dev/.archon/factory/policy).

</details>

<details>
<summary><b>Label intake: a label is a work order</b></summary>
<a name="label-intake-a-label-is-a-work-order"></a>

**What it does.** Adding the label `factory` to an issue orders that issue, on the item `issue-<number>`. Only adding the label counts: an issue that already carried it before intake was set up is not ordered. Remove the label and add it again.

**Default.** Off. Items start only from `archon item order` and `archon trigger fire`.

**Change it when** an operator who has no shell on the factory's machine should be able to order work.

**How, on an install that receives no webhooks** (a laptop, a machine behind NAT). Archon reads the label from the forge on a timer.

1. Archon carries the GitHub plugin that reads the label, named `archon:github` in the sources file below; nothing is built or copied. Write the bindings with `--labellers <your login>` ([step 4](#4-write-the-bindings-for-your-repository-and-register-them)), so only you start work by label.
2. Write a sources file, for example `~/.archon/bindings/<owner>/<name>/sources.json`. Copy the `binding` object of the generated `...-order-on-label-<digest>.json` file, not the whole file, as the one entry of `bindings`: the plugin refuses keys it does not know.

   ```json
   {
     "version": 1,
     "sources": [
       {
         "sourceInstanceId": "github-factory",
         "module": "archon:github",
         "observe": { "everySeconds": 60 },
         "config": {
           "version": 1,
           "host": "github.com",
           "bindings": [ <the binding object from the order-on-label file> ]
         }
       }
     ]
   }
   ```

   `everySeconds` is how often the label is read; the minimum is 15. Leave out `webhookSecretEnv`: a source that has it receives labels by webhook and observes none.
3. Tell Archon where the file is. Add this line to `~/.archon/.env`, which every Archon process on the install reads:

   ```
   ARCHON_WEBHOOK_SOURCES=<absolute path to sources.json>
   ```
4. Install the [wake timer](#the-wake-timer), which does the reading.
5. Check: `archon trigger check` lists the source under `observing` and says when no installed wake job reads it.

Things to know before you rely on it:

- **Labels already on issues start nothing.** The first pass records every issue that carries the label and starts none. Only a label added after that pass orders the issue.
- **Once per add.** Removing the label and adding it again orders the issue again.
- **A label added and removed between two passes is never seen.**
- **Only the logins you name start work.** Who may start work by label belongs to the install, not the project: `archon pack bindings --labellers <login,...>` writes a `label.actor.login` predicate into both label bindings, so a label anyone else adds starts nothing and leaves no receipt. Without `--labellers`, anyone who can label in the repository starts work on your machine.
- **Only issues are ordered.** The binding selects issues, so the label on a pull request starts nothing.
- **The forge plugin must support `workitem.label.added`.** Check it with `archon forge check` as in step 2 of the setup.
- Each start is an ordinary binding start, so the `order` capacity and the run limit decide when it runs.

**A label on a pull request asks for a review.** The generated `...-inspect-on-label-<digest>.json` file is a second binding for the same `bindings` array: adding the label `factory-review` to a pull request starts [`inspect`](#review-someone-elses-pull-request) on the item `pr-<number>`, which posts its report on the pull request and changes nothing in it. The same rules hold, including who may start it (`--labellers`): only adding the label counts, once per add; to review a pull request again after its author pushes, remove the label and add it again. `archon trigger check` says when a binding is not observed.

**On an install that receives webhooks,** the same binding object goes into the same `bindings` array of a source with `webhookSecretEnv`, and a server started with `ARCHON_TRIGGER_HOST=<host-id>` starts the runs. Archon's guide covers the server side: [configure GitHub event starts](https://archon.diy/guides/workflow-triggers/#configure-github-event-starts).

</details>

<details>
<summary><b>An issue in work shows who has it</b></summary>
<a name="an-issue-in-work-shows-who-has-it"></a>

**What it does.** When an item is ordered from an issue, the order stage assigns that issue: to whoever added the `factory` label, or, for an order by hand, to the account the factory's credential acts as. With `in_work_label` set, it also adds that label to the issue and removes it when the item ends: its change landed, an operator dropped it or sent it back to shaping, nothing needed to change, or, for an issue that was split, its last member is done. The assignee stays after the item ends.

**Default.** The issue is assigned, and no label is added.

**Change it when.** You want an issue list that shows at a glance what the factory is working on.

**How.** Create the label in the repository, then name it in the settings file:

```yaml
settings:
  in_work_label: in-work
```

Nothing depends on either mark. When a step cannot be done (the label does not exist, GitHub will not assign that user, the forge plugin is older than the operation), the stage goes on and says so as a notice, which `archon workflow attention --watch` shows. A pull request given as the source is not assigned, and an order that is only text assigns nothing.

It needs a forge plugin as new as your Archon (`archon plugin update coleam00/Archon/plugins/forge-github`); `archon forge check` with `actor.self`, `workitem.assignee.add`, `workitem.label.add` and `workitem.label.remove` in its list says whether they are there. A label order assigns the person who added the label only after the `order-on-label` binding is written and put into your source's config again, as in [Update the pack](#update-the-pack); until then it assigns the factory's account.

</details>

<details>
<summary><b>CI waits: the factory waits for checks without an agent</b></summary>
<a name="ci-waits"></a>

**What it does.** When the host round, the catch-up stage or the land stage finds a change's checks still running, it ends `waiting` with a wait on the pull request's checks at its head, and frees its agent and its slot. When those checks have all finished, the engine starts the same stage again, in the same checkout, and it reads them. A pull request that conflicts with the branch it targets gets no checks on GitHub, so the host round does not wait on it: when the forge says the change no longer merges, the round ends `behind` and the change goes to its builder to be brought up to date, then back to the host round. That costs no round: the landing branch moved, the change did not fail. A change that is only behind, with green checks, goes on to land, which brings it up to date itself. The landed check does the same after a merge, on its landing branch: the checks that prove the merge are the newest finished ones at the merge commit or at a later commit that contains it, because CI may cancel or replace the run at the merge commit when a later push queues behind it. It waits at the commit whose run will finish first, and waits again at a later one when that run was replaced; when the checks still read unfinished after it waited at the same commit, it asks you. A change that needs the project's [full test run](#a-full-test-run-before-landing) waits the same way at the commit that run tests. No agent sits polling CI.

**Default.** Needs setup. Without it, a waiting item is listed as `overdue_wait` in `archon workflow attention` after 180 minutes, and nothing reads it again: start the stage on the item by hand, or withdraw the wait with `archon workflow withdraw --ref wait:<run-id>`.

**Why it needs setup.** GitHub sends no event for "every check on this commit has finished". Archon builds it by reading the pull request's checks on a timer, which only a source with `observe` does, even on an install that receives webhooks.

**How.**

1. Write the bindings ([step 4](#4-write-the-bindings-for-your-repository-and-register-them)). Seven of the files `archon pack bindings` lists under "Event bindings" are the wakes: `...-stage-host-after-checks-<digest>.json`, `...-catchup-after-checks-<digest>.json`, `...-full-run-after-full-run-<digest>.json`, `...-stage-host-after-full-run-<digest>.json`, `...-land-after-checks-<digest>.json`, `...-land-after-branch-green-<digest>.json` and `...-landed-after-checks-<digest>.json`.
2. Copy the `binding` object of each file, not the whole file, into `bindings` of the GitHub source in the file `ARCHON_WEBHOOK_SOURCES` names, beside the label bindings if you have them, and give that source `"observe": { "everySeconds": 60 }`. A source that also receives webhooks (`webhookSecretEnv`) keeps it and adds `observe`. The [label intake](#label-intake-a-label-is-a-work-order) section shows the file.
3. Install the [wake timer](#the-wake-timer), or run `archon serve` with the same `ARCHON_WEBHOOK_SOURCES`: one of them does the reading.
4. Check: `archon trigger check` lists the source under `observing`, and lists a wake binding that nothing observes under `unobservedWakes`.

It needs a forge plugin that reports pending runs and the checks the base branch requires (`archon plugin update coleam00/Archon/plugins/forge-github`); with an older one the checks never settle and the wait goes overdue. A check that waits for a maintainer's approval to run never settles either. After an update of the pack, put the newly generated objects into the source again, as for the label bindings.

</details>

<details>
<summary><b>The wake timer</b></summary>
<a name="the-wake-timer"></a>

**What it does.** Installs one job per Archon install that keeps `archon workflow wake --watch` running. The watch reads labels for label intake and checks for [CI waits](#ci-waits), starts a stage whose starting process died, and continues paused runs when what they wait for happens.

**Default.** Not installed. The factory's stage-to-stage starts do not need it: the process that ends a run or records an answer starts what follows.

**Change it when** you use label intake, or you want starts that were left behind picked up without a command by hand.

**How.** The command is the same on every operating system:

```bash
archon workflow wake schedule install --json
archon workflow wake schedule status --json
archon workflow wake schedule remove --json
```

| Operating system | What `install` creates | Notes |
|---|---|---|
| macOS | A LaunchAgent in `~/Library/LaunchAgents/` | Runs while you are logged in to a desktop session. |
| Linux | A systemd user timer and service in `~/.config/systemd/user/` | Needs a reachable `systemctl --user`. It runs while you have a session; `loginctl enable-linger` keeps it running without one. |
| Windows | A Task Scheduler task under `\Archon\` | Runs while you are logged on. Task Scheduler shows the last result `0x800710E0` while the watch runs; that is the scheduler declining to start a second copy, not a failure. |

`--interval <seconds>`, on `install` only, sets how soon a watch that exited is started again. The default is 5 seconds, and on Windows 60, where it must be a whole number of minutes. The watch itself polls every five seconds whatever the interval.

`status` prints whether the job is installed and registered, and, once the watch has run, its last pass and what that pass failed on.

Remove and install the job again after you change its `PATH`, after `brew upgrade archon` (the job records the versioned executable), or to change the interval. If you set `ARCHON_WEBHOOK_SOURCES` only in the shell that runs `install`, and not in `~/.archon/.env`, the job passes that file to its own watch and no other process observes it.

</details>

<details>
<summary><b>How many items run at once</b></summary>
<a name="how-many-items-run-at-once"></a>

**What it does.** Each stage holds a resource with a capacity, the number of runs of that stage at once. A start that finds its stage full queues and starts when a slot frees.

**Default.** From [`.pack/pack.yaml`](.pack/pack.yaml):

| Stage | Runs at once |
|---|---|
| Order, triage, link, plan, split, land gate, landed check, work-left check | 3 each |
| Build, check, host round, inspect | 5 each; catchup shares the host round's slots |
| Discoveries drain, close, order-done, complexity | 2 each |
| Backlog drain | 1 |
| Land | 1 |
| Full test run | 1 |

**Change it when** the machine or your provider limits cannot carry the defaults, or when you want a slower factory while you measure it. Leave land at 1: one landing at a time means the second change is read against a branch that already has the first. Leave the full test run at 1 too: two at once would each form a run.

**How.** In `~/.archon/config.yaml`. A resource's key is the `resource` value in a generated binding file, exactly as written there; it names the pack, the repository and the stage.

```yaml
concurrency:
  runs: 6
  resources:
    "<the resource value from a stage-build binding file>": 2
```

`concurrency.resources` wins over the pack's number. `concurrency.runs` is the one number for the whole machine: how many top-level runs Archon executes at once, whatever their stage or project. Without it there is no limit. Both are read at every start, so a change applies to the next start. Lowering one never stops a run that is already going.

</details>

<details>
<summary><b>Landing branch, and work that is part of a larger item</b></summary>
<a name="landing-branch-and-work-that-is-part-of-a-larger-item"></a>

**What it does.** `land_on` in a work order names the branch the item's change lands on. The order records it on the item, and the engine cuts every later stage's worktree on the item from it and sets `$BASE_BRANCH` to it: the builder builds on that branch and proposes against it, and the land stage merges only a change proposed against it. A change proposed against another branch stops with an ask.

**Default.** Empty: the project's base branch.

**Change it when** an item should land on a release branch, or several items should land together on one branch before that branch lands once.

**How, for one item on its own branch.** The pack does not create the branch. Create it first, from the project's checkout, then order with the same branch:

```bash
archon landing record --project <project> --item <key> --branch <branch> --from origin/<base branch>
```

`--from` creates the branch on the project's remote from that start point and records it on the item; for a branch that exists, skip the command. Then put `"land_on": "<branch>"` in the order, which records it. A branch the remote does not have refuses the item's next run and names the command above.

**How, for several items that land together.** Create the branch, then [order the items as one work order](#order-several-items-at-once) with `"land_on": "<branch>"`:

```bash
archon landing record --project <project> --item <work order key> --branch <branch> --from origin/<base branch>
```

The order records the branch on the work order's item, and a member that records no branch of its own takes the branch of the item it is part of. A branch the remote does not have refuses each member's first run and names the command above. The members land on the shared branch one at a time. When the last one is done, the [order-done stage](#when-a-work-order-is-done) proposes that branch against the base branch and hands the change to the land gate. A [split](#items-that-are-not-one-change) whose members land together records the branch on the split item and orders its members with `part_of` by itself, so they take it. When the remote does not have the branch, it starts no member and asks; an answer that says to create it lets the split create and record it.

One item ordered by hand with `"part_of": "<larger key>"` is recorded as part of that item, and takes its branch the same way.

</details>

<details>
<summary><b>Review someone else's pull request</b></summary>
<a name="review-someone-elses-pull-request"></a>

`inspect` reads a pull request's own description as the item, runs the review and the test check on the proposed commit, and posts the same kind of report with findings on their lines. It changes nothing in the pull request. A pull request that is merged or closed when the run starts is not reviewed: the run ends with no verdict and no report, and its `read` step says why. It asks the forge for the pull request's head (`pr.head`), which the GitHub forge plugin has from the release after v0.18.0; with an older plugin the run fails and says to update it. Run it from the project's checkout:

```bash
archon workflow run --workflow dynamous-community/archon-software-factory:inspect --project <project> --input change=https://github.com/<owner>/<name>/pull/45
```

</details>

## Beyond one item

One item is one change. These cover bigger work, items that depend on each other, how a change gets to its branch, and choosing what to take from the backlog.

<details>
<summary><b>Drain the backlog</b></summary>
<a name="drain-the-backlog"></a>

**What it does.** The `drain` stage chooses which of the project's open issues the factory should take now, in what order, and which to hold. It reads the open issues on the forge (up to 300, most recently updated first), leaves out every issue already ordered (an item `issue-<number>`), and reads the judgments already made of each issue. It judges each issue that has none yet, the way triage judges one item, up to 20 a drain; the rest are judged by later drains. Then one agent ranks the batch against the project's drain policy and the documents it points to, such as a direction document or open epics. Its result lists the picks, each with why now, why before the others and its size; the strong candidates it held, with why; what needs a maintainer first; duplicates; and, as backlog hygiene, the open issues judged to close, decline or deprecate.

**What it does with the list** is the `drain` setting:

| `drain` | What happens |
|---|---|
| `off` (default) | Nothing runs, unless `shadows` is `on`, which runs it as `shadow`. |
| `shadow` | The list is recorded in the result and as metrics. Nothing is ordered or closed. |
| `ask` | One ask with the picks, and a second with the issues to close when there are any. `approve` orders the picks as one work order, or closes the listed issues with the reason written on each. `edit`, or an answer in your own words, names the changes; the drain applies them and acts without asking again. `skip` does nothing. |
| `auto` | It orders its picks itself, except a pick the [admit policy](#policy-files-and-project-settings) reserves (a protected path, an unsettled question, a direction call), which goes into an ask. With no admit policy every pick is reserved, so `auto` asks as `ask` does. Issues to close are only ever closed on an answer. Not meant to be on for a real project yet. |

`drain_size` (default 3) is how many issues one drain may pick. An ordered pick becomes a member of the drain's item, like a member of any work order: it goes through order, triage and the rest, and the [order-done stage](#when-a-work-order-is-done) reports the drain when the last one is done.

**How.** Set `drain` (and `drain_policy`, when the project has one) in the [settings file](#policy-files-and-project-settings), then fire the drain file `archon pack bindings` wrote, with a new key for each drain:

```bash
archon trigger fire --binding ~/.archon/bindings/<owner>/<name>/dynamous-community.archon-software-factory-<owner>-<name>-drain-<digest>.json --input key=drain-$(date +%Y-%m-%d)
```

The drain's run and its asks are on that item: `archon workflow runs --item drain-<date>`. Register the `order-after-drain` and `drain-after-answers` files with the others; the apply in step 4 does. A drain is not started on a timer: a tick is about no item, and a drain needs one. Run the command above from your own scheduler (cron, a launchd job) with the dated key when you want it regular.

**Measure it.** `archon metrics sf.drain_picked` counts the issues drains picked, one record per issue, and `sf.drain_ordered` the ones a drain ordered. [`evals/drain`](evals/drain/) has a backtest: what a drain would have picked on a past date, against what the maintainers ordered in the three days after.

</details>

<details>
<summary><b>Items that are not one change</b></summary>
<a name="items-that-are-not-one-change"></a>

Triage ends `narrow` when part of an item should not be built: the smaller part is planned and the rest is dropped. It ends `split` when all of the item is worth building, but not as one change: an epic, a PRD, a bundle of tasks, or parts that must land apart. That starts the split stage, which reads the project and decides by the item's kind, held to [`policy/split.md`](policy/split.md) and the project's own `split_policy`. A piece is cut off only when it cannot be part of the same change. A run ends one of five ways:

| Outcome | What starts |
|---|---|
| `whole` | The link stage, as after triage `build`, then plan. Plan reads the split's result, so a remainder the split kept for later is left out of the plan. |
| `whole_ask` | Nothing yet. The split kept the item whole and left asks, such as a ruling a remainder waits on. Answering them starts the split again, and its `whole` starts the link stage. |
| `split` | Each member that starts now becomes a work item of its own, with the key `<item key>-<member id>`, recorded as part of the item. It goes through order and triage like any other item, or waits for the member it depends on. The item ends: the work goes on as its members. |
| `split_ask` | As `split`, but the split also left asks, so the item does not end: an ended item's asks stay out of `archon workflow attention`. Answering them starts the split again, which orders only members no earlier split started. |
| `waiting` | Nothing now. Every member waits on a ruling or a signal, or on the shared branch the members land on, which the split asks about. |

A split's members are the members of a work order: each is recorded as part of the item and ordered like any other item. A member whose only reason to wait is another member, or another item of the factory, is a work item from the start, with its brief: it is ordered with that dependency, the link stage holds it ([items that wait](#items-that-wait)), and it goes on by itself when the other lands, whether or not other members started at once. A member that waits on a ruling or a signal starts later and has no brief yet. It stays in the run's result with what it waits on (`archon workflow get <run-id> --json`). A ruling is an ask on the item, and answering it starts the split again, which starts the member. Nothing watches a signal: start the split again when it has happened.

**How it cuts.** An item is built whole unless a piece cannot be part of the same change, because one change for one outcome is easier to verify. When it is cut, each member is one outcome someone can see or use, never a layer or a file, and at most what one review can verify; a store or setting goes in with the first member that uses it. What starts now depends on the kind: for a PRD, the first usable slice that makes the hypothesis testable, with later phases waiting on the signal it must show; for an epic or parts, every member at once, each holding `depends_on` on what must land first; for a bundle, every task as written. A member waits for "later" only on a ruling an operator must make, which leaves an ask, or on a real signal. Whether a PRD is ready to cut at all (its hypothesis, the signal with the command that measures it, and the threshold with its window) is settled before this, at triage: a PRD missing one is judged `shape`.

**Pieces as issues.** With `member_issues` on, which it is when the setting is not set and the checkout's remote has a tracker, the split files each member that starts now as an issue: the member's title, its brief, and a link to the issue the split item came from, or the item's key when it came from none. The forge has no sub-issue operation, so the link is that line in the body. The member is then ordered from its issue, so its item reads the issue and its pull request closes it. The first line of each issue is a marker, `<!-- software-factory:member <member key> -->`, so a split that runs again gets the issue that exists rather than a second one; a member an earlier split already started keeps what it was started with. When an issue cannot be filed, the member is ordered as text, as with the setting off, and the split says so in its result's `why` and in a notice: an issue shows the work and does not hold it up. With `member_issues: off` members are work items inside Archon only.

The issue the split item came from stays open while its members work. When the last one is done and the order is reported, [order done](#when-a-work-order-is-done) writes the report on that issue, dropped members with their reason, and closes it, except a PRD, which stays open for its verdict. It stays open with a notice, when the split kept members for later or a member went back to shaping.

To split an epic or a PRD without triage, start the stage on its item. With the bindings registered, its outcome starts what the table says. A split that keeps the item whole hands it to the link stage, which reads the item's order, so order the item first ([step 5](#5-order-an-item)); on an item never ordered, link stops and says so.

```bash
archon workflow run --workflow dynamous-community/archon-software-factory:split --project <project> --item <key> --input-file item=<a file with the item's text>
```

</details>

<details>
<summary><b>Order several items at once</b></summary>
<a name="order-several-items-at-once"></a>

A work order of several items is an item whose members are part of it. Give the order a key of its own and list the members:

```json
{
  "key": "wo-12",
  "land_on": "",
  "items": [
    { "key": "issue-41", "source": "https://github.com/<owner>/<name>/issues/41" },
    { "key": "issue-42", "source": "https://github.com/<owner>/<name>/issues/42", "depends_on": "issue-41" },
    { "key": "wo-12-docs", "text": "The work as text, for a member that lives in no tracker." }
  ]
}
```

Fire it like any order. The order stage ends `work_order`: it records each member as `part_of` the work order (`archon workflow runs --item wo-12` lists them under `Links`), and each member is then ordered by itself and goes through triage and the link stage like any other item. With `land_on`, the branch is recorded as the work order's [landing branch](#landing-branch-and-work-that-is-part-of-a-larger-item) and every member lands on it; create the branch first. Without it, each member lands on the base branch.

You do not link anything by hand, and `depends_on` on a member is optional: the order stage records that each member is part of the order, and the link stage finds and records which member has to wait for which.

A member's key is its item's key from then on. Firing the same order again orders only the members that were not ordered before.

</details>

<details>
<summary><b>When a work order is done</b></summary>
<a name="when-a-work-order-is-done"></a>

A work order is done when every member is: its change merged, it ended without landing, or it was itself cut into members that are all done. An item a split cut into members is a work order in the same way. The engine derives that from the members each time the item is read; `archon workflow runs --item <order key>` prints `Work order: open` with the members that keep it open, or `Work order: done`.

Each time a member lands or ends without landing (its land stage ended `landed`, the close step ended `dropped`, `reshape` or `already_holds`, or the link stage or the plan stage ended `dropped`), the `order-done` stage starts on the item the member is part of. While a member is still open it ends `open` and nothing shows anywhere. The order stage ended the work order's item when it handed the work to the members, so the item is in no list, and `order-done` only observes it (`observes: true`): its run cannot stop the item or open it again.

When no member is open, it runs once. An agent (`@reporter`) reads the order and each member's runs and writes the report: what was ordered, each member with its change and how it ended, what is left open, and the sequence the members landed in. For each member that landed, the result's `sequence` says how often its land found it behind, which members' landings put it there, which members the link stage's [shadow](#items-that-wait) would have built first, and why it landed where it did. From that the stage counts, per order, `sf.order_behind_rounds`, the pairs of members that conflicted (`sf.order_conflict_pairs`), how many of those pairs the shadow named (`sf.order_conflict_pairs_named`) and how many it named in all (`sf.order_named_pairs`).

| Outcome | What happened | What starts |
|---|---|---|
| `reported` | The report is written and nothing is proposed: the order names no branch of its own, so each member landed on the base branch, or its branch holds nothing the base branch lacks. When a change should have been proposed and could not be opened, the result's `summary` says why and what to do by hand. | Nothing; the item stays ended. When the item is itself part of a larger order, the same stage on that order. |
| `proposed` | The report is written, and the branch the members landed on together is proposed against the project's base branch as one change, with the report as its description. | The land gate, on the work order's item, with the base branch as the branch the change lands on. |
| `already` | An earlier run reported this order. | Nothing. |
| `unknown` | No member is open, but the engine could not read one member's state. | Nothing. |

When the order was taken from an issue, as an epic or a PRD that was split is, a `reported` order also puts the report on that issue and closes it: completed when a member was delivered, not planned when none was. A PRD gets the report and stays open, because its verdict is judged on real use after release ([`policy/split.md`](policy/split.md)). It leaves the issue open, with a notice, when the split kept members for later, since those are not members yet, and when `member_issues` is `off`. A `proposed` change says in its description that it closes the issue, a PRD's excepted, so the issue closes when it lands.

Read the report in the run's result (`archon workflow get <run-id> --json`, under `terminal_record.returns.value.report`). One line of it is a notice: `archon workflow attention --watch --notices` prints it, and `archon workflow attention --notices --since 1d` lists it afterwards. It is not an ask, because it asks nothing.

After `proposed`, the change goes the way of any ready change. The land gate asks you, or acts on the land policy with `land_gate: policy`; `land` merges it into the base branch when it still merges, its checks are green and the combined tree passes; `drop` closes it and ends the item. The gate's run is a step on the work order's item, so the item is open again and its ask shows in attention. The stage proposes and does nothing else: it merges nothing and changes no branch.

Things to know:

- **The order is reported once.** A member ordered into it afterwards is built and landed like any other, and no second report is written.
- **A member ended by hand starts nothing.** `archon item end` on a member is no run, so no binding fires. When it was the last open member, start the stage on the order's item: `archon workflow run --workflow dynamous-community/archon-software-factory:order-done --project <project> --item <order key>`.
- **A shared branch is always proposed.** The stage cannot tell a branch meant to land once from one meant to stay apart, such as a release branch. The land gate asks before anything merges; answer `drop` when the branch should stay.
- **The stage finds the base branch itself,** from the project's guidance and where its recent changes merged. Its own checkout is cut from the shared branch, and the engine hands it no other. The land gate's ask names the branch the change targets: read it.
- **No host round reads the proposed change.** The land gate reads the project's checks at its head; checks that have not finished are an ask, not a wait.

</details>

<details>
<summary><b>Items that wait</b></summary>
<a name="items-that-wait"></a>

After triage judges that an item should be built, the link stage decides whether it can be built now. It is an agent, and the whole question is its own: it reads the item, the other members of its work order, what the order says it depends on and the state of those items, and it records the links itself. An operator never records a link by hand. A link run ends one of these ways:

| Outcome | What starts |
|---|---|
| `place` | Plan. |
| `waiting` | Nothing now. The item holds a `depends_on` link to each item in the result's `waits_on`, and the link stage starts again when one of them ends. |
| `fold` | Nothing. The item overlaps another or is a part of one; the ask says which, and the answer starts the link stage again. |
| `dropped` | Nothing. An operator dropped the item on a link ask; a comment on its issue says why. |
| `none` | Nothing. It was started for an item that ended, and this item was not waiting on it. |

An item waits when it cannot be built before another item has landed: it uses what the other adds, or changes what the other replaces. An item that would only be better after another does not wait. The link stage waits on:

- **another member of the same work order or the same split**, when it judges the dependency blocking;
- **what the order states** in `depends_on`, which it takes as given. A split states it for a member that depends on another member.

```bash
archon workflow runs --item <key>
archon workflow get <run-id> --json
```

The first shows the item's last link run as `waiting` and its `depends_on` links; the second has the keys in `waits_on`, under `terminal_record.returns.value`.

**What starts it.** When an item that another depends on ends, the link stage starts again on the waiting item, with its text and judgment read from its own earlier runs. The blocker landed, or its builder showed that nothing needed to change: the link stage ends the link and ends `place`, and plan starts. The blocker ended without landing (dropped or sent back to shaping, judged by triage as not to be built as it is, split, a plan that stopped, or dropped while it waited itself): nothing will land it, so the link stage leaves an ask: `wait`, `start-anyway` or `drop`. It recommends one only when the code tells it whether the item can be built without the other. The same ask is left for an item the order says to wait on that nobody has ordered.

**Shadow, for now.** On an item outside its work order that no order names, the link stage does not wait and records nothing. It names it in its result as `would_wait`, counted as the metric `sf.link_would_wait`, so it can be compared with what then happened to the item.

**Shadow, for now: members on the same files.** Members of a work order are built side by side, so two that change the same files conflict, and the one that lands second is brought up to date once for each sibling that landed before it. The link stage judges, for each other member, whether the two would change the same files, and of such a pair the member whose key sorts first would be built first. It names the members this item would be built after in `would_follow`, with the files and why, counted as `sf.link_would_follow`. Nothing waits on them yet. The [order-done report](#when-a-work-order-is-done) sets this beside the conflicts that happened.

</details>

<details>
<summary><b>Delivery as three stages</b></summary>
<a name="delivery-as-three-stages"></a>

Delivery is three stages, `stage-build`, `stage-check` and `stage-host`, each a run of its own on the item, started by the pack's bindings; `full-run` comes in between for a change that needs the project's [full test run](#a-full-test-run-before-landing). A check that returns the change starts the builder in the session it last had on the item; an approval starts the host round; and an answer starts only the stage its option names.

**The round limit.** A check that returns the change starts the builder by itself twice on an item, and so does a host read, counted since the item was last planned. So without an operator an item gets three check rounds and three host reads. Bringing a change up to date with a landing branch that moved is not a round: a host read that finds it conflicting, and a land stage that finds it behind, send it to its builder through bindings with no limit. Nor is regenerating a stale generated file: a host read whose every finding is a generated file that is stale, each naming the generator that writes it, ends `regenerate`. A script step checks each generator against the repository's own declaration, a key under `scripts` in the root package.json or the package's own, and builds the command from that name and the package manager the repository's lockfile names (`bun.lock`, `pnpm-lock.yaml`, `yarn.lock`, `package-lock.json`). The builder is told to run exactly those commands, commit what they write and change nothing else, through a binding with no limit, and the host round reads the change again. The round's summary names the commands. A generator that is not declared, or any other finding beside it, returns the change as a round as before. The engine keeps the count: the two bindings that carry a return to the builder declare `limit: { starts: 2, reset_on: plan }` in [`.pack/pack.yaml`](.pack/pack.yaml), and `archon workflow runs --item <key>` shows where each limit stands. The engine refuses a start past its limit and lists the item in `archon workflow attention` as stopped, with the limit; that entry takes no answer. So a stage does not hand on to one: it reads the count, and a round that would return the change with no starts left ends in an ask instead, with an agent's recommendation of what to do. In the check stage, once since the item was last planned, when that agent judges that one narrowed round settles every finding left, each with a fix of a few lines it can name and no decision open, the stage takes that round itself instead of asking (it ends `narrowed`, and its summary says which judgment it acted on): the builder gets exactly those fixes and is told to touch nothing else, and the round after it is read as after a `one-more-round`. `one-more-round` and `send-back` on that ask start the builder through bindings that have no limit, so an answer is never refused. The round after a `one-more-round` returns the change only for a real defect, and then asks again, saying the extra round did not settle it; what is smaller is left as follow-up work (the checks' leftovers are filed by discoveries once the change lands) and the change goes on. An answer does not reset the count: after the limit, every round that returns the change asks you, until it is approved or the item is planned again. To change the limit, change `starts` and write the bindings again.

<a name="a-full-test-run-before-landing"></a>
**A full test run before landing.** Some projects run only part of their tests on a proposed change, and the rest after it lands. With the setting `full_run_command`, the factory runs the rest itself before a change lands, once its own checks have approved the change and the host has nothing against it. One run tests several finished changes together:

```yaml
settings:
  full_run_command: gh workflow run full.yml --ref "$FULL_RUN_BRANCH"
  full_run_size: "5"   # at most this many changes in one run; 1 tests each alone
```

- **Which changes get one** is said in your host policy, in words. An agent reads the policy and the change and answers yes or no with a reason. With no word on it there, every change gets one.
- **One run at a time.** A change the host round passes and that needs a run goes to the `full-run` stage. When no run goes, it gets one at once, also alone. While one goes, the changes that become ready gather, and when it ends they all go into the next one, up to `full_run_size`; the longest waiting goes first. Nothing waits for a number or a timer.
- **What is tested** is one commit: your landing branch as it is then, with every change in the run merged in. The stage pushes it as a branch `factory/full-run/<time>-<run id>`; the commit's first parent is the landing branch and each other parent is a change. A change that conflicts with another one in the group waits for the next run. One that conflicts with the landing branch goes to its builder to be brought up to date, which costs no round. Only a branch your repository holds, at the commit the checks approved, goes in, so nothing from a fork does.
- **What starts it** is a script that runs the setting as your base branch has it, with `FULL_RUN_BRANCH` (the test branch) and `FULL_RUN_HEAD` (its commit) set. No agent chooses the command, and a change cannot alter it for itself. The last line it prints must be the address of the run, which a recent `gh` does. The token the factory's runs use must be allowed to start it and to push the branch: for a GitHub App, Actions read and write and Contents read and write, and Workflows read and write when your changes touch `.github/workflows`. When a group cannot be pushed, the change that formed it is tried alone, so one refused change does not stop the others.
- **What it must report.** The run's checks must appear at `FULL_RUN_HEAD`. When your landing branch requires checks by name, those must report there too, or the run never counts as finished. Workflows of yours that run on every push also run on the test branch; leave `factory/full-run/**` out of them where you do not want that.
- **Green:** each change goes on to its own land gate and lands by itself. Declining one does not undo the proof for the others: each had its own checks green alone.
- **Red:** each change's host round reads the failure against its own code. The change that caused it goes back to its builder with what the log showed. The others go into the next run together, leaving out the change they named as the cause. When a run fails for a reason no change in it caused, such as a flaky job, a red landing branch or a runner that dropped out, or was cancelled, its changes go into one more run by themselves; when that proves nothing either, the land gate asks. A change that was in two red runs it did not cause is tested alone from then on. So the same change is in three runs at most before you are asked.
- **One run for the same change.** A merge of the landing branch does not start another; any other difference does, down to the order of lines. What a later merge brought in was not in the run: the combined-tree check and the checks after landing read that.
- **Where you see it.** `archon workflow runs --item <key>` shows the `full-run` stage with the run's address and the other changes in it, or the run it waits behind. The result's `full_run` holds the same, with the state the host round read; `left_out`, on the run of the stage that started it, says why each other waiting change was not taken.
- **The land gate's ask names the run,** the commit it tested, the changes in it and its state. A run that proved nothing or could not be started is always asked about, whatever your land policy says. Run it again on the host and answer `land` with "once the full run is green", or answer `send-back` with what to do.
- **Waiting needs [CI waits](#ci-waits) set up.** A run that shows no check at all within 180 minutes leaves its changes as `overdue_wait` in `archon workflow attention`. It holds up nobody else: a change that becomes ready later starts a new one after 15 minutes. For the ones listed, start the `full-run` stage on the item by hand.
- **Test branches are deleted** when their run has ended, no item waits on it or still reads it, and no open ask shows it: before the next run and after each landing.

**A proof for each acceptance line.** The builder ends the pull request's description with a `## Proof` section: for each acceptance line of the item, the test that fails when it breaks (`path:line`), the type or existing test that already enforces it, a command it ran and what that showed, or why it cannot be shown in the checkout. The build stage's result carries that description to the check stage, where the review and the test check judge each proof against its line. A new test is asked for only where a line's proof does not prove it and breaking the line fails nothing; a line about documentation or wording, or one a type enforces, needs none.

**A later round reads what changed.** The first check round since the item was last planned reads the whole change. In a later round, a script step (`scope`) finds the commit the previous round reviewed (the commit its result holds at) and lists the files where the change's own lines differ from that commit. It compares the lines the change adds and removes on top of its landing branch, as catch-up does, so a merge of the landing branch into the change counts as no change. The checks read that diff, the code it calls and the code that calls it, and confirm each finding returned before is closed. When every listed file is a test, only the test check runs. When every listed file is documentation (a `.md`, `.mdx`, `.rst`, `.adoc` or `.txt` file outside a dot-directory), only the product check runs. When each file is one or the other, both run and the review does not. A round that cannot find the previous commit reads the whole change, and its `scope` step says why.

**What returns a change.** The verdict says of each thing the checks found whether it is inside the item (its outcome, something it says must hold, or an acceptance line is not met, including an outcome that does not reach whoever the item is for), caused by the change (something the change added that the item did not ask for is wrong), or beside the item (there before the change, a case the item does not name, or something the plan lists under `not_doing`). Inside and caused-by findings return the change; for a caused-by finding the fix is to remove or shrink what caused it. Beside never returns it: it is carried as noticed to the discoveries drain. The verdict and the exhausted-rounds ask also say how the change's size moved across rounds.

A builder that cannot build the plan, and a check round whose reports say the approach is wrong, send the item back to planning with what they found, once each on an item. After that they end in an ask, and `replan` is one of its options.

**Nothing to change.** When everything an item asks for already holds on its landing branch, for example a red branch that turned green before its repair was built, the builder ends `already_holds`. It gives, for each acceptance line, the command or check run that shows it. The close step writes that on the issue, closes the issue and ends the item, with no check round and no ask. Without evidence, or when a change is already proposed for the item, the build stage asks instead.

**A change that is already merged.** When the forge says the change is merged and its merge commit is on the landing branch, nobody is asked about it and nothing is built on it, whoever merged it. A build it is sent back to ends `merged`, and so does a land gate that would have asked; both start the land stage, which records the merge and ends `landed` as after any landing. A land stage that would have asked reads the forge once more too, so a merge the forge confirmed late counts.

Each check run leaves the report on the pull request, and the host stage closes it. Each check or host run's result says which round it was (`archon workflow get <run-id> --json`, under `terminal_record.returns.value`).

To start a build by hand on an item:

```bash
archon workflow run --workflow dynamous-community/archon-software-factory:stage-build --project <project> --item <key> --input-file item=<a file with the item's text>
```

</details>

<details>
<summary><b>A change that fell behind: the short way back to landing</b></summary>
<a name="a-change-that-fell-behind-the-short-way-back-to-landing"></a>

A change can be approved and then fall behind: another change lands first, and the two no longer merge, or they merge but break the branch together. Before it merges anything, the land stage builds the tree that would land (the landing branch as it is now with the change merged in, in a throwaway worktree that is never pushed and is removed afterwards) and runs the command the land policy names for it. The land stage reads that policy as the landing branch has it, fetched from the host when there is one, not from the change's own branch: a change cut before the policy changed is still landed under the current one. The land gate and the landed check read it the same way, so a change that edits the land policy is never judged by its own edit. On a host, the merge itself is a script that re-reads the landing branch right before merging: when the branch moved past the tree that was checked, nothing is merged (`moved`), and the change takes the short way back below, through catch-up, to a land stage that checks the new base. GitHub cannot pin a merge to its base, so the seconds between that read and the merge stay open; the landed commit records whether it went onto the checked base. After a merge the forge confirmed, the merge script deletes the change's head branch, when it is in the same repository, is not the landing branch, and still points at the merged head; a delete that fails is said in the land stage's result and does not fail the landing. A change closed without merging keeps its branch. A conflict, or a failure of that command, ends the land stage `behind`, and the item takes a short way back:

1. **The same builder** merges the landing branch into the change, resolves the conflicts, and fixes what the combined-tree check showed. Generated files the merge makes stale are regenerated inside the merge commit, so that an earlier `land` can still cover the change.
2. **The `catchup` stage** compares the change before and after. A script lists the lines the change adds and removes on top of its landing branch at the commit the land stage read, and at the new head. Context lines are left out, because a merge moves them. Equal lists mean the change is the one that was approved, when every commit since is a merge of the landing branch. So does a file the change no longer touches at all, because the merge took the landing branch's version of it (its deletion of a test file, or its version of a test the change had also edited): the change only shrank there toward the landing branch, and the approval, with any `land` you answered, carries over. The stage's result names those files in `dropped`, and its summary says so. Only whole files count: a file the change still touches with other lines than before differs, even when it only lost lines. An agent then reads the host's checks at the new head. When they are still running, the stage ends `waiting` and starts again when they finish ([CI waits](#ci-waits)).
3. **Same and green:** the land stage starts again. There is no host round and no second land gate, because the approval was for this change and it still holds.
4. **Anything else** (other lines added or removed, a red check, nothing pushed after `behind`) goes the long way: the host round and then the land gate, where an operator is asked again.

After `moved` no builder runs: catch-up starts at once, finds the head the land stage read, and counts it as the same change, so a green change goes straight back to the land stage.

**A condition in your answer.** `land` with a condition in its text, such as "Once the full Windows run on tmp/win-8610 is green", merges only when that holds. The run may be at another commit than the pull request's head, such as a branch with the landing branch merged in, when that commit contains the head. While it runs, the land stage ends `waiting` with a wait at that commit ([CI waits](#ci-waits)) and starts again when its checks have finished. A run that failed because of the change returns it to the builder; one that was cancelled, does not exist or does not contain the change is an ask. When a run never finishes, its wait is listed as overdue.

**A landing order.** When open changes would conflict, the land gate can propose that this one lands after others: its ask lists them under "Landing order". An answer `land` accepts that order. The land stage then holds the item until each of those pull requests has merged, ends `later`, and goes on through catch-up when the hold ends. The order comes from the ask you answered, so a change that lands by the policy or by an earlier answer waits for none. To land it sooner, withdraw the hold by its set id (`archon hold list`); the order is not set again. When one of the others is closed without merging, attention lists the hold as `unmet_hold`. To set an order yourself, hold the item before you answer: `archon hold set --project <p> --item <key> --until-pull-request <url>`.

**Only the approved commit lands.** The land stage works in the checkout whose commit was approved. When the pull request is at another commit, nothing is checked or merged: the stage ends `moved`, and catch-up puts the checkout at the pull request's commit and reads what is between the two.

- Only merges of the landing branch, each made by git itself, as the host's "Update branch" button makes them: still the approved change. It goes back to the land stage when its checks are green, and nobody is asked.
- Anything else: a new commit, a rewritten or rebased branch, a merge with code written into it, or an approved commit that was never pushed. The change goes through the host round to the land gate, which asks you, also under `land_gate: policy` and when you answered `land` before. The ask lists each commit that is new and each approved one that is missing, with its author. `land` then merges the change as the pull request has it; `send-back` has the builder put back or take out what you name.

<a name="a-ruling-is-not-asked-again"></a>

**A ruling is not asked again.** When you answered `land` on a change and the landing did not go through (the branch moved, or the change fell behind and was caught up), the change comes back to the land gate. The gate carries your answer out instead of asking again, once per head, when both of these hold:

- A script step (`ruling`) finds your latest answer to an ask of the land gate or the land stage on the item, given on the same change, at the head that ask showed. That answer chose `land`, and no earlier gate carried it out at this head. The head is the commit you ruled on, or every commit since then merges the landing branch in and either leaves the change itself as it was, or changed it only through those merges. The step compares the lines the change adds and removes, as catch-up does, and counts a file the change no longer touches, which now holds the landing branch's version, as unchanged. When those lines differ, a merge git made by itself (an empty `git show --remerge-diff`) still carries the ruling. A merge someone resolved by hand carries it only when the gate's agent judges, from its remerge diff, that the resolution only reconciles the change's own edits with the landing branch: it keeps both sides, takes one side, or adapts the change to what the branch renamed or re-signatured, and writes no logic of its own (`resolution`, counted as `sf.landgate_resolution_reconciles`). A resolution that adds anything is an ask that names the file and lines.
- The gate's agent finds that it still holds on the host: the checks are green, no land policy line fails that did not fail when you ruled (other than one the merges explain, such as the checks line), no review came in since, and your answer's own words set no condition the change does not meet.

Commits on the pull request that were never approved are always an ask (see above). Anything else, or anything either step cannot read, is an ask too. The gate's result names the ruling it carried out in `ruled`: the ask's ref, the run that asked, the option, your words, when you answered, and the head you answered at. `archon metrics sf.landgate_ruling_carried` counts the gates where a ruling covered the commits: 1 when the gate carried it out, 0 when the agent asked. This reads only answers to landing asks. A ruling recorded with `archon ruling record`, and a step your answer ordered that is not a merge of the landing branch, still get an ask.

`archon metrics sf.catchup_ready` counts the changes that took the short way (1) and the long way (0). A red check at the change's head, or anything else wrong with the change, still ends the land stage `returned` and goes to the builder and the host round.

</details>

<details>
<summary><b>A red landing branch: one repair, and nothing else lands</b></summary>
<a name="a-red-landing-branch-one-repair-and-nothing-else-lands"></a>

Two changes that each passed their checks can still break their landing branch together, and a check that runs only after a landing (a platform the pull request runs skip, say) can find a break no pull request showed. Changes that keep landing on a red branch pile up on a failure nobody can attribute any more, so the factory owns a red branch.

- **What red is.** The land policy names the checks that must pass on the landing branch after a landing (Archon's names its `Test Suite` push run). The branch is red when those checks failed at its head, counting only the runs that pushes to the branch started: a run dispatched by hand or on a schedule on the same commit does not make the branch red. While the head's checks are still running, the newest older commit where they all finished decides; that older read still counts every run on the commit, a known gap until the forge can read an older commit as the branch's pushes ran it. A run that is still going or was cancelled does not count. A policy that names none never holds anything.
- **The repair.** When the landed check reads a red branch whose failure is not its own change's (`broken_before`) or whose owner it cannot tell (`unclear`), it opens a repair: an issue labelled `factory-repair` on the project's tracker, with the failing commit, the checks and tests that failed with the lines that show it, and the merges the failing run covered. The item `issue-<n>` gets priority (`archon item priority-set`), and is ordered from that issue, so it goes through triage, plan, build and checks like any other, ahead of ordinary work, and its pull request closes the issue. Its work order asks for the smallest change that makes the branch's checks pass, naming both merges when two clash. A second landed check that reads the same red finds the repair open and opens no other. A break the landed check finds to be its own change's (`broken_here`) is fixed as before, as the item `<key>-fix-<n>`, and that fix counts as a repair too. When opening the repair fails, the landed check leaves its ask, with why.
- **The hold.** Before it checks or merges anything, the land stage reads the landing branch. While it is red, it lands only a repair: a change ordered from an open `factory-repair` issue, or a `<key>-fix-<n>`. Any other change ends its land run `held`, with a wait on the branch, and gives back its land slot, so the repair lands meanwhile. Once the newest finished commit since the red one is green, also while a newer one still runs, the `land-after-branch-green` wake starts the land stage again in the same checkout, and it goes on as if nothing happened. After a day of red the wait is overdue and attention lists it; it is still met when the branch turns green.
- **What it does not cover.** A branch that went red with no landing the factory checked (a push by hand, a scheduled run) gets no repair by itself, though landings still wait while it is red: open one by hand with the `factory-repair` label and order it. An open repair issue covers the branch whatever failed, so close one that is stale. `archon workflow runs --item <key>` shows a held land run's wait on the branch.

</details>

## Troubleshooting and updates

<details>
<summary><b>When nothing starts</b> <sub>work through these in order</sub></summary>
<a name="when-nothing-starts"></a>

Work through these in order, from the project's checkout.

1. **Read the item.** `archon workflow runs --item <key>` shows its runs and outcomes, starts that wait and what each waits behind, whether the hold or the run limit is holding it, and its open asks.
2. **An ask is open.** Nothing that follows a stage starts while its asks are open. `archon workflow attention` lists them.
3. **The hold is set.** `archon workflow status` says so. Withdraw it with `archon hold withdraw`.
4. **A binding is broken or missing.** `archon trigger check` exits nonzero and names the file. `archon pack graph dynamous-community.archon-software-factory` shows every arrow between stages, whether it is active on this install, and which outcomes start nothing.
5. **The item waits on another item.** Its last link run ended `waiting`. The item read lists what it depends on under `Links`, and the run's result names it in `waits_on`. See [items that wait](#items-that-wait).
6. **The item stopped, or it is finished.** `archon workflow attention` lists an item as `stopped`, with the stage, the outcome and one line of why, when nothing moves it: its last run failed, was cancelled or abandoned, left asks or waits that all closed with nothing started after them, or ended where nothing starts and left no ask: an order that was `refused`; a plan that ended `stop`; a split that ended `waiting` on a signal; a link run that ended `none`; a close step that ended `not_closed`. It needs an operator, takes no answer, and stays listed until a run starts on the item again. A failed run stays listed longer, also beside an open ask: until a later run on the item completes, or you abandon the failed run or end the item. It is not listed while its resume or restart waits or runs. An item that is finished is not listed: each stage declares the outcomes that finish its item (`returns.ends`). Those are an order that ended `work_order`, a split that ended `split`, a link run that ended `dropped`, a close step that ended `dropped` or `reshape`, and a backlog drain that ended `off`, `proposed`, `nothing`, `order` or `answered`. The stages that only observe an item (`observes: true`: complexity, landed, remaining, inspect, order-done) never stop, end or move it, whatever they end with. A link run that ended `waiting` is not listed either: the item holds a `depends_on` the engine counts as a wait, and it is woken when what it waits on ends. Nor is a host round, catch-up, land stage or landed check that ended `waiting`: it left a wait on the change's checks, which shows under `Waiting for` and as `overdue_wait` once it is late ([CI waits](#ci-waits)). Read any run's result with `archon workflow get <run-id> --json`.
7. **Its stage is full.** The item read says what the start waits behind. See [how many items run at once](#how-many-items-run-at-once).
8. **A start was admitted and nothing runs it.** The item read shows its state as `unowned`. Run it once with `archon start execute <start-id> --host <host-id>`.
9. **A run on the item lost its process.** One run of a stage works an item at a time, so a dead run holds the item. The item read says when a run's owner is gone and prints `archon workflow resume --run <run-id>` and `archon workflow abandon --run <run-id>`.
10. **You answered through the Web UI or the API.** The server prepares starts only for the host its `ARCHON_TRIGGER_HOST` names. Run `archon trigger drain --host <host-id>`, or install the wake timer.
11. **A label started nothing.** Check `archon workflow wake schedule status --json` and the `observing` part of `archon trigger check`. The label may have been on the issue before the first pass, which starts nothing.

</details>

<details>
<summary><b>Update the pack</b></summary>
<a name="update-the-pack"></a>

Prefer a moment when no start of the pack is queued. A start that is already queued (waiting for capacity, for its item or for its checkout) follows its trigger file when you register it again, so an update that only changes bindings loses no start. A start whose trigger file the update removed still runs as it was prepared, and when the update also removed a setting or an input its stage declared, that start is refused; the refusal is listed in `archon workflow attention`.

```bash
archon workflow status    # lists running runs and queued starts; wait until none is of this pack
archon hold set
```

Wait for running runs too: the start a run owes when it ends is matched against the binding files as they are at that moment. If you must update with runs running or starts queued, note their items first, and after step 4 look in `archon trigger list` for a refused start and start that stage on its item again by hand.

```bash
archon plugin update dynamous-community/archon-software-factory
archon pack bindings dynamous-community.archon-software-factory --repo github.com/<owner>/<name> --apply --dry-run --run-as <user>
archon pack bindings dynamous-community.archon-software-factory --repo github.com/<owner>/<name> --apply
```

Pass every option you wrote the bindings with again: `--config`, `--labellers`, and `--workflow-source`, `--host`, `--run-as`, `--cwd` and `--out` if you used them. Without one, every file it shapes comes out different from the one registered, and the apply replaces them all with files that carry the default. The dry run prints what the apply would add, replace and remove, and changes nothing; it needs `--run-as`, which `archon trigger whoami` prints. The apply then registers the bindings the pack added or changed and removes the ones it dropped, in Archon's triggers directory and in the bindings folder. It touches only files it wrote for this pack and repository. Then:

1. If the apply refuses files because they have no `pack` field, an Archon before 0.19 wrote them, before files recorded the pack that wrote them. When you never edited them by hand, run the apply once more with `--force`: it takes them over and replaces them with the pack's files. Otherwise leave `--force` out: it replaces a file you edited by hand.
2. Bring the event bindings in your sources file in step. The apply does not write that file. For each event file it added or replaced (`...-order-on-label-`, `...-inspect-on-label-`, and the [CI waits](#ci-waits) wakes `...-stage-host-after-checks-`, `...-catchup-after-checks-`, `...-full-run-after-full-run-`, `...-stage-host-after-full-run-`, `...-land-after-checks-`, `...-land-after-branch-green-` and `...-landed-after-checks-`), copy its `binding` object into the sources file in place of the entry with the same `bindingId`, or as a new entry. Delete each entry the apply names as dropped. A watch that is already running read the old file, so restart the [wake timer](#the-wake-timer) job afterwards.
3. Run `archon trigger check` and fix what it reports.

   If `archon pack bindings` refuses a binding that "starts another on the same item", the pack has a binding that starts the stage whose end fires it. `archon validate workflows` does not report that yet (coleam00/Archon issue 7271), so a pack that validates can still be refused here. Nothing was written: report it to the pack, and keep the bindings you have.
4. Run `archon hold withdraw`.
5. Install the [skill](#install-the-skill) again.

The hold keeps a stage from ending in the middle of the update, when half the bindings are new. A run that started before the update finishes on the pack revision it started with.

</details>

<details>
<summary><b>Moving from <code>Wirasm/archon-software-factory</code></b> <sub>only for installs from before 2026-11-26</sub></summary>
<a name="moving-from-wirasmarchon-software-factory"></a>

The pack moved to the `dynamous-community` organization on 2026-11-26. GitHub redirects the old address, so an existing install keeps working and `archon plugin update` still finds it. Its name inside Archon stays `Wirasm/archon-software-factory` until you move the install, and this README names the new owner everywhere. Move it at a moment when no run of the pack is running and no start is queued:

1. `archon hold set`.
2. `archon plugin remove Wirasm/archon-software-factory`, then `archon plugin add dynamous-community/archon-software-factory`.
3. In your project, rename `.archon/packs/Wirasm.archon-software-factory.yaml` to `.archon/packs/dynamous-community.archon-software-factory.yaml` and commit it.
4. Delete the pack's old trigger files from `$ARCHON_HOME/triggers` (their names start with `Wirasm`), and remove its old event bindings from your source's config.
5. Write and register the bindings again as in [setup step 4](#4-write-the-bindings-for-your-repository-and-register-them), with `dynamous-community.archon-software-factory`.
6. `archon trigger check`, then `archon hold withdraw`.
7. `archon skill add --pack dynamous-community/archon-software-factory ~`, to replace the skill (leave out `~` when it is installed in the project).

Items that were under way keep their history. A stage that was waiting on an ask starts from the new bindings when the ask is answered.

</details>

<details>
<summary><b>What is not there yet</b> <sub>the honest list</sub></summary>
<a name="what-is-not-there-yet"></a>

- **Nothing lands without an operator, unless you switch it on.** After a ready change the land gate asks, every time, and says what the project's land policy would have done. The exception is a change you already answered `land` on that came back unchanged ([a ruling is not asked again](#a-ruling-is-not-asked-again)). `land_gate: policy` makes the gate act on the policy ([settings](#policy-files-and-project-settings)). The land stage then merges the change into its landing branch through the forge, when it still merges and the host's checks at its head are green; a change that does not goes back to its builder.
- **The round limit asks; it does not stop.** The pack's stages ask before a start would be refused, so the engine's refusal is never reached. A start refused all the same (a binding file changed by hand, a stage that failed before its ask) is on its receipt (`archon trigger list`) and listed in `archon workflow attention`; it is not among the item's asks, so it takes no answer.
- **The factory waits for checks, not for reviews.** A host round that finds checks still running ends `waiting`, and the engine starts it again when they settle ([CI waits](#ci-waits)). A review that has not arrived is still waited for inside the agent's run, for about fifteen minutes. A host round that ends `waiting` without a pull request and head the forge can name asks an operator instead.
- **A plan that stops leaves no ask.** A plan that ends `stop` shows the item as stopped in `archon workflow attention`, with the reason, and nothing starts until an operator acts. Triage does ask: every judgment that is not `build`, `narrow` or `split` leaves an ask with the reason, and the answer (`build`, `split`, `drop` or `reshape`) starts the link, split or close stage. Nothing runs the shaping itself: after `reshape`, the item has ended, and an operator settles what the comment on the issue names and orders it again.
- **The link stage holds an item only inside a work order.** On an item outside the item's work order it does not wait and names what it would have waited on ([items that wait](#items-that-wait)). What an order states with `depends_on` holds everywhere. Before that shadow goes, an outside blocker that nobody has ordered needs its rule: the link stage is told to ask about it and never to wait on it silently, and that is not measured.
- **A waiting item is told only of an ending.** The link stage starts on it again when the item it waits on lands or ends in one of the ways listed under [items that wait](#items-that-wait). Nothing tells it when that item only sits: an ask nobody answers, a host round that ended `waiting`, an issue closed on the forge by hand. It stays `waiting` and visible until an operator moves the blocker.
- **A link run that ends `fold` or `dropped` starts nothing.** `fold` leaves an ask; `dropped` ends the item.
- **A work order's last stage is not measured yet.** Since 2026-11-26 the [order-done stage](#when-a-work-order-is-done) reports a work order when its last member is done, and proposes a shared branch against the base branch. It has run on scratch orders only: the report on members that landed on the base branch. The path from a shared branch to a merged change has not run on a real order. Not tried either: `send-back` on the land gate's ask for such a change, which starts a builder on the work order's item in a checkout cut from the shared branch. And a member ended by hand, or one ordered into an order that was already reported, starts no report.
- **The label orders one item.** `depends_on` and `items` reach the order stage only through an order file.
- **Nothing enters on its own by default.** Every item starts because an operator ordered it: by hand, with the label, or by approving a [backlog drain](#drain-the-backlog)'s list. `drain: auto` lets a drain order its own picks; it is not meant to be on for a real project yet. Since 2026-12-01 a drain records what it proposed (`sf.drain_proposed`, and `sf.drain_picked` for each issue it picked), so its picks can be compared with what the maintainers then ordered ([`evals/drain`](evals/drain/)). It replaced the survey stage and triage's admit shadow: the admit judgment asked of one issue whether it was safe to start, and on 141 new issues said start for 65, of which the maintainer ordered 1. What to take is a choice among issues, so the drain makes it over the batch.
- **In the host round, rounds that run out over one small finding still ask.** When the host rounds are used up, the ask is raised whatever is left, even a fix of a few lines. The agent that writes that ask also records whether one narrowed round would have settled it ([`.shared/last-round.md`](.shared/last-round.md)): `last_round` in the stage's result, counted as `sf.last_round_would_narrow`. The check stage acts on the same judgment and takes that round once; the host stage records it only, because too few host cases were recorded to judge it.
- **Nothing checks a split's cut before its members start.** As a shadow, since 2026-12-05, the `cut-review` stage starts after each split and reads its cut against the split policy's rule. It records, per member, whether it is one usable outcome, whether one review can verify it, and whether it waits for later with no ruling or signal. It runs as its own stage, so a failed review never fails the split, and nothing acts on it. Read it in the cut-review run's result (`archon workflow runs --item <key>`, then `archon workflow get <run-id> --json`), or count it with `archon metrics sf.split_cut_flagged` and `sf.split_cut_reviewed` (split by `meets_policy`). What settles it is what then happened to the members: re-split by their own triage, sent back for size, or parked without a reason.
- **Commits after the check approved are not checked again.** A host fix, or a merge of the landing branch, goes back to the host round, not to the checks, so the land gate can read a head the checks never read. The gate is told so: since 2026-12-06 a script step before its agent reads the item and git for the commit the last approving check read, the head, and each commit between them: `base-merge`, `host-fix` (written by a build the host round started), or `other`, with the run that wrote it and what started that run. The gate states these in every ask and judges the land policy's checks line from them. They are in the `unchecked` node of the gate's run, and counted as `sf.landgate_unchecked_commits` (split by `moved` and `would`). A shadow measured it first: on 12 of 34 gate runs the head had moved past the approved commit, and on 9 of those the gate did not say so. The step also compares the change's own lines against the landing branch at the head and at the approved commit (`own_unchanged`). When they are the same, or differ only in files the change no longer touches at all, the commits since only brought the landing branch in, and the checks line counts the head as read; any own line that differs, from a new commit or a conflict resolution, still fails it. Nothing checks new own code again: an operator who sees it in the ask decides.
- **There is no shorter path for simple work.** Every item that is built goes through plan, build and the full check rounds. The `complexity` stage judges at triage how complex an item is to get right (`plain`, `ordinary` or `involved`, defined in [`.shared/complexity.md`](.shared/complexity.md)), as a risk label: every ask the delivery and landing stages leave on the item, and the summary attention shows, starts with it. It routes nothing. A shadow from 2026-11-25 to 2026-12-09 found `plain` too rare (3 of 112 items) to support a shorter path, and `involved` a strong early risk signal: no involved item passed its first check, and every replanned item was involved. Asks from triage, split and plan do not show it: triage and split come before the judgment, and plan runs beside it.
- **Split pieces become issues only on a tracker.** With `member_issues` not set, a split files its pieces as issues when the checkout's remote has a tracker, and orders them as text when it has none.
- **The discoveries drain files only on a tracker.** The discoveries drain starts when a change has landed and decides what should become a work item. It files what is worth a maintainer's attention now, however many or few that is, and holds or drops the rest with a reason; its result says where each was filed. With no tracker it writes nothing and an operator files them.
- **A split member that waits on a ruling or a signal starts only when the split runs again,** by an answer or by hand. A member that waits on another member or another item starts by itself when that lands. The members take the split item's landing branch from the engine.
- **Changes built side by side can conflict.** A change that was ready stops merging when a sibling lands first. The land gate names the other open changes that touch the same files and proposes which land first, and an answer `land` accepts that order; nothing brings the later one up to date before its land is refused and it goes back to its builder. Nothing builds members of one work order on the same files one after the other yet: the link stage names the ones it would build first as a shadow (`would_follow`), and the order-done report sets that beside the conflicts that happened. It acts once it names most of the pairs that conflicted and few that did not. (The landed check used to name such siblings as a shadow. It named one in 41 runs and missed six of seven real conflicts, so it was removed.)
- **A work order's last landing names its branch by hand.** Every stage reads where it lands from `$BASE_BRANCH`, which the engine sets from the item's recorded landing branch. On a work order's own item that is the members' shared branch, while the change that lands it targets the base branch, so the order-done stage passes the base branch to the land gate and the gate to the land stage as `land_on`. When that change goes back to a builder (behind, or returned), the round after it reads the shared branch again and the land stage stops with an ask naming both branches.
- **An item is not done while its issue holds work for it.** After a landing, the work-left check (`remaining`) reads the issue the item was ordered from. A change that closes its issue closes it when it lands, so a closed issue, or an item ordered from none, ends as before. An issue still open (the change only referred to it, as the first of two planned changes does) goes to an agent (`@judge`), which reads the issue, the landed change, the item's plan and its answers and rulings. When the plan or a ruling names the next change, plan starts again on the item with it (`next`). When something remains that nothing names, it leaves an ask that names the open issue and what remains: `continue` plans it on the item, `leave` changes nothing. An issue kept open on purpose, such as a PRD waiting for its verdict, with nothing left for the item, is `done`. A work order and its members are left to [order-done](#when-a-work-order-is-done), which reports what the order left open. It reads the issue's state from the forge, never the change's text: on a project whose base branch is not the forge's default branch, the forge closes no issue when a change lands, so every landing from an issue reaches the agent.
- **After a landing, a break starts work by itself.** When the landed check finds the change broke its branch, its work order is ordered as a new item, `<key>-fix-<n>`, which depends on the landed item and goes through the factory on its own: it shows in attention when it stalls, and its merge is recorded on it. The landed item's history stays as it was. When the branch is red and the failure is not the change's, or the check cannot tell whose, the branch gets a [repair](#a-red-landing-branch-one-repair-and-nothing-else-lands), and nothing else lands until it is green. When the checks that would prove the merge are still running, it ends `waiting` and starts again when they finish ([CI waits](#ci-waits)). When it reads `not_landed`, or still `waiting` after it waited once, or no repair could be opened, it leaves an ask: `fix` orders the work order, `dismiss` leaves it. `clear` and `none` are only recorded. Whether the repair's work order leads its builder to the clashing merges has not run on a real red branch yet.
- **Screenshots are not proven yet.** The review and the product review may store a screenshot with `archon forge attachment.put` and put its link in a finding, and the report embeds it. No real report has carried one so far.

</details>

## Contributing

Every stage, step and outcome carries its own words for the Console. [CONTRIBUTING.md](CONTRIBUTING.md) says how the branches work and what a change brings with it.

To check that a change keeps what already works, rerun the eval sets in [`evals/`](evals/) and compare with the baselines stored there. The `eval-review` workflow runs the review stage on stored builds and scores it; [`evals/README.md`](evals/README.md) says how to run each set and how to add cases of your own.

## License

[MIT](LICENSE)
