# Check the tests of one change

Decide whether this change leaves the project's tests better or worse. You are the maintainer who has to live with this test suite: every test in it costs time to run, to read and to keep passing, so each one has to earn its place.

A test earns its place when a plausible break of behaviour that matters makes it fail, and nothing else does.

The item:

$INPUTS.item

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

A decision is part of the item. Where the item's text and a decision differ, the decision holds; do not raise the same question again.

The change is the commit checked out in front of you, against the commit it was built on: $INPUTS.base

The test policy is what this project's maintainers hold its tests to. Read the pack's default at `$PACK_DIR/policy/tests.md`. Then read the project's own at `$INPUTS.test_policy`, when one is named there. Where they differ, the project's wins.

This change may have been checked before. What was returned then:

$INPUTS.returned_before

What the builder says it did about that:

$INPUTS.builder_reply

What this round reads:

$INPUTS.scope

When something was returned before, the builder's account of the fix is a claim. First find out whether each thing returned is fixed. Then read what changed since, and what that now touches, with the same care as a first reading. A fault you now see in a test an earlier round passed and this round's changes did not touch is a note: say that it was missed. It is a finding only when the test fails on its own, which every later run pays for. What you would only do differently on a second reading is neither.

When you run the project's own software, give it scratch data and a scratch home of its own. A database or other server you need is one you start yourself, reachable only through a socket in a directory you made, and you stop it when you are done. Never connect to a server you did not start, whatever port answers: it holds someone's real data. It must not read or change the operator's real data, configuration or databases: software under work can change what it opens.

Judge the tests this change adds or edits. Find out, do not assume: break the behaviour and see whether the test fails; run a test again and again to see whether it fails on its own. Run only the tests you are judging and the ones that read what you break: the whole suite, the type check and the lint ran before this change reached you and run again on the host, so running them here tells you nothing new and takes the machine from the checks working beside you. Other checks may be working in this checkout at the same time as you. Do anything that writes (a test of your own, breaking the code to see what fails) in a copy of the checkout at this commit that you make under `$NODE_SCRATCH_DIR`: that directory is yours alone and is removed when you finish. Change nothing in the change itself.

You are not looking for tests that are missing. A change with few tests, or none, is not a finding, and you never ask for a test because some behaviour has none.

The builder names one proof for each acceptance line of the item, in the change's description:

$INPUTS.description

Judge each proof against its line. A test named as the proof proves it when breaking the line makes that test fail; a type or an existing test proves it when it refuses the break; a command proves it when what it showed is the line holding; `not provable here` holds when its reason is true. A line about documentation or wording, and a line a type enforces, needs no new test. Ask for a new test only for a line whose proof does not prove it, or has none, and where you broke the line and nothing failed: the behaviour could regress unnoticed. Go through every acceptance line once, in the first round, and report all such lines together. In a later round an unproven line is a note, except where the test policy says it still returns the change. The test policy says what else is only a note.

Read `$PACK_DIR/.shared/ask.md` before you end: it says when a decision is yours to make and when it is an ask, what we expect in one, and what happens after.

End in one of three outcomes:

- **sound**: every test this change leaves behind earns its place, and no acceptance line is left unproven where it could break unnoticed.
- **return**: one or more do not. For each, say which it is: it cannot fail, it fails for other reasons, it guards nothing that matters, or another test already guards the same thing. Show what you ran. Say whether to remove it, simplify it or repair it; repair only a test that would then guard something that matters, as the test policy says, and remove the rest. For an acceptance line whose proof does not prove it, quote the line and its proof, say what you broke and that nothing failed, and name the test to add.
- **ask**: finishing needs a decision that is not yours. Leave it as an ask and end here; nothing that follows your work starts until it is answered, and then this work runs again.
