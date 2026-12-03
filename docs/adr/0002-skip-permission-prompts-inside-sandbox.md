# Skip permission prompts inside the sandbox

Runs are unattended, so the agent never stops to ask. Safety comes from outside the agent instead: the sandbox, one branch per brief, no push or merge, and narrow tokens.

A `git push` deny rule is a second layer only, since a shell can get around it. There is no mode without a sandbox, and a project file cannot choose the sandbox.

Consequence: the network stays open, so an agent could send code out. Run briefs only on repos where that risk is acceptable.
