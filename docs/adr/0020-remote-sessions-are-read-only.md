# Remote sessions are read-only

[ADR 0016](./0016-device-sessions-and-pairing.md) lets the dashboard be reached from anywhere, through a tunnel with a login in front of it: Cloudflare Access, or Tailscale Serve. [ADR 0017](./0017-paired-devices-can-act.md) lets a LAN device continue, retry, resolve or stop a run, and keeps a session from remote access read-only until a later decision. This is that decision for the first remote release (#231): remote sessions stay read-only.

So a session that came through a tunnel can read runs, logs and the machine strip, and nothing else:

- **Every write is refused**, with 403: the four actions of ADR 0017, starting or stopping batches, pausing a project, opening a pairing window and revoking a device. The page carries no write token.
- **Identity alone is not a session.** Only a verified identity on `remote.allow` reaches the dashboard, and it still pairs each device with a one-time code opened on the machine. A session works for the identity that paired it.
- **Deny by default.** A request with no verified identity gets 401 and one off the list gets 403. Nothing is served in public, and the dashboard listens on loopback only.

| We go with | Instead of | Because |
|---|---|---|
| Read-only over a tunnel | The four LAN actions over a tunnel | A stolen tunnel login plus a stolen device session would then stop or resume work on the machine. Reading leaks names and logs, which the secret masking already limits; acting changes the machine |
| A pairing code on top of the identity | The identity alone | The tunnel's login is the credential most likely to leak, through a shared account or a hijacked browser; the code is made on the machine, by the owner, and works once |

Allowing a fixed set of remote actions needs its own decision, after this has run for a while. It would extend ADR 0017 to remote sessions.

## Exception: a device's own push subscription

A remote session may subscribe or unsubscribe its own push endpoint (`POST /api/push/subscribe` and `/api/push/unsubscribe`, #275). Nothing else changes: every action on runs, batches, projects, pairing and devices stays refused. A push service needs HTTPS, so a phone off the Wi-Fi can reach the morning report push only through the tunnel. The write only chooses where this device's own report goes, and it acts on nothing the agents do. It still needs the verified identity, a paired session and the tunnel's origin check, and the server posts only to a browser's own push service.
