"""Build the Eziway quote guide artwork from a private Reddit quote image.

Source: Reddit post 1ycg3r3 (Dec 2026), two screenshots of the "Your novated lease, made simple" layout.
Older Eziway quotes (1shfl10, Apr 2026; 1wuxs4g, Oct 2026) use a grey layout with the same pay cycle budget.
Source images stay private: only the redacted, numbered WebP files written to docs/assets are
publishable. Also updates the Eziway entries in the quote-guide manifest.

The screenshots are small (about 650 px wide), so they are enlarged 2x before text recognition and marking.

Redaction: every word with a digit or "$" (percentages kept), the quote date, the salary sentence,
and the car's make, model and variant.
"""
import json
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import pytesseract
from pytesseract import Output

ROOT = Path(__file__).resolve().parents[1]
SRC = Path('/Users/changyang1230/Projects/novated-lease-guide/private/quote-review-2026-11/images-2026-12')
OUT = ROOT / 'docs/assets/images/quote-guide/eziway'
MANIFEST = ROOT / 'docs/assets/images/quote-guide/manifest.json'
OUT.mkdir(parents=True, exist_ok=True)
MARK = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 26)
NOTE = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 18)
LEFT, RIGHT = 56, 24   # white margin for the numbered circles
S = 2                  # enlargement; all rectangles below are in source (1x) pixels


def sc(box):
    return tuple(round(v * S) for v in box)


def bg(im, x, y):
    """Local background colour: the most common colour in a small strip left of (x, y)."""
    x0 = max(0, x - 14)
    px = [im.getpixel((xx, yy)) for xx in range(x0, max(x0 + 1, x - 2)) for yy in (y - 3, y, y + 3) if 0 <= yy < im.height]
    return max(set(px), key=px.count) if px else (255, 255, 255)


