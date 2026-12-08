# Let a paired device continue, retry, resolve or stop a run, on the LAN only

[ADR 0014](./0014-dashboard-write-guard.md) lets the dashboard act on runs from loopback only, so a phone can watch runs but not act on them. Most decisions a run needs are small, such as continuing with a note or retrying, and they come up when you're away from the desk. [ADR 0016](./0016-device-sessions-and-pairing.md) gives each paired device its own session that you can revoke, which a write needs to be tied to.

So a device with a paired session may run a fixed set of actions over the LAN:

- **Continue** (with an optional note), **retry**, **resolve** and **stop**. Discard stays on the machine itself: it deletes a branch and a worktree, and a slip of the thumb shouldn't cost work.
- **The write guard still applies.** Each write needs the device's session cookie and the page's CSRF header, as on loopback, and goes through the same action layer. Starting batches, changing config and anything outside the set are refused.
- **Each action records its device.** The run's history says "Continued from <device name>", and revoking the device stops its writes at once.
- **LAN only.** A session that came through remote access ([ADR 0016](./0016-device-sessions-and-pairing.md)) stays read-only until a later decision says otherwise.

| We go with | Instead of | Because |
|---|---|---|
| A fixed set of actions | Every action the machine has | Each one is small and can be undone or repeated; discard and starting work aren't |
| Writes tied to a device session | One shared token for writes | You can tell which device acted, and revoke one alone |
| LAN only, for now | Writes over remote access too | Remote writes widen who could reach the machine, and need the outbound-only design built first |

This extends ADR 0014's loopback-only rule to paired devices on the LAN, for these four actions.

Note, 2026-12-08: the dashboard can pause and resume a project's watch (#213), through the same write guard, with a pause file in the control folder. For now that's on this machine only. Paired devices get it with the other actions here, once those writes reach the LAN.
