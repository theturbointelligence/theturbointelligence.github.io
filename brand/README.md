# Brand

The Turbo Intelligence's own marks, as the owner gave them on 15 December 2026. Keep these files byte-for-byte; make
new sizes from them, never edit them.

| File | What it is | Where it is used |
|---|---|---|
| `channel-logo.png` | The channel's logo: the turbofan over "The Turbo Intelligence", blue ink on paper, 1254 x 1254 | The website, for now (the owner's word), through the web copies below |
| `video-watermark.png` | The TTI mark, glossy blue with an orange stroke, transparent, 1254 x 1254 | The channel's video watermark; not served by the site |

## Web copies

`make_web_copies.py` takes the paper out of the channel logo (so it sits on any light background) and writes:

- `public/brand/mark.png`: the turbofan alone, 96 px high, for the header;
- `public/brand/logo.webp`: the whole logo, 640 px wide, for pages and sharing images;
- `app/icon.png` (64 px) and `app/apple-icon.png` (180 px, on white): the favicon and touch icon.

Run it again after changing the logo: `python brand/make_web_copies.py` (Pillow and NumPy).

The logo is blue ink, so it doesn't read on the navy footer or the graphite channel band: use it on white or mist only.
