"""Web-sized copies of the penguin theme's character art.

Reads every image in assets/characters/ (full size, transparent background) and writes it as WebP to
public/penguin/characters/, 480 pixels tall and, for high-density screens, 960 (<name>@2x.webp). The largest a
character is shown is 240 pixels tall, on a page zoomed up to 2x (src/themes/penguin/zoom.ts): 480 is sharp for
that on a standard screen. Run it after adding or changing one:

    python scripts/characters.py

Needs Python with Pillow.
"""
from pathlib import Path

from PIL import Image

HEIGHTS = {"": 480, "@2x": 960}
root = Path(__file__).resolve().parents[1]
src, out = root / "assets" / "characters", root / "public" / "penguin" / "characters"
out.mkdir(parents=True, exist_ok=True)

for f in sorted(src.iterdir()):
    if f.suffix.lower() not in {".webp", ".png"}:
        continue
    im = Image.open(f).convert("RGBA")
    for suffix, height in HEIGHTS.items():
        size = (round(im.width * height / im.height), height)
        # premultiplied while resizing, so the soft edges don't pick up the color of the transparent pixels
        small = im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")
        dest = out / (f.stem + suffix + ".webp")
        small.save(dest, quality=85, method=6)
        print(f"{dest.name}: {size[0]}x{size[1]}, {dest.stat().st_size // 1024} KB")
