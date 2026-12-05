"""Make a redacted example of the Maxxia layout whose "Total amount financed" box starts with
"Maxxia drive away price" (GST already taken off), from a reviewed Reddit quote (Dec 2026).

Reads the local private quote archive. Only the masked output is written to the public
quote-guide assets; source amounts never enter this repository.
"""

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / "private/quote-review-2026-11/images-direct"
OUT = ROOT / "docs/assets/images/quote-guide/maxxia"
MANIFEST = ROOT / "docs/assets/images/quote-guide/manifest.json"
PAGE = "redacted-quote-dec2026.webp"
CROP = "field-driveaway-dec2026.webp"

price = Image.open(PRIVATE / "maxxia-2026-12-1ydaomf-price.png").convert("RGB")
financed = Image.open(PRIVATE / "maxxia-2026-12-1ydaomf-financed.png").convert("RGB")
assert price.size == (1260, 1766) and financed.size == (836, 1094), "Source changed; review coordinates"

GREY = (226, 228, 232)
ORANGE = "#ca5500"
GREEN = "#16824a"
RED = (200, 30, 30)
FONT = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 24)


def pill(draw, box):
    x0, y0, x1, y1 = box
    draw.rectangle(box, fill="white")
    cy = (y0 + y1) // 2
    draw.rounded_rectangle((x0 + 10, cy - 7, x1 - 4, cy + 7), radius=7, fill=GREY)


def numbered(draw, rect, number):
    draw.rounded_rectangle(rect, radius=7, outline=ORANGE, width=4)
    x, y = rect[0] - 44, (rect[1] + rect[3]) // 2 - 17
    draw.ellipse((x, y, x + 34, y + 34), fill=GREEN)
    draw.text((x + 17, y + 17), number, font=FONT, fill="white", anchor="mm")


def avoid(draw, rect):
    draw.rounded_rectangle(rect, radius=7, outline=ORANGE, width=4)
    cx, cy = rect[0] - 27, (rect[1] + rect[3]) // 2
    draw.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill=RED)
    draw.line((cx - 7, cy - 7, cx + 7, cy + 7), fill="white", width=4)
    draw.line((cx - 7, cy + 7, cx + 7, cy - 7), fill="white", width=4)


# Price box: blank every amount, keep the labels.
d = ImageDraw.Draw(price)
for box in [(1040, 28, 1230, 70), (1080, 220, 1230, 254), (1080, 264, 1230, 298), (1080, 378, 1230, 412),
            (1080, 422, 1230, 456), (1080, 466, 1230, 500), (1080, 511, 1230, 545)]:
    pill(d, box)
for box in [(345, 622, 466, 656), (424, 736, 545, 768)]:  # amounts inside the savings text
    d.rectangle(box, fill="white")

# Amount financed box: blank the amounts.
f = ImageDraw.Draw(financed)
for box in [(690, 790, 815, 822), (720, 916, 815, 943), (740, 968, 815, 995), (720, 1015, 815, 1042)]:
    pill(f, box)

# Field picture: car price section to "Your Maxxia Novated Leasing Price".
crop = price.crop((0, 170, 1260, 560)).copy()
c = ImageDraw.Draw(crop)
numbered(c, (690, 376 - 170, 1240, 458 - 170), "2")
avoid(c, (515, 509 - 170, 1240, 549 - 170))

# Full page: the price box, then the amount financed box scaled to the same width.
scale = 1260 / 836
fin = financed.crop((0, 780, 836, 1050))
fin = fin.resize((1260, round(fin.height * scale)), Image.LANCZOS)
top = price.crop((0, 0, 1260, 812))
PAD = 50  # room left of the amount financed box for the ✕ marker
page = Image.new("RGB", (1260 + PAD, top.height + 30 + fin.height), "white")
page.paste(top, (PAD, 0))
page.paste(fin, (PAD, top.height + 30))
p = ImageDraw.Draw(page)
numbered(p, (PAD + 690, 376, PAD + 1240, 458), "2")
avoid(p, (PAD + 515, 509, PAD + 1240, 549))
fy = top.height + 30
avoid(p, (PAD + 40, fy + round((916 - 780) * scale), PAD + 1240, fy + round((947 - 780) * scale)))

OUT.mkdir(parents=True, exist_ok=True)
crop.save(OUT / CROP, "WEBP", quality=90)
page.save(OUT / PAGE, "WEBP", quality=88)

manifest = json.loads(MANIFEST.read_text())
for name, img in [(PAGE, page), (CROP, crop)]:
    manifest["images"][f"maxxia/{name}"] = {"w": img.width, "h": img.height}
MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
print("Created redacted Dec 2026 Maxxia page and drive-away crop")
