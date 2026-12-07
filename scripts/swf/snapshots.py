"""Pictures of the penguin theme's Flash scenes, shown until a scene has loaded (and without JavaScript).

Renders each scene in Chromium with reduced motion on, so every clip sits on its first frame, and saves
public/penguin/<scene>.webp. Run it against a dev server after changing a scene:

    python scripts/swf/snapshots.py http://localhost:3000 [scene ...]

(all of them, or just the scenes named).

Needs Python with Playwright (pip install playwright pillow; python -m playwright install chromium).
"""
import io
import sys
from datetime import datetime
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

base = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000").rstrip("/")
only = set(sys.argv[2:])
out = Path(__file__).resolve().parents[2] / "public" / "penguin"

# scene: (page, viewport width, selector of the stage box, crop to the middle this many pixels wide)
SCENES = {
    "homepage": ("/", 2560, ".pg-scene", 1600),
    "backdrop": ("/?page=about", 2560, ".pg-backdrop .pg-scene", None),
    "map": ("/?page=map", 1000, ".pg-game", None),
    "igloo": ("/?page=igloo", 1000, ".pg-game", None),
    "stage": ("/?page=stage", 1000, ".pg-game", None),
}
# what is left out of a scene's picture: the page content over the backdrop, the play's lines
HIDE = {
    "backdrop": "main > :not(.pg-backdrop) { visibility: hidden !important; }",
    # the play's speech bubbles
    "stage": ".pg-game [data-by] { display: none !important; }",
}

with sync_playwright() as p:
    browser = p.chromium.launch()
    for name, (path, width, selector, crop) in SCENES.items():
        if only and name not in only:
            continue
        ctx = browser.new_context(viewport={"width": width, "height": 1200}, reduced_motion="reduce")
        ctx.add_cookies([{"name": "theme", "value": "penguin", "url": base}])
        page = ctx.new_page()
        page.clock.install(time=datetime(2011, 4, 30, 12, 0))  # daytime, for the igloo
        page.goto(base + path, wait_until="networkidle")
        page.wait_for_selector(f"{selector} svg[viewBox] > g", state="attached", timeout=60000)
        if name in HIDE:
            page.add_style_tag(content=HIDE[name])
        page.wait_for_timeout(500)
        img = Image.open(io.BytesIO(page.locator(selector).screenshot())).convert("RGB")
        if crop and img.width > crop:
            left = (img.width - crop) // 2
            img = img.crop((left, 0, left + crop, img.height))
        img.save(out / f"{name}.webp", quality=72, method=6)
        print(f"{name}.webp {img.size[0]}x{img.size[1]} {(out / f'{name}.webp').stat().st_size // 1024} KB")
        ctx.close()
    browser.close()
