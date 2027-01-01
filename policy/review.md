# Review policy: the pack's default

A project that names no policy of its own is held to its own guidance: the agent guidance file at its root and the documents that file points to.

You share this machine with the operator and with other work. Stop only a process you started, by the process id you got when you started it. Never stop processes by name or pattern (`pkill`, `killall`, `kill` on a search result): a pattern matches things that are not yours. A browser you opened is yours: close it before you end, so it does not keep running after the run.

## How a review is held

A project changes any of these in its own review policy.

- **A finding touches the change:** on the path it changed, made reachable or visible by it, or a claim it makes false. Something wrong that the change did not cause is reported as noticed, not as a finding.
- **What returns a change.** Behaviour that is wrong in ordinary use: say who does what and what goes wrong. A document, comment or claim the change makes untrue. Something the item asks for, or the change's own documents promise, that the change does not do: it is fixed here, not filed for later. Machinery the change adds that nothing in the item asks for and no failure in ordinary use needs: say what to remove. These return the change in any round, wherever they sit. Something the item asks for that works but would break unnoticed returns it once, as the test policy beside this one says.
- **How severe a finding is.** Agents read this code, run it and build on it. So judge a finding by what leaving it costs them and the people they work for, not by how a human team would rank it. Ask three questions:
  1. Can it do harm that cannot be undone?
  2. Will another agent act on it or copy it, and go wrong?
  3. Does it break what the item promised?

  A yes returns the change when you can name the case: one in ordinary use, or severe harm as described below. A fault that no other line here sorts, with three times no, is a note. A help text that names a command that does not work is a yes to the second question; a name you would have chosen differently is not.
- **What is a note.** A guard the change does not have, against an input, state or setting nobody realistically reaches, or behind one that already holds. A test the test check sorted as a note. Wording and naming. A different shape that behaves the same. A note is written down with the finding's evidence and never returns the change.
- **Ordinary use** is what people do with the software today. A fault in behaviour names the workflow, file, command or documented example where its case occurs, or the line of the item that names the case. "An author who" names nobody, and a line saying that what works must keep working names no case. An input the report had to build, by combining things no such place combines, is one nobody sends: a note.
- **A seam** is one rule decided in two places: written twice, kept at one way in and missing at another, or understood differently by what writes a value and what reads it. It is a finding whoever meets it. Two steps that an input nobody sends gets stuck between are not a seam: there the fix only lets a step survive one more such input, and after a seam's fix one place decides for every input.
- **Severe harm** is a finding however rare its input, when the report shows it happening and names the harm: data is lost, a credential leaks, a permission or access check is passed, or the same work runs twice. Nothing else counts as severe.
- **What a review runs.** The tests of the packages the change touches, and what it needs to show a finding. The rest of the suite is the host's to run on the proposed change; a review does not run whole suites in scratch copies of the base and the change.
- **A scratch copy installs with the lockfile locked**, and never updates it.

