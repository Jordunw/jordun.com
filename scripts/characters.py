"""Web-sized copies of the penguin theme's character art.

Reads every image in assets/characters/ (full size, transparent background) and writes it 480 pixels tall, as
WebP, to public/penguin/characters/: twice the largest size it is shown at. Run it after adding or changing one:

    python scripts/characters.py

Needs Python with Pillow.
"""
from pathlib import Path

from PIL import Image

HEIGHT = 480
root = Path(__file__).resolve().parents[1]
src, out = root / "assets" / "characters", root / "public" / "penguin" / "characters"
out.mkdir(parents=True, exist_ok=True)

for f in sorted(src.iterdir()):
    if f.suffix.lower() not in {".webp", ".png"}:
        continue
    im = Image.open(f).convert("RGBA")
    size = (round(im.width * HEIGHT / im.height), HEIGHT)
    # premultiplied while resizing, so the soft edges don't pick up the color of the transparent pixels
    small = im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")
    dest = out / (f.stem + ".webp")
    small.save(dest, quality=85, method=6)
    print(f"{dest.name}: {size[0]}x{size[1]}, {dest.stat().st_size // 1024} KB")
