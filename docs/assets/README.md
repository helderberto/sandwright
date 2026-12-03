# Brand assets

sandwright's identity is called Workshop: paper, sand, clay and ink, from a workbench. The designs live on a [Claude Design canvas](https://claude.ai/artifact/AVFGDRmWfsztFd394ixP2p), and every file here is rendered from it.

## The mark

A trowel, the maker's tool for sand, with a branch fork cut into its blade: each task the loop takes on ends on its own branch. On dark grounds the handle turns paper; the blade never changes.

| Use | File |
|---|---|
| Mark, any size | `logo/mark.svg`, `logo/mark-dark.svg` for dark grounds |
| Mark as an image | `logo/mark-{32,64,128,256,512,1024}.png`, and `mark-dark-*.png` |
| Mark and name | `logo/logo.png`, `@2x`, `@4x`, and `logo-dark*.png` for dark grounds |
| App icon | `icon/app-icon-{192,512,1024}.png`: the mark on an ink tile |
| Favicon | `icon/favicon.svg`, `icon/favicon.ico` (16, 32 and 48 px), `icon/favicon-{16,32,48}.png` |
| Apple touch icon | `icon/apple-touch-icon.png`: square, since iOS rounds it |
| README banner | `banner/banner-light.png`, `banner/banner-dark.png` |
| Social preview | `banner/social-preview-1280.png` for GitHub, `banner/social-preview.png` at 2x |

Every PNG but the banners has a transparent ground.

## Colors

| Name | Hex | Use |
|---|---|---|
| Paper | `#F4EEE6` | Light ground, the handle on dark grounds |
| Sand | `#E3C99A` | The blade, soft fills |
| Dune | `#D2B07A` | Second sand tone in illustrations |
| Clay | `#C0623B` | The one accent: the ferrule, links, a single word. Never body text |
| Moss | `#4F6B4A` | `done` in the summary, on paper |
| Stone | `#5E554C` | Muted text on paper |
| Bark | `#3A302A` | Sand tone on dark grounds |
| Ink | `#1E1A17` | Text, outlines, dark ground |

## Type

- **Archivo ExtraBold**, in capitals and tracked tight, for the name. In running text the name stays lower case: sandwright.
- **Archivo Medium** for headings and text.
- **IBM Plex Mono** for commands, branches and logs.

All three are on Google Fonts.

## Make them again

`source/export.py` holds the mark and renders every file above. It needs Google Chrome, and the network for the fonts:

```bash
python3 docs/assets/source/export.py
```

`source/artboards/` holds the canvas's artboards, and `source/artboards.py` generates them.
