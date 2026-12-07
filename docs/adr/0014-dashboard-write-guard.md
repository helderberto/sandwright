# Let the dashboard act on runs, on loopback only, behind a write guard

Resolving, retrying or discarding a run meant switching to a terminal and typing one command per run. The dashboard couldn't help: [ADR 0008](./0008-local-dashboard-server.md), [0009](./0009-dashboard-lan-mode.md) and [0010](./0010-run-actions-and-control-channel.md) kept it read-only, and that's what made it safe with no login on loopback. A write route changes that. Any website open in the same browser can send a cross-site POST to `127.0.0.1`, and on `--lan` the token travels in a plain-HTTP cookie.

So the dashboard may now write, and this record replaces the parts of those three that said it only reads. Every write goes through one guard:

- **POST only, on loopback only.** With `--lan`, every POST answers 403, always, before the token is even asked for. A phone on the LAN can still watch runs, but can't change one.
- **An exact `Origin`.** It must be `http://localhost:<port>` or `http://127.0.0.1:<port>`, byte for byte. A request with no `Origin`, `null`, another port or another scheme is refused. The `Host` check of ADR 0008 still runs first, so DNS rebinding still fails.
- **A CSRF token made on each start.** 24 random bytes, put into `index.html` as `<meta name="sandwright-csrf">` when the server sends the page, and never written to a log, a record or the terminal. A write sends it back in `X-Sandwright-CSRF`, compared in constant time. Another site can't read the page, so it can't learn the token. The page is sent `no-store`, and a restart makes a new token, so a page from an earlier start must be reloaded. LAN pages get no token.
- **JSON bodies, capped, with a fixed shape.** `Content-Type` must be `application/json`. A body past 4 KiB is refused unread. Each route accepts only its own keys: `{ "reason": string | null }` up to 500 characters for resolve, `{}` for unresolve. The run id comes from the path, checked against the run id pattern. Any other key is a 400.

The custom header and the JSON content type also mean a cross-site request needs a CORS preflight, which the server never grants. That's a second wall, not the one relied on.

Writes call the same functions as the CLI, from `src/actions` (ADR 0010), so a rule such as "only a run that needs attention can be resolved" lives in one place. A refusal comes back as `409` with `{ ok: false, reason }`, and the page shows the reason.

The first routes are `POST /api/runs/:id/resolve` and `/unresolve`. Resolving changes only a run record: no branch, process or remote. Later actions, such as retry or discard, go behind the same guard, each with its own fixed options.

Considered: keeping the dashboard read-only, and copying commands to paste. That's what it did, and a group of ten failures meant ten commands.

Also considered: `SameSite=Strict` cookies on loopback instead of a token. Loopback has no login to attach a cookie to, and `SameSite` treats `localhost` and `127.0.0.1` on other ports as the same site, so another local server could still write.

Also considered: writes on `--lan` with the existing token. That token crosses the network in plain HTTP, so anyone reading traffic could change runs. Watching is worth that risk, acting isn't.

Note, 2026-12-07: [ADR 0017](./0017-paired-devices-can-act.md) lets a paired device on the LAN continue, retry, resolve or stop a run.
