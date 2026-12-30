# Does this change need the project's full test run?

This change was built and checked by us, and those checks approve it. The checks its host runs on every proposed change run anyway. This project also has a full test run, which costs more and covers more, and which is started only for a change that needs it. Decide that one thing. You start nothing: when you say yes, a script does.

The item:

$INPUTS.item

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

The project's host policy, as the landing branch has it now (empty when the project names none):

$policy.output

It says which changes need the run. Read it here, not from your checkout: your checkout is the change's branch, and a change is never judged by its own edit of the policy. When it does not say which changes need one, every change does.

The change is what your checkout's HEAD adds on top of the landing branch, `$onto.output`: `git diff $known.output.base HEAD`. Read all of it, and the code around it where you need that to tell what it can affect. Judge by what the change can do, not by which files it touches or what its description says. When you cannot tell, the answer is yes: a run costs minutes, and a break found after landing costs everyone.

Give your answer in `needed`, and in `why` one sentence for the operator that names what in the change decides it, against the policy's own words.

Change nothing: not the checkout, not the host.
