"""Render every brand asset from the mark and the canvas artboards.

Run from anywhere: python3 docs/assets/source/export.py
Needs Google Chrome, and the network for the Archivo and IBM Plex Mono fonts.
"""

import struct
import subprocess
import tempfile
from pathlib import Path

BRAND = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
FONTS = (
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
    'family=Archivo:wght@500;800&family=IBM+Plex+Mono:wght@400;500&display=block">'
)
INK, PAPER, SAND, CLAY = "#1E1A17", "#F4EEE6", "#E3C99A", "#C0623B"


def mark(handle=INK, size=None):
    """The mark: a trowel whose blade carries a branch fork. The handle turns paper on dark grounds."""
    dims = f' width="{size}" height="{size}"' if size else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"{dims} role="img" '
        f'aria-label="sandwright">'
        f'<rect x="44" y="3" width="12" height="27" rx="6" fill="{handle}"/>'
        f'<rect x="44.5" y="28" width="11" height="9" fill="{CLAY}"/>'
        f'<path d="M50 37 L82 55 Q78 83 50 97 Q22 83 18 55 Z" fill="{SAND}" stroke="{INK}" '
        f'stroke-width="3" stroke-linejoin="round"/>'
        f'<path d="M50 88 V56 M50 75 L37 62 M50 75 L63 62" stroke="{INK}" stroke-width="3.5" '
        f'stroke-linecap="round" fill="none"/>'
        f'<circle cx="37" cy="61" r="4.5" fill="{INK}"/>'
        f'<circle cx="50" cy="54" r="4.5" fill="{INK}"/>'
        f'<circle cx="63" cy="61" r="4.5" fill="{INK}"/>'
        f"</svg>"
    )


def tile(size, radius=0.22):
    """The app icon: the mark on an ink tile."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="{size}" height="{size}">'
        f'<rect width="100" height="100" rx="{radius * 100}" fill="{INK}"/>'
        f'<g transform="translate(14 14) scale(0.72)">{mark(PAPER)[mark(PAPER).index(">") + 1:-6]}</g>'
        f"</svg>"
    )


def render(html, out, size, scale=1):
    """Screenshot an HTML body at width x height, on a transparent ground."""
    page = Path(tempfile.mkdtemp()) / "page.html"
    page.write_text(
        f'<!doctype html><html><head><meta charset="utf-8">{FONTS}'
        f"<style>html,body{{margin:0;background:transparent}}</style></head><body>{html}</body></html>"
    )
    subprocess.run(
        [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
         "--default-background-color=00000000", f"--force-device-scale-factor={scale}",
         f"--window-size={size[0]},{size[1]}", "--virtual-time-budget=8000",
         f"--screenshot={out}", page.as_uri()],
        check=True, capture_output=True,
    )


def lockup(color, handle):
    return (
        '<div style="width:780px;height:160px;display:flex;align-items:center;gap:24px;'
        'box-sizing:border-box;padding:16px">'
        f'<div style="flex:none;display:flex">{mark(handle, 128)}</div>'
        f'<span style="font-family:Archivo;font-weight:800;font-size:84px;letter-spacing:-0.04em;'
        f'line-height:1;text-transform:uppercase;color:{color}">Sandwright</span></div>'
    )


def artboard_body(name):
    source = (BRAND / "source" / "artboards" / f"{name}.dc.html").read_text()
    return source.split("</helmet>")[1].split("</x-dc>")[0]


def write_ico(out, pngs):
    """An .ico holding PNG images, one per size."""
    images = [p.read_bytes() for p in pngs]
    sizes = [int(p.stem.split("-")[-1]) for p in pngs]
    offset = 6 + 16 * len(images)
    entries = b""
    for size, data in zip(sizes, images):
        entries += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(data), offset)
        offset += len(data)
    out.write_bytes(struct.pack("<HHH", 0, 1, len(images)) + entries + b"".join(images))


def main():
    logo, icon, banner = BRAND / "logo", BRAND / "icon", BRAND / "banner"

    (logo / "mark.svg").write_text(mark() + "\n")
    (logo / "mark-dark.svg").write_text(mark(PAPER) + "\n")
    for size in (1024, 512, 256, 128, 64, 32):
        render(mark(INK, size), logo / f"mark-{size}.png", (size, size))
        render(mark(PAPER, size), logo / f"mark-dark-{size}.png", (size, size))
    for scale, suffix in ((1, ""), (2, "@2x"), (4, "@4x")):
        render(lockup(INK, INK), logo / f"logo{suffix}.png", (780, 160), scale)
        render(lockup(PAPER, PAPER), logo / f"logo-dark{suffix}.png", (780, 160), scale)

    (icon / "favicon.svg").write_text(tile(32) + "\n")
    for size in (16, 32, 48):
        render(tile(size), icon / f"favicon-{size}.png", (size, size))
    write_ico(icon / "favicon.ico", [icon / f"favicon-{s}.png" for s in (16, 32, 48)])
    render(tile(180, radius=0), icon / "apple-touch-icon.png", (180, 180))
    for size in (192, 512, 1024):
        render(tile(size), icon / f"app-icon-{size}.png", (size, size))

    for name, out, size in (
        ("Banner-light", "banner-light", (1280, 400)),
        ("Banner-dark", "banner-dark", (1280, 400)),
        ("Social", "social-preview", (1280, 640)),
    ):
        render(artboard_body(name), banner / f"{out}.png", size, 2)
    render(artboard_body("Social"), banner / "social-preview-1280.png", (1280, 640), 1)


if __name__ == "__main__":
    main()
