"""Make the site's Open Graph picture (app/opengraph-image.png, 1200 x 630), the card a link to the site shows
(atx-website-plan.md WSD12): the company's logo and the platform's line on white, beside the impeller's still from
the 3D view. Run after make_web_copies.py, with any Python that has Pillow:  python brand/make_og.py
The fonts are Windows' Segoe UI; elsewhere it falls back to Pillow's default.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, H = 1200, 630
NAVY, MUTED, CYAN = (11, 31, 58), (91, 102, 118), (26, 167, 196)


def font(name: str, size: int):
    try:
        return ImageFont.truetype(f"C:/Windows/Fonts/{name}", size)
    except OSError:
        return ImageFont.load_default(size)


def main() -> None:
    card = Image.new("RGB", (W, H), "white")
    logo = Image.open(ROOT / "public/brand/logo.webp").convert("RGBA")
    logo = logo.resize((220, round(220 * logo.height / logo.width)), Image.LANCZOS)
    card.paste(logo, (64, 48), logo)
    d = ImageDraw.Draw(card)
    y = 48 + logo.height + 24
    d.rectangle((64, y, 124, y + 5), fill=CYAN)
    d.text((64, y + 18), "ATX", font=font("segoeuib.ttf", 64), fill=NAVY)
    for i, line in enumerate(["The AI-native turbo design", "digital platform"]):
        d.text((64, y + 100 + i * 44), line, font=font("segoeui.ttf", 36), fill=NAVY)
    d.text((64, H - 64), "in collaboration with TurboTides", font=font("segoeui.ttf", 26), fill=MUTED)

    still = Image.open(ROOT / "public/media/impeller-still.webp").convert("RGB")
    pw, ph = 600, 630
    scale = max(pw / still.width, ph / still.height)
    still = still.resize((round(still.width * scale), round(still.height * scale)), Image.LANCZOS)
    left, top = (still.width - pw) // 2, (still.height - ph) // 2
    card.paste(still.crop((left, top, left + pw, top + ph)), (W - pw, 0))
    card.save(ROOT / "app/opengraph-image.png", optimize=True)
    (ROOT / "app/opengraph-image.alt.txt").write_text(
        "The Turbo Intelligence: ATX, the AI-native turbo design digital platform, in collaboration with TurboTides, "
        "beside a centrifugal impeller from ATX.\n", encoding="utf-8")
    print("app/opengraph-image.png")


if __name__ == "__main__":
    main()
