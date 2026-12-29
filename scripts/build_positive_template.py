"""Build the Positive Salary Packaging quote guide artwork from a private Reddit quote image.

Source: Reddit post 1w41xta (Aug 2026), both pages; an Oct 2026 quote (1xbhgat) has the same layout.
Source JPGs stay private: only the redacted, numbered WebP files written to docs/assets are
publishable. Also updates the Positive Salary Packaging entries in the quote-guide manifest.

Redaction: every word with a digit or "$" (percentages kept), dates, quote reference, consultant and
customer details, and the car's make, model and variant.
"""
import json
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import pytesseract
from pytesseract import Output

ROOT = Path(__file__).resolve().parents[1]
SRC = Path('/Users/changyang1230/Projects/novated-lease-guide/private/quote-review-2026-11/images-aug-nov-2026')
OUT = ROOT / 'docs/assets/images/quote-guide/positive'
MANIFEST = ROOT / 'docs/assets/images/quote-guide/manifest.json'
OUT.mkdir(parents=True, exist_ok=True)
MARK = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 26)
NOTE = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 18)
LEFT, RIGHT = 56, 24   # white margin for the numbered circles


def bg(im, x, y):
    """Local background colour: the most common colour in a small strip left of (x, y)."""
    x0 = max(0, x - 14)
    px = [im.getpixel((xx, yy)) for xx in range(x0, max(x0 + 1, x - 2)) for yy in (y - 3, y, y + 3) if 0 <= yy < im.height]
    return max(set(px), key=px.count) if px else (255, 255, 255)


def wipe(im, box, label=None, colour=None):
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = box
    fill = colour or bg(im, x0, (y0 + y1) // 2)
    d.rectangle(box, fill=fill)
    if label:
        d.text((x0 + 8, y0 + 6), label, font=NOTE, fill='#6b7280')


def redact_figures(im, keep=lambda x, y, w: False):
    data = pytesseract.image_to_data(im, output_type=Output.DICT)
    boxes = []
    for i, word in enumerate(data['text']):
        word = word.strip()
        if not word or '%' in word or not re.search(r'\d|\$', word):
            continue
        x, y, w, h = (data[k][i] for k in ('left', 'top', 'width', 'height'))
        if keep(x, y, word):
            continue
        boxes.append((x - 3, y - 3, x + w + 4, y + h + 4))
    for b in boxes:
        wipe(im, b)


def padded(im):
    page = Image.new('RGB', (im.width + LEFT + RIGHT, im.height), 'white')
    page.paste(im, (LEFT, 0))
    return page


MARKS = []  # (markers dict, field, rect in source pixels)


def marker(d, label, rect, cx=None, cy=None, markers=None, field=None, scale=1.0):
    if markers is not None and field:
        MARKS.append((markers, field, rect))
    x0, y0, x1, y1 = rect[0] + LEFT, rect[1], rect[2] + LEFT, rect[3]
    d.rounded_rectangle((x0, y0, x1, y1), radius=8, outline='#ea6a29', width=4)
    cx = (cx + LEFT) if cx is not None else x0 - 26
    cy = cy if cy is not None else (y0 + y1) / 2
    r = 20
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#15549a', outline='white', width=3)
    box = d.textbbox((0, 0), label, font=MARK)
    d.text((cx - (box[2] - box[0]) / 2, cy - (box[3] - box[1]) / 2 - box[1]), label, font=MARK, fill='white')
    if markers is not None and field:
        markers.setdefault(field, []).append({'label': label, 'y': round(y0 * scale), 'h': round((y1 - y0) * scale)})


# Page 1: customer, vehicle and savings.
p1 = Image.open(SRC / '1w41xta_1.jpg').convert('RGB')
WHITE = (255, 255, 255)
wipe(p1, (612, 52, 1162, 210), 'Quote details removed', colour=WHITE)
wipe(p1, (250, 276, 582, 425), colour=(247, 247, 247))
wipe(p1, (262, 548, 582, 748), 'Vehicle details removed', colour=WHITE)
wipe(p1, (600, 618, 660, 660), colour=WHITE)           # broken car-photo icon
wipe(p1, (40, 1624, 1162, 1662), colour=WHITE)          # quote reference and validity date
# Figures the text recognition misses on the coloured tiles.
for x0, x1, y0, y1 in ((40, 250, 1105, 1136), (255, 470, 1105, 1136), (475, 690, 1097, 1123), (690, 905, 1117, 1147), (910, 1125, 1097, 1123)):
    wipe(p1, (x0 + 8, y0, x1 - 8, y1), colour=p1.getpixel((x0 + 10, 1150)))
wipe(p1, (450, 952, 632, 1016), colour=p1.getpixel((640, 970)))
for x0, x1 in ((40, 305), (310, 578), (582, 850), (855, 1125)):
    wipe(p1, (x1 - 75, 1225, x1 - 6, 1285), colour=p1.getpixel((x1 - 77, 1222)))
    wipe(p1, (x1 - 75, 1318, x1 - 6, 1378), colour=p1.getpixel((x1 - 77, 1315)))
for x0, x1 in ((40, 396), (400, 795), (800, 1190)):
    wipe(p1, (x0 + 8, 1510, x0 + 200, 1562), colour=p1.getpixel((x0 + 6, 1508)))
redact_figures(p1, keep=lambda x, y, w: (x < 140 and y < 210))

# Page 2: running costs, payroll, taxation and the authorisation terms.
p2 = Image.open(SRC / '1w41xta_0.jpg').convert('RGB')
wipe(p2, (612, 52, 1162, 210), 'Quote details removed', colour=WHITE)
wipe(p2, (40, 1452, 1162, 1492), colour=WHITE)
redact_figures(p2, keep=lambda x, y, w: (x < 140 and y < 210) or 1240 < y < 1350)

P1, P2 = padded(p1), padded(p2)
WIDTH = 1400
s1, s2 = min(1, WIDTH / P1.width), min(1, WIDTH / P2.width)
CLEAN1, CLEAN2 = P1.copy(), P2.copy()

d = ImageDraw.Draw(P1)
m1 = {}
marker(d, '11', (616, 280, 1160, 307), cx=592, markers=m1, field='mileage', scale=s1)
marker(d, '6', (616, 399, 1160, 425), cx=592, markers=m1, field='residual', scale=s1)
marker(d, '3', (40, 428, 582, 455), markers=m1, field='term', scale=s1)
marker(d, '2', (616, 582, 1160, 610), cx=592, markers=m1, field='driveaway', scale=s1)


def cross(d, rect, cx, cy):
    x0, y0, x1, y1 = rect[0] + LEFT, rect[1], rect[2] + LEFT, rect[3]
    d.rounded_rectangle((x0, y0, x1, y1), radius=8, outline='#c62828', width=4)
    r = 20
    cx += LEFT
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#c62828', outline='white', width=3)
    box = d.textbbox((0, 0), 'X', font=MARK)
    d.text((cx - (box[2] - box[0]) / 2, cy - (box[3] - box[1]) / 2 - box[1]), 'X', font=MARK, fill='white')


cross(d, (38, 1210, 306, 1298), 14, 1254)              # the "Finance" tile: not the payment to enter

d = ImageDraw.Draw(P2)
m2 = {}
marker(d, '7', (40, 305, 582, 336), markers=m2, field='payment', scale=s2)
marker(d, '9', (40, 337, 582, 528), markers=m2, field='running', scale=s2)
marker(d, '10', (40, 530, 582, 562), markers=m2, field='fees', scale=s2)
marker(d, '8', (40, 1031, 582, 1062), markers=m2, field='luxAdj', scale=s2)
marker(d, '1', (616, 1031, 1160, 1062), cx=592, markers=m2, field='baseValue', scale=s2)
marker(d, '4', (72, 1288, 560, 1310), cx=46, markers=m2, field='defer', scale=s2)


def shrink(im, s):
    return im if s == 1 else im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


images = {}
page1, page2 = shrink(P1, s1), shrink(P2, s2)
page1.save(OUT / 'redacted-quote-page-1.webp', quality=86)
page2.save(OUT / 'redacted-quote.webp', quality=86)
images['positive/redacted-quote-page-1.webp'] = {'w': page1.width, 'h': page1.height}
images['positive/redacted-quote.webp'] = {'w': page2.width, 'h': page2.height}
W1, W2 = P1.width, P2.width


def stack(*parts):
    w = max(p.width for p in parts)
    out = Image.new('RGB', (w, sum(p.height for p in parts) + 12 * (len(parts) - 1)), 'white')
    y = 0
    for p in parts:
        out.paste(p, (0, y))
        y += p.height + 12
    return out


TICK = '#1e8e4e'


def ticked(page, rects, top=None):
    """The clean page with only these lines outlined and a green tick beside the first, cropped tight."""
    im = page.copy()
    d = ImageDraw.Draw(im)
    for i, (x0, y0, x1, y1) in enumerate(rects):
        x0, x1 = x0 + LEFT, x1 + LEFT
        d.rounded_rectangle((x0, y0, x1, y1), radius=8, outline='#ea6a29', width=4)
        cx, cy, r = x0 - 26, (y0 + y1) / 2, 18
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=TICK)
        d.line([(cx - 8, cy), (cx - 2, cy + 7), (cx + 9, cy - 7)], fill='white', width=4, joint='curve')
    pad = 26
    parts = []
    for i, (x0, y0, x1, y1) in enumerate(rects):
        y_top = min(top, y0 - pad) if (top is not None and i == 0) else y0 - pad
        parts.append(im.crop((0, max(0, y_top), im.width, min(im.height, y1 + pad))))
    return parts[0] if len(parts) == 1 else stack(*parts)


