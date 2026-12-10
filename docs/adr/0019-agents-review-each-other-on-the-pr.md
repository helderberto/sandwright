# Agents review each other on the pull request, and the person decides intent and disagreements

[ADR 0013](./0013-merge-by-default.md) merges finished runs after checks and a review. The review happens inside the sandbox, by the author's own agent, and a run whose review doesn't converge lands on the person as a diff to read. Reading code is where the person's time is worth least.

So the person's work moves to the edges, and agents check each other in between:

- **The review happens on the pull request.** The reviewer posts line comments and a verdict on a draft PR, the author agent answers each comment, and fixed threads are resolved. The PR keeps the conversation, so anyone can see why the change looks the way it does.
- **The reviewer can be a different agent.** A different model misses different things. Once a second agent exists ([ADR 0018](./0018-own-agent-and-sandbox-layers.md)), the reviewer can run on it.
- **The person decides intent.** Triage asks for what an issue is missing until its acceptance criteria can be checked, before it gets `agent-ready`.
- **The person settles disagreements.** A review that doesn't converge becomes one question with each side's position, answerable from a phone, not a code review.
- **The person checks what an agent can't.** Criteria that need real hardware, a permission or a manual look become a checklist on the PR.

Merging by default stays as ADR 0013 set it. `--no-merge` still keeps every PR for the person.

Considered:

| We go with | Instead of | Because |
|---|---|---|
| Review on the PR | Review inside the sandbox only | The reasons for the change stay with the change, where people and tools read them |
| A question when review doesn't converge | Handing over the diff | One decision takes a minute; a review of the whole change takes much longer |
| Intent fixed before the run | Fixing the result after it | A clear issue makes the run right the first time; corrections afterwards cost a whole run |
