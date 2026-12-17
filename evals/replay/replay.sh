#!/bin/bash
# Replay one recorded check round with a pack's review and verdict (the eval-round workflow).
#
#   replay.sh <archon.db> <stage-check run id> <project checkout> <pack dir> <out dir> [archon workflow try flags]
#
# It reads the database read-only. The round runs in a scratch clone under the out dir that
# holds only the round's commit and the branch it was built on, with an origin of its own, and
# in a scratch ARCHON_HOME that takes the config and plugins beside the database. Give paths in
# the flags in full. SETUP, when set, is a command run in the clone first, such as
# "bun install --frozen-lockfile". The result is <out dir>/result.json.
set -euo pipefail
[ $# -ge 5 ] || { sed -n '2,10p' "$0"; exit 2; }
DB=$1; FROM=$(cd "$(dirname "$1")" && pwd); RUN=$2; mkdir -p "$5"; OUT=$(cd "$5" && pwd); PROJECT=$(cd "$3" && pwd); PACK=$(cd "$4" && pwd); shift 5
[ -e "$OUT/repo" ] && { echo "$OUT already holds a replay; give an empty directory"; exit 2; }
python3 -I "$(dirname "$0")/../models/extract.py" "$DB" "$RUN" "$OUT"
meta() { python3 -I -c 'import json,sys; m=json.load(open(sys.argv[1])); print(m.get(sys.argv[2]) or m["policies"].get(sys.argv[2]) or "")' "$OUT/meta.json" "$1"; }
BASE=$(meta base); COMMIT=$(meta commit); POLICY=$(meta review_policy)
[ -n "$BASE" ] && [ -n "$COMMIT" ] || { echo "run $RUN recorded no base or commit"; exit 1; }
fetch() { git -C "$1" fetch -q --no-tags --upload-pack='git -c uploadpack.allowAnySHA1InWant=true upload-pack' "$PROJECT" "$2"; }
git init -q --bare "$OUT/origin.git"; fetch "$OUT/origin.git" "$BASE:refs/heads/base"
git init -q "$OUT/repo"; git -C "$OUT/repo" remote add origin "$OUT/origin.git"; git -C "$OUT/repo" fetch -q origin
fetch "$OUT/repo" "$COMMIT"; git -C "$OUT/repo" checkout -q --detach "$COMMIT"
cd "$OUT/repo"; [ -z "${SETUP:-}" ] || bash -c "$SETUP"
export ARCHON_HOME=$OUT/home; mkdir -p "$ARCHON_HOME"
# The install's own provider settings and plugins, as the recorded round had them.
[ ! -f "$FROM/config.yaml" ] || cp "$FROM/config.yaml" "$ARCHON_HOME/"; [ ! -d "$FROM/plugins" ] || ln -s "$FROM/plugins" "$ARCHON_HOME/plugins"
args=(--input "base=$BASE"); [ -z "$POLICY" ] || args+=(--input "review_policy=$POLICY")
for f in item answers plan returned_before builder_reply earlier_rounds sizes; do [ ! -s "$OUT/$f.md" ] || args+=(--input-file "$f=$OUT/$f.md"); done
for f in review tests product; do args+=(--input-file "recorded_$f=$OUT/live-$f.json"); done
# The scratch home knows only the clone, registered here as the run's project.
PROJECT_ID=$(archon project add --path "$OUT/repo" --json 2>> "$OUT/run.log" | python3 -I -c 'import json,sys; print(json.load(sys.stdin)["project"]["id"])')
# `--json` returns once the start is admitted; `workflow wait` then blocks until the run ends.
archon workflow try --workflow eval-round --source "$PACK" --project "$PROJECT_ID" --no-worktree "${args[@]}" "$@" --json </dev/null > "$OUT/run.out" 2>> "$OUT/run.log" || { tail -5 "$OUT/run.log" "$OUT/run.out"; exit 1; }
ID=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["runId"] or "")' "$OUT/run.out")
[ -n "$ID" ] || { echo "the start was not admitted"; cat "$OUT/run.out"; exit 1; }
archon workflow wait "$ID" --json </dev/null >> "$OUT/run.out" 2>> "$OUT/run.log"
archon workflow result "$ID" --project-of "$ID" --json | python3 -I -c '
import json,sys
r = json.load(sys.stdin)
if r["status"] != "completed": sys.exit("run %s ended %s; its log is in %s/home/logs" % (r["id"], r["status"], sys.argv[1]))
json.dump(r["result"]["value"], sys.stdout, indent=1)' "$OUT" > "$OUT/result.json"
echo "$OUT/result.json"
