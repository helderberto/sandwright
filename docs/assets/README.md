# Brand assets

sandwright's identity is called Perimeter: the wall is the product. Near-black and white, with one peach accent that stands for the agent.

## The mark

A square outline with one opening, and a single dot inside. The outline is the sandbox wall, the opening is the one way in and out, and the dot is the agent. Every run is confined to the wall; you review what comes out.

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

Tiles up to 48 px use a heavier, larger mark so 16 px stays legible. Logo and favicon PNGs have transparent corners.

The filled app icon is a rounded tile with the outline mark on it: dark has a near-black tile with a soft top highlight, light has a white tile with a hairline. It serves the favicon, the app and PWA icons, the Apple touch icon, the GitHub avatar and the social squares. The plain outline mark stays for the wordmark lockup and inline use.

## Colours

Monochrome in layered greys, with one peach accent that stands for the agent. The wall is the text colour of the theme, the dot is its accent.

| Layer | Dark | Light |
|---|---|---|
| Ground | `#0A0A0A` | `#FFFFFF` |
| Raised surfaces, windows, panels | `#111111` | `#F7F7F7` |
| Dividers and hovers | `#1A1A1A` | `#EFEFEF` |
| Borders | `#262626` | `#E3E3E3` |
| Muted text | `#A1A1A1` | `#5F5F5F` |
| Text | `#EDEDED` | `#0A0A0A` |
| Accent | `#FFB38A` (Peach) | `#B8471C` (Peach Deep) |

A label on Peach is `#0A0A0A`. Peach appears only on the dot, the primary button, the live state and focus rings: links and headings stay neutral. Text on its ground meets 4.5:1 in both themes.

The website hero adds one soft peach glow (a radial gradient at about 12% in dark, less in light) and a faint 40px grid that fades out.

## Type

- **Bricolage Grotesque**, bold and tracked tight, for the name and headings. The name is lower case: sandwright.
- **Hanken Grotesk** for text.
- **Fragment Mono** for commands, branches and logs.

All three are on Google Fonts. The dashboard and website bundle them from `@fontsource` packages, and the generator embeds them in each image.

## Icons

Two layers. Lucide stays for everyday controls (close, copy, search, settings), set to a 1.5 stroke in one place so it matches. sandwright's own ideas get a custom set built from the mark.

Rules: a 24px grid with 2px padding, a 1.5 stroke (1.75 at 16px), round caps and joins, corner radius 4 on squares, no fills except the agent and status dots. Peach marks only the live part of an icon.

The set: running, queued, reviewing, needs-you, merged, failed, paused, blocked, sandbox, network, agent, worktree, pull-request, issue, phone, remote, report, limits, review and revert. The dashboard draws them with its `Icon` component and the website with its own copy, both from the same shapes.

## Make them again

`scripts/brand/` holds the mark and the layouts, and renders every file above from them. It needs Playwright's Chromium (`pnpm brand:assets` installs it):

```bash
pnpm brand:assets
```

The dashboard keeps copies of the mark and favicon in `web/public/` and `web/src/assets/`, and the site copies from this folder when it builds. After a change to the mark, copy the new files into `web/`.
