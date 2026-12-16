"""Make the site's web copies of the owner's channel logo (brand/channel-logo.png).

The logo is blue ink on textured paper. The copies take the paper out (white is unmultiplied into transparency) so
the logo sits on any light background (blue ink does not read on navy), then scale down: the full logo for pages, its turbofan for the header mark, and
the favicon and touch icon. The originals in brand/ stay byte-for-byte as the owner gave them; the video watermark
(brand/video-watermark.png) is for the channel's videos and is not served by the site.

Run with any Python that has Pillow and NumPy:  python brand/make_web_copies.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
FAN = (195, 120, 1065, 705)  # the turbofan above the name, in the 1254 px original


def unpaper(img: Image.Image) -> Image.Image:
    rgb = np.asarray(img.convert("RGB")).astype(np.float64)
    corners = np.concatenate([rgb[:40, :40], rgb[:40, -40:], rgb[-40:, :40], rgb[-40:, -40:]]).reshape(-1, 3)
    paper = np.median(corners, axis=0)
    norm = np.clip(rgb / paper * 255.0, 0, 255)
    alpha = 1.0 - norm.min(axis=2) / 255.0
    floor = 0.10  # the paper's grain
    alpha = np.clip((alpha - floor) / (1.0 - floor), 0, 1)
    safe = np.where(alpha > 1e-3, alpha, 1.0)[..., None]
    colour = np.clip((norm - 255.0 * (1.0 - safe)) / safe, 0, 255)
    out = np.dstack([colour, alpha * 255.0]).round().astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def square(img: Image.Image) -> Image.Image:
    side = max(img.size)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
    return canvas


def main() -> None:
    logo = unpaper(Image.open(HERE / "channel-logo.png"))
    logo = logo.crop(logo.getbbox())
    pub = ROOT / "public" / "brand"
    pub.mkdir(parents=True, exist_ok=True)
    logo.resize((640, round(640 * logo.height / logo.width)), Image.LANCZOS).save(pub / "logo.webp", quality=85, method=6)

    fan = unpaper(Image.open(HERE / "channel-logo.png").crop(FAN))
    fan = fan.crop(fan.getbbox())
    fan.resize((round(96 * fan.width / fan.height), 96), Image.LANCZOS).save(pub / "mark.png", optimize=True)

    icon = square(fan)
    icon.resize((64, 64), Image.LANCZOS).save(ROOT / "app" / "icon.png", optimize=True)
    touch = Image.new("RGBA", (180, 180), (255, 255, 255, 255))
    small = icon.resize((150, 150), Image.LANCZOS)
    touch.alpha_composite(small, (15, 15))
    touch.convert("RGB").save(ROOT / "app" / "apple-icon.png", optimize=True)
    for p in (pub / "logo.webp", pub / "mark.png", ROOT / "app" / "icon.png", ROOT / "app" / "apple-icon.png"):
        with Image.open(p) as im:
            print(f"{p.relative_to(ROOT)}: {im.size[0]}x{im.size[1]}, {p.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
