# Would one narrowed round settle it without asking?

With `narrowed-round`, the stage sends the change back once more by itself, with `narrowed_to` as what the builder is given, and the ask you wrote is not raised. It does that once since the item was last planned; after that it always asks. With `ask`, the ask is raised. Nothing you say here is shown in the ask.

Answer it in `last_round`, after you have read every round and decided your ask.

**`narrowed-round`** when all of these hold:

- what is left is one finding, or a few, and each is settled by a change of a few lines that you can name: often removing something an earlier round added;
- the fix follows from the finding's own words: the builder needs no decision to make it;
- nothing left is a decision: no check left an ask, no two checks disagree on what the item requires, and the builder refused no finding;
- no operator has already answered a rounds-used-up ask on this item since it was last planned. A narrowed round is taken once.

A finding of the same kind as an earlier round's does not rule it out, when the small fix closes the kind, for example by removing the guard or the case that keeps producing it.

**`ask`** otherwise: what is left needs a different design or a wider change, the fixes would add more than they remove, or an operator's choice is open.

`narrowed_to` is what the builder is given with `narrowed-round`: every finding that is left, each with the fix you would ask for, and that nothing else in the change is touched. It carries every finding; leaving one out is a decision for the operator, so that is `ask`. Empty with `ask`.

`lines` is how many lines you expect that fix to add and remove, together; 0 with `ask`. It is compared later with what that round really changed.

`why` says in one or two sentences what decided it.
