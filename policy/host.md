# Host policy: the pack's default

A project that names no policy of its own reads what the host runs on a proposed change as it is: every check must pass or be skipped.

A project's own host policy says how to read a check that needs explaining, and, when the project has a full test run the factory starts (the setting `full_run_command`), which changes need it. With such a run and no word on which changes need it, every change does. The policy never names a command to start: nothing reads one from it.
