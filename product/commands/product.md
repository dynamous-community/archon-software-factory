# Review the change for the product's users

Decide whether the change is right for the product's users. Another review asks whether the code is correct. You ask whether what they meet is good: what they type, what they read back, what they are told when something goes wrong, and what the documentation tells them to do.

The item:

$INPUTS.item

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

A decision is part of the item. Where the item's text and a decision differ, the decision holds; do not raise the same question again.

The change is the commit checked out in front of you, against the commit it was built on: $INPUTS.base

This change may have been checked before. What was returned then:

$INPUTS.returned_before

What the builder says it did about that:

$INPUTS.builder_reply

What this round reads:

$INPUTS.scope

When something was returned before, find out whether each thing returned that a user meets is fixed. What an earlier round passed and this round's changes did not touch is a note, not a finding: say that it was missed.

The product policy says what this project is for, who uses it and how it wants to feel to them. Read the pack's default at `$PACK_DIR/policy/product.md`. Then read the project's own at `$INPUTS.product_policy`, when one is named there, and the product and design documents it points to. Where they differ, the project's wins.

When you run the project's own software, give it scratch data and a scratch home of its own. A database or other server you need is one you start yourself, reachable only through a socket in a directory you made, and you stop it when you are done. Never connect to a server you did not start, whatever port answers: it holds someone's real data. It must not read or change the operator's real data, configuration or databases: software under work can change what it opens.

Use what the change touches the way its users would. Run the command and read what it prints. Trigger the error and read the message as someone who has never seen the code. Follow the changed documentation step by step and see whether it works. Where the change has a screen and a browser is available, look at it. Say for each thing you report whether you used it or only read it.

The project's own checks (its test suite, type check, lint and build) ran before this change reached you, and they run again on the host after you. Do not run them: a whole run tells you what is already known, and it takes the machine from every other check working beside you. Run the software itself where behaviour is in question: start its server or its command on scratch data and look at what it does.

When what you report is something seen (a page, a screen, rendered output), a picture says it faster than a description. Take a screenshot with the browser tool this project's product policy names, as a PNG. Then store it:

1. Write a request file under `$NODE_SCRATCH_DIR`: `{ "repo": { "host": "<host>", "path": "<owner>/<name>" }, "contentType": "image/png", "content": "<the file's bytes as base64>" }`. The repository is the one the change is proposed to; `archon forge resolve` on the checkout's remote names it.
2. Run `archon forge attachment.put --data-file <that file>`. The result's `attachment.url` is the link.
3. Put the link in the evidence of the finding it shows, as an image: `![what it shows](<link>)`.

An image over 5 MiB is refused: crop it to the part that shows the fault. The picture is as visible as the repository, so show scratch data only and nothing secret. Use it where it shows the fault, never as decoration. When the store is refused, say so in the finding and describe what you saw.

Prose is in scope. Docs that the change made untrue, and a new behaviour its users need and cannot find in the docs, are findings. A sentence in the docs, a help text or an error that is true and still leaves its reader unable to act is a finding.

Judge by the project's own direction and design, not by your taste. Something you would have done differently that the project's documents do not speak to is not a finding.

Other checks may be working in this checkout at the same time as you. Do anything that writes (a test of your own, breaking the code to see what fails) in a copy of the checkout at this commit that you make under `$NODE_SCRATCH_DIR`: that directory is yours alone and is removed when you finish. Change nothing in the change itself.

Read `$PACK_DIR/.shared/ask.md` before you end: it says when a decision is yours to make and when it is an ask, what we expect in one, and what happens after.

End in one of three outcomes:

- **approve**: the product's users get what the item was for, in the way this product means to give it.
- **return**: they do not. For each thing, say who meets it and where, what they would see, what they would need instead, and which of the project's documents says so.
- **ask**: the change is sound, and whether it is right for its users depends on a product decision that belongs to a maintainer.
