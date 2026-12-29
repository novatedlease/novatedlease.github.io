"""Build ORIX price examples from two private Reddit screenshots.

The 2025 petrol quote prints a nonzero FBT base value but no drive-away total.
The 2026 EV quote prints zero for FBT despite a nonzero vehicle price. Never
publish the unredacted source images; only the redacted excerpts below.
"""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = Path('/Users/changyang1230/Projects/novated-lease-guide/private/quote-review-2026-11')
OUT = ROOT / 'docs/assets/images/quote-guide/orix'
MANIFEST = ROOT / 'docs/assets/images/quote-guide/manifest.json'
OUT.mkdir(parents=True, exist_ok=True)
BLUE, RED, ORANGE, WHITE = '#0b5cab', '#c81e1e', '#e65100', 'white'
FONT = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 18)
CALC_FONT = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 19)

def marker(draw, x, y, label=None, avoid=False):
    draw.ellipse((x-14, y-14, x+14, y+14), fill=RED if avoid else BLUE, outline=WHITE, width=2)
    if avoid:
        draw.line((x-6, y-6, x+6, y+6), fill=WHITE, width=3)
        draw.line((x-6, y+6, x+6, y-6), fill=WHITE, width=3)
    else:
        box=draw.textbbox((0,0),label,font=FONT)
        draw.text((x-(box[2]-box[0])/2,y-(box[3]-box[1])/2-box[1]),label,font=FONT,fill=WHITE)

# The public screenshot is itself only an excerpt of a quote page. Crop out
# vehicle description and image; keep the genuine pricing table and its labels.
petrol_src = Image.open(PRIVATE / 'images-2025-09/1nnfgrg_1.jpg').convert('RGB')
assert petrol_src.size == (1050, 496), 'Review redaction if source dimensions change'
petrol = petrol_src.crop((0, 0, 490, 348))
d = ImageDraw.Draw(petrol)
d.rectangle((362, 36, 465, 336), fill=WHITE)  # every price and the FBT amount
d.rounded_rectangle((10, 309, 462, 343), radius=5, outline=ORANGE, width=3)
marker(d, 472, 326, '1')  # printed, nonzero FBT base value
# Drive-away = FBT base value (inc GST) + the four rows that are added as printed
# (stamp duty, registration & CTP, Luxury Car Tax, GST not recoverable). The
# car-price rows above them are already inside the FBT base value, so they stay
# unmarked. Cross out the GST-exclusive capital cost, a tempting wrong shortcut.
d.rounded_rectangle((10, 151, 462, 274), radius=5, outline=ORANGE, width=3)
marker(d, 472, 168, '2')
d.rounded_rectangle((10, 277, 462, 305), radius=5, outline=RED, width=2)
marker(d, 472, 291, avoid=True)
petrol.save(OUT / 'redacted-price-breakdown.webp', quality=90)
base = petrol.crop((0, 274, 490, 348))
base.save(OUT / 'field-baseValue-nonzero.webp', quality=90)

# The drive-away view: the same table with the FBT base value and the four
# added rows both marked 2, joined by "+", and the sum spelled out underneath.
parts = Image.new('RGB', (490, 412), WHITE)
parts.paste(petrol_src.crop((0, 0, 490, 348)), (0, 0))
d = ImageDraw.Draw(parts)
d.rectangle((362, 36, 465, 346), fill=WHITE)
d.rounded_rectangle((10, 151, 462, 274), radius=5, outline=ORANGE, width=3)
marker(d, 472, 168, '2')
d.rounded_rectangle((10, 309, 462, 343), radius=5, outline=ORANGE, width=3)
marker(d, 472, 326, '2')
d.rounded_rectangle((10, 277, 462, 305), radius=5, outline=RED, width=2)
marker(d, 472, 291, avoid=True)
d.rectangle((0, 348, 489, 411), fill='#e6f1ff')
d.text((13, 353), 'Drive-away = add up both outlined boxes', font=CALC_FONT, fill='#064b89')
d.text((13, 381), 'Add the four rows as printed (no × 1.10)', font=CALC_FONT, fill='#064b89')
parts.save(OUT / 'field-driveaway-parts.webp', quality=90)

# The focused FBT view groups only the four ex-GST vehicle-price rows. Prices
# are erased before the annotation is drawn; on-road rows remain outside it.
base_calc = Image.new('RGB', (490, 241), WHITE)
base_calc.paste(petrol_src.crop((0, 0, 490, 177)), (0, 0))
d = ImageDraw.Draw(base_calc)
d.rectangle((362, 36, 465, 177), fill=WHITE)
d.rounded_rectangle((10, 37, 461, 148), radius=5, outline=ORANGE, width=3)
d.line((468, 39, 476, 39), fill=ORANGE, width=3)
d.line((476, 39, 476, 147), fill=ORANGE, width=3)
d.line((468, 147, 476, 147), fill=ORANGE, width=3)
d.rectangle((0, 177, 489, 240), fill='#e6f1ff')
d.text((13, 182), 'Retail + options + delivery − discounts', font=CALC_FONT, fill='#064b89')
d.text((13, 210), 'Then × 1.10 if these prices exclude GST', font=CALC_FONT, fill='#064b89')
base_calc.save(OUT / 'field-baseValue-calculation.webp', quality=90)

ev_src = Image.open(PRIVATE / 'images-aug-nov-2026/1xo5ufn_0.jpg').convert('RGB')
assert ev_src.size == (861, 460), 'Review redaction if source dimensions change'
ev = ev_src.crop((0, 385, 425, 460))
d = ImageDraw.Draw(ev)
d.rectangle((306, 5, 405, 74), fill=WHITE)  # the two quoted amounts
d.rounded_rectangle((9, 38, 405, 72), radius=5, outline=ORANGE, width=3)
marker(d, 410, 55, avoid=True)  # this EV quote printed a zero placeholder
ev.save(OUT / 'field-baseValue-zero.webp', quality=90)

manifest = json.loads(MANIFEST.read_text())
for name, image in [
    ('redacted-price-breakdown.webp', petrol),
    ('field-baseValue-nonzero.webp', base),
    ('field-baseValue-calculation.webp', base_calc),
    ('field-driveaway-parts.webp', parts),
    ('field-baseValue-zero.webp', ev),
]:
    manifest['images'][f'orix/{name}'] = {'w': image.width, 'h': image.height}
MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
print('Built five redacted ORIX price examples')
