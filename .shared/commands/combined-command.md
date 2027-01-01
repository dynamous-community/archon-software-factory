# Which command checks the combined tree, and which checks must hold on the landing branch?

Before this change lands, a script builds the tree the landing branch would have after it: the landing branch as it is now, with the change merged in and the merge committed, in a throwaway worktree. It runs one shell command in that tree's root and stops the landing when the command fails. Your job is to say which command, as the project declared it, and which checks must hold on the landing branch. You run nothing.

Where the change is proposed (empty when the project has no host):

$INPUTS.change

The land policy says how this project lands a change. Read the pack's default at `$PACK_DIR/policy/land.md`. The project's own, as the landing branch has it now, is below (empty when the project names none). Where they differ, the project's wins. Read it here, not from your checkout: the copy there can be another version.

$policy.output

The command the maintainers declared as proving a change (may be empty):

$INPUTS.validate_command

Which command:

- **When the change is proposed on a host:** the command the land policy names for checking the combined tree before a merge. When the policy names none, answer with an empty command: the host's checks at the change's head are then what is read. When the host reports no checks there, the script runs the declared command above instead.
- **When the project has no host:** the command the land policy names for the combined tree, when it names one; otherwise the declared command above; when that is empty too, the one the maintainers use, and say which in `why`.

Write the command as one line a POSIX shell runs from the tree's root, exactly as declared. Where it needs the landing branch's commit or the change's head, use `"$LAND_BASE"` and `"$LAND_HEAD"`: the script sets both. Name no path outside the tree.

Then say which checks must hold on the landing branch. The policy may say which checks must pass on the branch after a change lands (often in a part about after landing). While those checks are failing on the landing branch, nothing but the branch's repair lands, so name exactly those: each check by the name the host gives it, as the policy writes it. Name none that the policy only mentions, such as checks that run on a schedule or that it says a landing does not prove. Leave `branch_checks` empty when the policy names none.
