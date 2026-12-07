# Open the dashboard to the LAN only on request, behind a per-start token

A long batch is worth a glance from the couch, so the dashboard should open on a phone on the same Wi-Fi. That means leaving loopback, which [ADR 0008](./0008-local-dashboard-server.md) kept the server on.

So `sandwright dashboard --lan` opts in. Without the flag nothing changes: `127.0.0.1` only, no token.

With it, the server listens on every interface and guards each request three ways:

- **A token made fresh on every start.** 24 random bytes, printed in the terminal inside each link and never written to a log or a run record. Ctrl-C and a restart end every old link.
- **One rule for every request, loopback included.** It needs the cookie `sandwright_token` or `?token=` in the URL, compared in constant time. A page opened with `?token=` gets the cookie, `HttpOnly` and `SameSite=Strict`, and is redirected to the same path without the token, so the token leaves the address bar and the history. Anything else gets a 401.
- **The Host check stays.** It allows `localhost`, `127.0.0.1`, the machine's `.local` name and its LAN IPv4 addresses on the port, and refuses every other name, so DNS rebinding still fails.

The server stays read-only, as before: whoever holds the link sees run names, branches and logs, but can't start, stop or publish anything.

The cookie isn't `Secure`, because the LAN link is plain HTTP. Anyone who can read traffic on the network can read the token. That's the price of no certificate, and why LAN mode is opt-in and the start warns about it.

Considered: HTTPS with a self-signed certificate. Phones warn on every visit, and setting up a trusted local certificate is more than this view is worth.

Also considered: a fixed token in the machine config. It would outlive the session and end up in screenshots and shell history. A token that ends with the process doesn't.

Note, 2026-12-07: [ADR 0014](./0014-dashboard-write-guard.md) replaces what this record says about the dashboard only reading. The dashboard may now resolve runs, on loopback only, behind a write guard.

Note, 2026-12-07: [ADR 0016](./0016-device-sessions-and-pairing.md) replaces the per-start token for other devices with pairing codes and device sessions.
