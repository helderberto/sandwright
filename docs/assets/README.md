# Brand assets

sandwright's identity is called Sand: the wall is the product, the sand is the agent. Warm near-black and warm paper, one dune-yellow accent, and cool iron drafting lines.

## The mark

A square outline with one opening, and a single dot inside. The outline is the sandbox wall, the opening (top right) is the one way in and out, and the dot is the agent. Every run is confined to the wall; you review what comes out.

Each asset has a light and a dark version. Light is the plain name, dark adds `-dark` before the size: `logo-16.png`, `logo-dark-16.png`.

| Use | File |
|---|---|
| App icon (filled), vector | `logo/logo.svg`, `logo/logo-dark.svg` |
| App icon (filled), PNG | `logo/logo-{16,32,48,64,128,256,512,1024}.png`, `logo/logo-dark-*.png` |
| Bare mark, vector | `logo/mark.svg`, `logo/mark-dark.svg` |
| Favicon | `favicon/favicon.svg` adapts to the viewer's colour scheme; `favicon/favicon.ico` and `favicon/favicon-dark.ico` hold 16, 32 and 48 px |
| Favicon PNG | `favicon/favicon-{16,32,48}.png`, `favicon/favicon-dark-*.png` |
| App icon | `favicon/icon-{192,512}.png`, `favicon/icon-dark-*.png` |
| Apple touch icon | `favicon/apple-touch-icon.png`, `favicon/apple-touch-icon-dark.png`: square, since iOS rounds it |
| README banner | `banner/banner.png`, `banner/banner-dark.png`, and `@2x` of each |
| Social images | `social/{github-social-preview,linkedin-banner,linkedin-post,og-image,square-post,story,x-header}.png`, each with `-dark` and `@2x` versions |

### Construction

The mark sits on a 100 unit grid: box 18 to 82, stroke 8, corner radius 16, opening 20 on the top right, dot diameter 18 on the centre. Keep a margin of one dot diameter clear on every side. The outline takes the text colour. The dot takes sand on dark and ochre on light.

Tiles up to 48 px use a heavier, larger mark so 16 px stays legible. Logo and favicon PNGs have transparent corners.

The filled app icon is a rounded tile with the outline mark on it: dark has a warm near-black tile with a soft top highlight, light has a paper tile with a hairline. It serves the favicon, the app and PWA icons, the Apple touch icon, the GitHub avatar and the social squares. The plain outline mark stays for the wordmark lockup and inline use.

## Colours

Sand is one dune yellow for the agent: the dot, the main button, focus rings and live runs. Iron is the cool structure: type on light and drafting lines everywhere. Bright sand is only a fill with dark ink on it. On light, text, icons, focus rings and the mark's dot use the darker ochre `accent-text`.

| Token | Dark | Light | Use |
|---|---|---|---|
| ground | `#0F0E0B` | `#FBF9F3` | Page |
| panel | `#161410` | `#F4F1E8` | Cards, code, nav |
| raised | `#1E1B16` | `#ECE8DC` | Hover, selected, popovers |
| line | `#2A2620` | `#E0DBCC` | Dividers |
| line-strong | `#3D372E` | `#CBC4B1` | Button borders |
| text | `#F1EDE4` | `#14181D` | Headings, body (16.5:1, 16.9:1) |
| muted | `#A8A194` | `#545C65` | Secondary text (7.5:1, 6.4:1) |
| dim | `#8F887A` | `#5E666F` | Mono meta (5.5:1, 5.5:1) |
| accent (fill) | `#E8C872` | `#E8C872` | Main button, dot on dark |
| accent-text | `#E8C872` | `#7A5A0E` | Text, icons, focus, dot on light (11.9:1, 6.1:1) |
| accent-ink | `#0F0E0B` | `#14181D` | Text on the accent fill (11.9:1, 11.0:1) |
| iron | `#7F8C99` | `#2B3138` | Drafting lines, rulers |
| edge | `#746D5F` | `#85806F` | Input and control edges (3.8:1, 3.8:1) |

Status colours differ in shape as well as hue:

| Status | Shape | Dark | Light |
|---|---|---|---|
| running | pulsing dot | `#E8C872` | `#7A5A0E` |
| queued | dashed ring | `#A8A194` | `#5C5646` |
| merged | check | `#7FCB9A` | `#1F6B3C` |
| needs you | diamond | `#7DB4EC` | `#1D5FB8` |
| failed | cross | `#EE8A78` | `#B3261E` |

All status colours meet 4.5:1 on ground, panel and raised in both themes.

## The wright's marks

The sand is the agent, the wright is the one who builds the walls. Drafting elements carry that idea: iron lines, corner brackets on frames, a ruler along the top edge and a small dimension tag such as `2560 x 800`. They replace the plain plus signs and corners of the earlier identity. The website hero adds one soft sand glow and a faint grid that fades out.

## Type

- **Fraunces**, 400 and 600, for the name and headings. The name is lower case: sandwright.
- **Instrument Sans**, 400, 500 and 600, for text.
- **JetBrains Mono**, 400 and 500, for commands, branches and logs.

All three are open source (SIL OFL 1.1). The website bundles the Latin subsets from `@fontsource` packages with `font-display: swap`, and the generator embeds them in each image. The dashboard loads no web fonts: it uses the system sans and mono faces, so it paints at once. The generator lists them once, in `FONT_FILES` in `scripts/brand/constants.ts`.

## Icons

Two layers. Lucide stays for everyday controls (close, copy, search, settings), set to a 1.5 stroke in one place so it matches. sandwright's own ideas get a custom set built from the mark.

Rules: a 24px grid with 2px padding, a 1.5 stroke (1.75 at 16px), round caps and joins, corner radius 4 on squares, no fills except the agent and status dots. Sand marks only the live part of an icon.

The set: running, queued, reviewing, needs-you, merged, failed, paused, blocked, sandbox, network, agent, worktree, pull-request, issue, phone, remote, report, limits, review and revert. The dashboard draws them with its `Icon` component and the website with its own copy, both from the same shapes.

## Make them again

`scripts/brand/` holds the mark and the layouts, and renders every file above from them. It needs Playwright's Chromium (`pnpm brand:assets` installs it):

```bash
pnpm brand:assets
```

The dashboard keeps copies of the mark and favicon in `web/public/` and `web/src/assets/`, and the site copies from this folder when it builds. After a change to the mark, copy the new files into `web/`.