def wipe(im, box, label=None, colour=None, scaled=False):
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = box if scaled else sc(box)
    fill = colour or bg(im, x0, (y0 + y1) // 2)
    d.rectangle((x0, y0, x1, y1), fill=fill)
    if label:
        d.text((x0 + 8, y0 + 4), label, font=NOTE, fill='#6b7280')


def redact_figures(im):
    data = pytesseract.image_to_data(im, output_type=Output.DICT)
    boxes = []
    for i, word in enumerate(data['text']):
        word = word.strip()
        if not word or '%' in word or not re.search(r'\d|\$', word):
            continue
        x, y, w, h = (data[k][i] for k in ('left', 'top', 'width', 'height'))
        boxes.append((x - 3, y - 3, x + w + 4, y + h + 4))
    for b in boxes:
        wipe(im, b, scaled=True)


def load(name):
    im = Image.open(SRC / name).convert('RGB')
    return im.resize((im.width * S, im.height * S), Image.LANCZOS)


def padded(im):
    page = Image.new('RGB', (im.width + LEFT + RIGHT, im.height), 'white')
    page.paste(im, (LEFT, 0))
    return page


MARKS = []  # (markers dict, field, rect in enlarged pixels)


def marker(d, label, rect, cx=None, markers=None, field=None, scale=1.0):
    rect = sc(rect)
    if markers is not None and field:
        MARKS.append((markers, field, rect))
    x0, y0, x1, y1 = rect[0] + LEFT, rect[1], rect[2] + LEFT, rect[3]
    d.rounded_rectangle((x0, y0, x1, y1), radius=8, outline='#ea6a29', width=4)
    cx = (cx * S + LEFT) if cx is not None else x0 - 26
    cy = (y0 + y1) / 2
    r = 20
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#15549a', outline='white', width=3)
    box = d.textbbox((0, 0), label, font=MARK)
    d.text((cx - (box[2] - box[0]) / 2, cy - (box[3] - box[1]) / 2 - box[1]), label, font=MARK, fill='white')
    if markers is not None and field:
        markers.setdefault(field, []).append({'label': label, 'y': round(y0 * scale), 'h': round((y1 - y0) * scale)})


def cross(d, rect, cx):
    x0, y0, x1, y1 = sc(rect)
    x0, x1 = x0 + LEFT, x1 + LEFT
    d.rounded_rectangle((x0, y0, x1, y1), radius=8, outline='#c62828', width=4)
    r = 20
    cx = cx * S + LEFT
    cy = (y0 + y1) / 2
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#c62828', outline='white', width=3)
    box = d.textbbox((0, 0), 'X', font=MARK)
    d.text((cx - (box[2] - box[0]) / 2, cy - (box[3] - box[1]) / 2 - box[1]), 'X', font=MARK, fill='white')


DARK = (21, 27, 23)
WHITE = (255, 255, 255)

# Page 1: headline figures and "Your car".
p1 = load('1ycg3r3_0.png')
DARK = p1.getpixel((20 * S, 20 * S))
wipe(p1, (26, 72, 300, 108), 'Car and wording removed', colour=DARK)       # "Your <car>, in plain numbers ..."
wipe(p1, (26, 118, 290, 142), colour=DARK)                                  # quote number and quote date
wipe(p1, (44, 272, 250, 290), colour=WHITE)                                 # "same <car> after tax"
wipe(p1, (36, 326, 632, 384), 'Estimate note removed (it names the salary, quote and date)', colour=p1.getpixel((40 * S, 330 * S)))
wipe(p1, (36, 436, 360, 486), 'Vehicle details removed', colour=WHITE)
redact_figures(p1)
wipe(p1, (40, 234, 262, 294), 'Saving wording removed', colour=WHITE)     # "That is $N more ... the same <car>": OCR splits the green figure
wipe(p1, (1094, 316, 1113, 358), colour=WHITE, scaled=True)                                # lease years in "Tax saved over N years"

# Page 2: pay comparison and pay cycle budget.
p2 = load('1ycg3r3_1.png')
wipe(p2, (448, 312, 600, 342), colour=p2.getpixel((460 * S, 314 * S)))     # benefit per pay (white on green)
redact_figures(p2)

P1, P2 = padded(p1), padded(p2)
WIDTH = 1400
s1, s2 = min(1, WIDTH / P1.width), min(1, WIDTH / P2.width)
CLEAN1, CLEAN2 = P1.copy(), P2.copy()

d = ImageDraw.Draw(P1)
m1 = {}
marker(d, '2', (500, 440, 622, 484), cx=487, markers=m1, field='driveaway', scale=s1)
marker(d, '1', (40, 545, 176, 576), cx=162, markers=m1, field='baseValue', scale=s1)
marker(d, '11', (183, 545, 320, 576), cx=306, markers=m1, field='mileage', scale=s1)
marker(d, '3', (326, 545, 462, 576), cx=448, markers=m1, field='term', scale=s1)
marker(d, '6', (183, 582, 320, 612), cx=306, markers=m1, field='residual', scale=s1)
cross(d, (266, 150, 444, 300), 252)            # "Estimated effective pay cycle cost": not the payment

d = ImageDraw.Draw(P2)
m2 = {}
cross(d, (18, 113, 612, 137), 4)               # "Pre tax novated lease payment": the whole package, not the finance payment
marker(d, '7', (18, 438, 612, 460), markers=m2, field='payment', scale=s2)
marker(d, '9', (18, 464, 612, 593), markers=m2, field='running', scale=s2)
marker(d, '10', (18, 607, 612, 629), markers=m2, field='fees', scale=s2)


def shrink(im, s):
    return im if s == 1 else im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


images = {}
page1, page2 = shrink(P1, s1), shrink(P2, s2)
page1.save(OUT / 'redacted-quote-page-1.webp', quality=86)
page2.save(OUT / 'redacted-quote.webp', quality=86)
images['eziway/redacted-quote-page-1.webp'] = {'w': page1.width, 'h': page1.height}
images['eziway/redacted-quote.webp'] = {'w': page2.width, 'h': page2.height}

TICK = '#1e8e4e'


def ticked(page, rects, top=None):
    """The clean page with only these lines outlined and a green tick beside the first, cropped tight."""
    im = page.copy()
    d = ImageDraw.Draw(im)
    for x0, y0, x1, y1 in rects:
        x0, x1 = x0 + LEFT, x1 + LEFT
        d.rounded_rectangle((x0, y0, x1, y1), radius=8, outline='#ea6a29', width=4)
        cx, cy, r = x0 - 26 if x0 > 60 else 30, (y0 + y1) / 2, 18
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=TICK)
        d.line([(cx - 8, cy), (cx - 2, cy + 7), (cx + 9, cy - 7)], fill='white', width=4, joint='curve')
    pad = 26
    y0 = min(r[1] for r in rects) - pad
    if top is not None:
        y0 = min(y0, top)
    y1 = max(r[3] for r in rects) + pad
    return im.crop((0, max(0, y0), im.width, min(im.height, y1)))


HEADER_TOP = {'payment': 380 * S, 'running': 380 * S, 'fees': 380 * S}  # keep the "Your pay cycle budget" heading
for old in OUT.glob('field-*.webp'):
    old.unlink()
for markers, field, rect in MARKS:
    if field == 'term':
        continue  # term pictures are kept for the providers the tests allow
    page = CLEAN1 if markers is m1 else CLEAN2
    c = ticked(page, [rect], HEADER_TOP.get(field))
    c = shrink(c, min(1, WIDTH / c.width))
    c.save(OUT / f'field-{field}.webp', quality=88)
    images[f'eziway/field-{field}.webp'] = {'w': c.width, 'h': c.height}

m = json.loads(MANIFEST.read_text())
m['images'] = {k: v for k, v in m['images'].items() if not k.startswith('eziway/')}
m['images'].update(images)
m['pages']['eziway'] = {'image': 'eziway/redacted-quote.webp', 'w': page2.width, 'h': page2.height}
m['markers']['eziway'] = dict(m2)
labels = {}
for src in (m1, m2):
    for f, v in src.items():
        for x in v:
            if x['label'] not in labels.setdefault(f, []):
                labels[f].append(x['label'])
m['lineLabels']['eziway'] = dict(sorted(labels.items()))
MANIFEST.write_text(json.dumps(m, indent=2, ensure_ascii=False) + '\n')
print('Created', len(images), 'Eziway images')
