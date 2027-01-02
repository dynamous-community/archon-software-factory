// What a change itself does: the lines a head adds and removes on top of the landing branch,
// file by file, without context lines. A merge of the landing branch moves context and changes
// nothing the change does, so two heads with the same lines are the same change. Catch-up
// compares the head before and after a builder brought it up to date; the land gate compares
// the head an operator ruled on with the head it reads now. It judges nothing.
//
// A file the change touched before and no longer touches at all is `dropped`: the head now
// holds the landing branch's version of it, as when a merge took the landing branch's
// deletion of a file or its version of a test the change had also edited. The change only
// shrank there and adds nothing no one read, so every reader counts a dropped file as the
// same change. Whole files only: a file the change still touches with other lines than
// before is in `files`, even when it only lost lines, because a dropped line inside a file
// the change keeps (a guard beside the code it guards) changes what the rest of it does.
//
// `contentOf` names what a change does with one id, for a reader that keeps it to compare with a
// later head.
//
// `commitsSince` lists what came onto a change since a commit, for the same readers.
//
// Runs git in the current directory: the stage's checkout.

const git = (...args: string[]) => {
  const ran = Bun.spawnSync(['git', ...args]);
  return { ok: ran.exitCode === 0, out: ran.stdout.toString(), err: ran.stderr.toString().trim() };
};

// What `head` does to each file on top of `onto`: its lines in the order the diff gives them, since
// the same lines in another order can do something else.
function ownLines(head: string, onto: string): { files: Map<string, string[]> } | { error: string } {
  const base = git('merge-base', head, onto);
  if (!base.ok) return { error: `no common commit of ${head} and ${onto}: ${base.err}` };
  const diff = git('diff', '--no-color', '--no-ext-diff', '--full-index', '-U0', base.out.trim(), head);
  if (!diff.ok) return { error: diff.err };
  const files = new Map<string, string[]>();
  let file = '';
  let content = '';
  const add = (line: string) => files.set(file, [...(files.get(file) ?? []), line]);
  for (const line of diff.out.split('\n')) {
    if (line.startsWith('diff --git ')) file = line.slice(11).split(' b/').pop() ?? '';
    else if (line.startsWith('index ')) content = line.slice(6).split(' ')[0].split('..')[1] ?? '';
    else if (line.startsWith('+++ ') || line.startsWith('--- ') || line.startsWith('@@')) continue;
    else if (line.startsWith('+') || line.startsWith('-')) add(line);
    // A binary file has no lines: the id of its content says what the change makes it.
    else if (line.startsWith('Binary files ')) add(`binary ${content}`);
    // Mode changes, renames and new or deleted files are part of the change too.
    else if (/^(old mode|new mode|new file mode|deleted file mode|rename from|rename to) /.test(line)) add(line);
  }
  return { files };
}

/**
 * The files whose own lines differ between two heads of a change, each against `onto`:
 * `files`, those the change touches at `after` with other lines than at `before`, and
 * `dropped`, those it touched at `before` and no longer touches at `after`. The change itself
 * is the same, or only shrank toward `onto`, when `files` is empty. `error` when either head
 * cannot be compared: then nothing can be said to be the same.
 */
export function ownDiffers(before: string, after: string, onto: string): { files: string[]; dropped: string[] } | { error: string } {
  const was = ownLines(before, onto);
  const is = ownLines(after, onto);
  if ('error' in was) return was;
  if ('error' in is) return is;
  const differs = [...new Set([...was.files.keys(), ...is.files.keys()])]
    .filter(file => was.files.get(file)?.join('\n') !== is.files.get(file)?.join('\n'));
  return { files: differs.filter(file => is.files.has(file)), dropped: differs.filter(file => !is.files.has(file)) };
}

/**
 * One id for what `head` does on top of `onto`, down to the order of its lines, its whitespace and
 * the content of binary files. A merge of `onto` that git made by itself keeps the id. Empty when
 * the change does nothing.
 */
export function contentOf(head: string, onto: string): string {
  const run = (args: string[], stdin?: Uint8Array) => {
    const ran = Bun.spawnSync(['git', ...args], { stdin });
    if (ran.exitCode !== 0) throw new Error(`git ${args[0]}: ${ran.stderr.toString().trim()}`);
    return ran.stdout;
  };
  const base = run(['merge-base', head, onto]).toString().trim();
  const diff = run(['diff', '--no-color', '--no-ext-diff', '--no-textconv', '--no-renames', '--full-index', '--binary', '-U0', base, head]);
  return run(['patch-id', '--verbatim'], diff).toString().split(' ')[0].trim();
}

export type Commit = { sha: string; subject: string; author: string; kind: 'base-merge' | 'other' };

/**
 * The commits on the change's own first-parent line after `from`, oldest first. `base-merge`: a
 * merge whose merged-in side is on the landing branch, which is at `tip`. Null when `to` does not
 * contain `from`: the branch was rewritten, or never had it.
 */
export function commitsSince(from: string, to: string, tip: string): Commit[] | null {
  const contains = (commit: string, head: string) => git('merge-base', '--is-ancestor', commit, head).ok;
  if (!contains(from, to)) return null;
  return git('rev-list', '--reverse', '--first-parent', '--parents', `${from}..${to}`).out.split('\n').filter(Boolean).map(line => {
    const [sha, , ...merged] = line.split(' ');
    const [subject, author] = git('log', '-1', '--format=%s%x00%an', sha).out.trim().split('\0');
    return { sha, subject, author, kind: merged.length && merged.every(side => contains(side, tip)) ? 'base-merge' : 'other' };
  });
}

/** What whoever made this merge wrote beyond git's own merge; empty when nothing, null when unread. */
export function handWritten(merge: string): string | null {
  const shown = git('show', '--remerge-diff', '--format=', merge);
  return shown.ok ? shown.out.trim() : null;
}