HEADER_TOP = {'payment': 278, 'running': 278, 'fees': 278}  # keep the column headings in these crops
crops = {}
by_field = {}
for markers, field, rect in MARKS:
    by_field.setdefault(field, []).append((CLEAN1 if markers is m1 else CLEAN2, rect))
for field, items in by_field.items():
    if field == 'term':
        continue  # term pictures are kept for the providers the tests allow
    page = items[0][0]
    crops[field] = ticked(page, [r for pg, r in items if pg is page], HEADER_TOP.get(field)) if all(pg is page for pg, _ in items) else stack(*[ticked(pg, [r]) for pg, r in items])
for old in OUT.glob('field-*.webp'):
    old.unlink()
for field, c in crops.items():
    c = shrink(c, min(1, WIDTH / c.width))
    c.save(OUT / f'field-{field}.webp', quality=88)
    images[f'positive/field-{field}.webp'] = {'w': c.width, 'h': c.height}

m = json.loads(MANIFEST.read_text())
m['images'] = {k: v for k, v in m['images'].items() if not k.startswith('positive/')}
m['images'].update(images)
m['pages']['positive'] = {'image': 'positive/redacted-quote.webp', 'w': page2.width, 'h': page2.height}
m['markers']['positive'] = {k: v for k, v in m2.items()}
labels = {}
for src in (m1, m2):
    for f, v in src.items():
        for x in v:
            if x['label'] not in labels.setdefault(f, []):
                labels[f].append(x['label'])
m['lineLabels']['positive'] = dict(sorted(labels.items()))
MANIFEST.write_text(json.dumps(m, indent=2, ensure_ascii=False) + '\n')
print('Created', len(images), 'Positive Salary Packaging images')
