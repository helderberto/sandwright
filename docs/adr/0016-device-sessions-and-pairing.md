# Pair each device with a one-time code, and keep remote access outbound-only

A phone loses the dashboard on every restart, because [ADR 0009](./0009-dashboard-lan-mode.md)'s token is made fresh at each start. Its link carries that token, so a leaked link or screenshot opens the dashboard until the next restart. And the dashboard may later be reached from outside the home network, from a hostname such as `agents.helderberto.com`, without exposing the machine it runs on.

So every way into the dashboard from another device ends in a **device session**:

- **Pairing on the LAN.** `sandwright dashboard pair`, or Pair a phone in Settings on the machine itself, shows a six-digit code. The code works once, for 5 minutes, only while that pairing window is open. Five wrong tries close the window. The phone types the code, or scans a QR code that holds the address and the code.
- **A session per device.** Pairing gives that device its own random session token in an `HttpOnly`, `SameSite=Strict` cookie lasting 30 days. Only a hash of it is stored, in sandwright's state folder. The per-start token no longer reaches any other device.
- **Seen and revoked.** Settings and `sandwright dashboard devices` list each device, with its name and when it was last seen. Revoking one ends that session only.
- **Remote access, when it comes, stays outbound-only.** The machine opens connections out and accepts none from the internet. Identity is checked before a request reaches sandwright: by a tunnel with a login in front, whose signed identity sandwright verifies, or by a relay the machine pulls actions from. Either way the result is a device session like the others.
- **Remote writes stay off.** [ADR 0014](./0014-dashboard-write-guard.md) keeps writes on loopback. Allowing a fixed set of actions from another device needs its own decision.

The Host check, read-only access for other devices, and plain HTTP on the LAN stay as ADR 0009 set them. The session cookie travels unencrypted on the LAN, as the token did, so LAN mode stays opt-in.

Considered:

| We go with | Instead of | Because |
|---|---|---|
| A one-time pairing code | A long-lived token in the link and its QR code | A leaked code is dead after one use or 5 minutes; a leaked link stays valid for its whole life |
| A session per device | One shared token | A lost phone is revoked alone, without re-pairing every device |
| Identity checked before sandwright, from outbound connections | A login form in sandwright, open to the internet | sandwright never becomes an internet-facing login, and the machine never accepts inbound connections |

This replaces ADR 0009's per-start token for other devices.
