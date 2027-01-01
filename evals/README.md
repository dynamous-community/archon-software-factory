# Evals

Each folder here is one set of cases a stage is measured against. They answer one question for anyone changing the factory: does my change keep what already works?

A set's `results/` folder holds its past runs: when, on which models and pack commit, the score in the set's own terms, and what it showed. Those are the baselines. Run the set again after a change and compare.

| Set | What it measures | How to run it |
| --- | --- | --- |
| `review/` | The review stage: returns the flawed builds naming the defect, approves the sound ones | The `eval-review` workflow, below |
| `review/archon/` | The same, on factory builds of `coleam00/Archon` that our checks missed | `eval-review` with `--input set=archon` |
| `triage/` | Triage lands where the maintainer did on 28 community issues | By hand: run `triage` on each item in `items/`, compare with `key.json` |
| `plan/` | Plan's smallest option matches the small shape that worked | By hand: run `plan` on each item against the code before it was built |
| `admit/` | Whether an item may start without an operator (shadow) | By hand, as `backtest-2026-11-16.md` describes |
| `drain/` | The drain picks what the maintainers then ordered | `bun evals/drain/backtest.ts`; see its README |
| `models/` | Replays past check rounds on other models | `evals/models/bench.sh`; see the script's header |
| `replay/` | What the review and the verdict make of any recorded check round, later rounds included | `evals/replay/replay.sh`, below |
| `rounds/` | What the judging agents cost per round on an install, and how often their output was refused | `bun evals/rounds/rounds.ts <archon.db> <from>`; see its README |
| `overrules/` | Every time an operator did something other than what a stage returned | Not run; read, and added to |

The scripts start their runs with `archon workflow try --source <this pack>`, each in a scratch Archon home that takes the install's `config.yaml`. A default assistant set only for your user (`archon ai default --scope user`) is not in that file, and a start with no provider for a node is refused, so give a run config (`--config`) that names one, such as `assistant: claude`, or a provider for every role.

`build/` and `landgate/` hold policies written for measurements, and `graph/` a one-off script; they have no cases of their own.

## Tried and dropped

Judgments that ran beside the factory and were taken out. Read this before you build one again.

- **Is this issue safe to start?** (admit, asked about one issue). It said yes to 65 of 141 new issues; the maintainer ordered 1 of those. What to take is a choice among issues, so the drain makes it over the batch.
- **How hard is it to get right?** (complexity, at triage). 3 of 112 items were plain, too few for a shorter path. No item it called involved passed its first check, and every replanned item was one, but nobody acted on the label.
- **Which changes will conflict?** The link stage's guess within one order named 55 pairs, of which 14 conflicted. The landed check's guess missed 6 of 7.
- **Is this split cut well?** It could not tell the members that went around several times from the rest. What made those hard was a rule decided in several places.

## Running the review eval

`eval-review` runs the pack's own review stage, included as the check round includes it, on each stored build, and scores the verdict against `key.json`. A build keyed `return` passes when the review returns it and an agent judges that a finding names the keyed defect. A build keyed `approve` passes when the review approves it. `undecided` builds are not scored. Each case is its own child run, in its own worktree, with the build applied as one commit on its base.

It must not reach a real repository. Run it in a scratch clone whose `origin` is a local mirror, so nothing the review does can push to or post on the real one:

```bash
git clone --bare https://github.com/Wirasm/jelly.git /tmp/eval/jelly.git
git clone /tmp/eval/jelly.git /tmp/eval/jelly
cd /tmp/eval/jelly
archon project add --path .
archon workflow try --workflow eval-review --source <this pack> --project jelly --no-worktree \
  --input cases="58-A 46-C"
```

`project add` registers the clone once, under its folder's name; `workflow try` follows the run to its end.

For the Archon cases, clone `coleam00/Archon` the same way and add `--input set=archon`.

- `cases` is `scored` by default (every case keyed approve or return), `all` to run the undecided ones too, or a list of case ids.
- The review runs on whatever `@reviewer` resolves to in your config, and the grading on `@judge`. To compare models, run the set once per config (`--config <file>`).
- The run's result has the score and one line per case; the same report is written to `eval-review.md` in the run's artifacts.
- Each scored case records `sf.eval_review_pass` (1 or 0, subject `<set>/<case>`). Its `instrument` is a hash of the review prompt and the pack's review policy, so a changed prompt never replaces the records of the old one. `archon metrics sf.eval_review_pass --by-model review__review` gives the pass rate per review model, and `--by-dimension expect` the returns and approvals apart.
- A case costs one review and at most one short judgment. Two jelly cases (58-A, 46-C) on Sonnet cost $0.46 and took 41 seconds; Opus or a Codex reviewer costs more, and a case where the review runs the software takes longer. The jelly set has 41 scored cases of 53, the Archon set 8; run a few first.
- The child worktrees stay after the run, as every isolated child's do. Remove them with `archon isolation cleanup`, or run in a scratch `ARCHON_HOME` and delete it.

When you have a run worth keeping as a baseline, write it to `review/results/<date>-<what>.md`.

## Replaying a recorded check round

`eval-review` reviews a build as if it were checked for the first time. `evals/replay/replay.sh` replays a real round of an item from an install's records, with what earlier rounds returned and what an operator had answered:

```bash
evals/replay/replay.sh ~/.archon/archon.db <stage-check run id> <project checkout> <this pack> /tmp/replay/1 \
  --config "$PWD/.pack/models/recommended.yaml"
```

The result holds the fresh review and two verdicts: `fresh` on that review, and `recorded` on the review the round really had. The second holds everything but the verdict still. Nothing scores them: say before the run which defect must be named, or which must not, then read the findings. Replays are not deterministic: the same round can come back with other findings, so run a case twice, and once on the old pack when it misses something. `review/results/2026-12-07-rare-inputs-check-rounds.md` is an example.

The install's records hold real work, so keep the output where you would keep those.

## Adding your own cases

A case is a real change with a verdict you can back with evidence: a test that fails, a command and its output. For the review set:

1. Put the item as the stage was given it in `items/`, and the change as a diff against its base in `builds/`.
2. Add it to `key.json`: `id`, `item`, `patch`, `expect` (`approve`, `return` or `undecided`), `why` (the defect, or what makes it sound, in one or two sentences), and `base` when it differs from the key's.
3. A project with its own cases can keep them in a folder of the same shape and add a set to `eval-review`'s `cases` node.

The overrule log is where new cases come from: each entry is a stage verdict someone found wrong, with the change it judged and why. An overrule that held up is a case with its verdict already argued. Harder cases are worth more than more cases.
