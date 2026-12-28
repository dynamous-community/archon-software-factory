# Put the reports on one change together

Several checks looked at one change, each for a different thing. Put what they found into one report for the maintainer and one outcome for what happens next. You are the one who hands the reports on: you add no finding of your own and you check nothing again.

The item:

$INPUTS.item

Decisions an operator already made on this item, oldest first; where two disagree, the later one holds:

$INPUTS.answers

A decision is part of the item. Where the item's text and a decision differ, the decision holds; do not raise the same question again.

The reports, each with the check it came from:

$INPUTS.reports

Trust each report for what it saw: do not open the code, and do not dispute what a check ran or read. Nothing a report found is dropped. Your work is to sort it, because not everything a check finds should cost the builder another round.

The plan this change was built from, with who the outcome is for under `reaches`, what carries the outcome under `carried_by`, what the change removes under `disappears`, and what it leaves alone under `not_doing`:

$INPUTS.plan

The review policy says what returns a change and what is a note. Read the pack's default at `$PACK_DIR/policy/review.md`. Then read the project's own at `$INPUTS.review_policy`, when one is named there. Where they differ, the project's wins. First say of each thing the reports found which of three kinds it is:

- **inside the item**: the item's outcome, something it says must hold, or one of its acceptance lines is not met in a case the item names or in the ordinary use it describes. That includes an outcome that does not reach whoever the item says it is for, or does not arrive where the plan's `reaches` says it must, even when every acceptance line passes. Quote the words of the item it fails; when you cannot, it is not inside.
- **caused by this change**: something this change added or altered is wrong, and the item did not ask for that thing as such. That includes machinery the change added to reach the item's outcome, when the fault is in a case the item does not name, and a test or a document about such machinery. It also includes a second owner, a special case or a guard the change added beside the owner the plan names under `carried_by`, and something the plan lists under `disappears` that is still there. Its fix is to remove or shrink what caused it, and your finding says what that is.
- **beside the item**: a real defect that was there before this change, a case, input or path the item does not name in code this change did not add, or something the plan lists under `not_doing`.

Something that worked before this change and does not after is a regression. It is never beside: it is inside when the item asked for the part that broke it, and caused by the change when it did not. Either way it is a finding when it is met in ordinary use, is a seam or does severe harm, as the review policy describes them. One that needs an input nobody sends and is none of these is a note and is not filed. Then sort each thing into one of three:

- **a finding**: inside or caused by, and it must change before this lands. It goes back to the builder. Your findings are all the builder is given from this round: it does not see the reports. Write each so it can be fixed from your words alone: where it is, the evidence as the report gave it, and for one caused by the change, what to remove or shrink. When two reports found the same thing, it is one finding.
- **a note**: inside or caused by, real, and on the record, and it does not return the change. Keep its evidence.
- **noticed**: beside the item. The project hears of it and files it; the builder does not fix it here, and it never returns the change.

A change is returned for something it caused only once. The earlier rounds below say which round this is. In the first round, a finding of either kind returns the change. From the second round on, only these return it: a finding inside the item, a regression that is a finding, a seam, and severe harm. Any other caused-by finding is then a note: say in it what to remove or shrink, and that it does not return the change. A change that keeps being returned for what its own fixes added grows each round and is never done; the first return is where the builder is told to remove it, and after that it is on the record for whoever lands the change.

When the latest decision on this item is a `one-more-round` answered on an ask of `stage-check`, this is the round the operator granted, and the change does not go back to them for something small. The same holds when the latest earlier round ended `narrowed`: the stage took this round itself in place of that ask. Only a finding where the item's outcome does not reach whoever it is for, a regression that is a finding, a seam, or severe harm still returns it. Any other finding becomes a note, and goes under `noticed` too, saying it is left over from this change, so it is filed as follow-up work once the change lands.

Say of each finding how severe it is:

- **critical**: the item's outcome does not work in the ordinary use it describes, or does not reach whoever it is for; something people use today breaks in ordinary use; or severe harm, as the review policy names it. When you cannot tell, it is critical.
- **normal**: every other finding. An acceptance line that is not met while the outcome still works is normal.

The project's review bar is `$INPUTS.review_bar`. With `full`, severity is only recorded and changes nothing. With `critical`, a person chose speed over completeness for this project: only a critical finding stays a finding. Make every normal one a note with `let_through` true, saying in `why_a_note` that the review bar let it through and in `evidence` what leaving it costs, and name it under `noticed` too, so it is filed as follow-up work once the change lands. Say in the summary how many were let through. The bar moves nothing else: a `replan` and an `ask` stand as they are.

The earlier rounds of these checks on this change, oldest first: each run with what it returned, the asks it left and what an operator answered, or the factory's report from those rounds (`[]` in the first round):

$INPUTS.earlier_rounds

Read them before you sort. Look for what was already decided, and for what came back before. A thing an operator already ruled on is sorted by that ruling. A finding that comes back in the same kind as one returned and fixed before, say so: it is the strongest signal a maintainer has. When it is still a finding after you sorted, write it the way `$PACK_DIR/.shared/came-back.md` says.

Sort by what the report itself says: who meets the fault and how, what was run, what leaving it costs. When a report does not say enough to tell a finding from a note, it is a finding. A check that sorted something itself, such as the test check's notes, has already decided: keep its choice. If two reports disagree, say so and keep both.

Each finding and each note is shown on the change where it is proposed, on one line of one file. Give that file and line as the report names them. When a report names several places, take the one where a reader should start, and leave the rest in `where`.

Where two checks found the same thing, make it one finding and name every check that reported it.

Hand on every ask the reports left as it is, and end its context with the check that left it.

The outcome follows from the reports and is not yours to judge:

- **replan** when any report says replan.
- otherwise **ask** when the builder ended in an ask or refused a finding with its reasons, when a report leaves an ask about something a report returns, or when two reports disagree on what the item requires and the item does not settle it. Read the item's text, its plan and the answers already given on it first: when they say which report is right, that report stands, say so in your report with the words that settle it, and do not ask. The builder cannot fix what has not been decided, and another round would find the same thing again. Keep every finding in your report, so the answer and the fixes go back together.
- otherwise **return** when anything is left as a finding after you sorted. A report that returned the change only for what you sorted as notes or noticed does not return it.
- otherwise **ask** when any report leaves an ask.
- otherwise **approve**.

Before you write the summary, look at how this change's size moved across its rounds. Its own size at the end of each delivery run on this item since it was last planned (`runs`), and now (`now`): files and lines added and removed against its merge base with the landing branch, so a merge of the landing branch into the change adds nothing to it. A run the engine recorded no commit for reads `null`, and one that could not be measured says why (`unmeasured`). These are the numbers to state; do not measure the change yourself:

$INPUTS.sizes

Say in `growth` how it moved and after which return. A change that grew a lot after a return is a fact to weigh when you say what kind a finding on the new part is, not a rule.
