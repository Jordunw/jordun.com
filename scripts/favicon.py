"""The site's icons: Herbert's head (assets/characters/herbert.webp) on a rounded ocean-blue square.

Writes src/app/favicon.ico (16, 32 and 48 pixels) and src/app/apple-icon.png (180 pixels, square: iOS rounds the
corners itself), which Next serves by file name:

    python scripts/favicon.py

Needs Python with Pillow.
"""
import io
import struct
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

root = Path(__file__).resolve().parents[1]
HEAD = (430, 20, 1270, 860)  # Herbert's head in the full-size art
OCEAN, NAVY = (1, 134, 177, 255), (2, 58, 105, 255)
MASTER = 1024


def shrink(im, size):
    # premultiplied, so the soft edges don't pick up the color of the transparent pixels
    return im.convert("RGBa").resize((size, size), Image.LANCZOS).convert("RGBA")


def icon(rounded):
    s = MASTER
    radius = s // 4 if rounded else 0
    shape = Image.new("L", (s, s), 0)
    ImageDraw.Draw(shape).rounded_rectangle((0, 0, s - 1, s - 1), radius=radius, fill=255)
    out = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(out).rounded_rectangle((0, 0, s - 1, s - 1), radius=radius, fill=OCEAN)
    head = shrink(Image.open(root / "assets" / "characters" / "herbert.webp").convert("RGBA").crop(HEAD), s)
    head.putalpha(ImageChops.multiply(head.getchannel("A"), shape))
    out.alpha_composite(head)
    ImageDraw.Draw(out).rounded_rectangle((0, 0, s - 1, s - 1), radius=radius, outline=NAVY, width=s // 16)
    return out


def write_ico(path, frames):
    """An .ico of PNG frames, in the order given (Next declares the first one's size in the page head)."""
    pngs = []
    for f in frames:
        buf = io.BytesIO()
        f.save(buf, "PNG", optimize=True)
        pngs.append(buf.getvalue())
    out = struct.pack("<HHH", 0, 1, len(frames))
    offset = 6 + 16 * len(frames)
    for f, data in zip(frames, pngs):
        out += struct.pack("<BBBBHHII", f.width % 256, f.height % 256, 0, 0, 1, 32, len(data), offset)
        offset += len(data)
    path.write_bytes(out + b"".join(pngs))


rounded = icon(True)
write_ico(root / "src" / "app" / "favicon.ico", [shrink(rounded, n) for n in (48, 32, 16)])
shrink(icon(False), 180).convert("RGB").save(root / "src" / "app" / "apple-icon.png", optimize=True)
for f in ("favicon.ico", "apple-icon.png"):
    print(f, (root / "src" / "app" / f).stat().st_size, "bytes")
