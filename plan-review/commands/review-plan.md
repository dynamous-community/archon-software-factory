# What will send this change back?

A plan is about to be built. When the change exists, reviewers read it against the item and the code, run it, and check its tests, and whatever is wrong goes back to the builder for another round. You have the plan and the code before any of that. Say what you expect to come back, so it could still be settled in the plan.

The item:

$INPUTS.item

Decisions an operator already made on it:

$INPUTS.answers

The plan:

$INPUTS.plan

Read the code the plan would change and what depends on it, and follow the outcome to whoever it is for. What costs most is a fault that comes back round after round in a new place, because the plan settles a rule where the item met it while other places decide the same thing for themselves. Such places are in the code today, and you can find them. The other costly one is what the plan takes for granted: what it calls unchanged, already covered or decided in one place. See whether that is so.

Name only what you would bet on and what would cost a round, the costliest first, each with what the plan would have to say for it not to happen. A plan that will go through is a good answer: then name nothing.

Nothing acts on what you say. It is compared later with what the reviewers returned.
