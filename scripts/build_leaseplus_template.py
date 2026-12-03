"""Build the Leaseplus quote guide artwork from a private Reddit quote image.

Source: Reddit post 1y81hte (17 Nov 2026), LeasePLUS pages 1 and 2 (the post also shows a Smart
Leasing quote, not used). Source JPGs stay private: only the redacted, numbered WebP files written
to docs/assets are publishable. Also updates the Leaseplus entries in the quote-guide manifest.

Redaction: every word with a digit or "$" (percentages kept), the date and quote number, the
vehicle details, car photo and award badge, and the poster's own black boxes.
"""
import json
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import pytesseract
from pytesseract import Output

ROOT = Path(__file__).resolve().parents[1]
SRC = Path('/Users/changyang1230/novated-lease-guide/private/quote-review-2026-11/images-2026-11')
OUT = ROOT / 'docs/assets/images/quote-guide/leaseplus'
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


def marker(d, label, rect, cx=None, cy=None, markers=None, field=None, scale=1.0):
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


# Page 1: "Your Novated Lease" summary and the savings tiles.
p1 = Image.open(SRC / '1y81hte_0.jpg').convert('RGB')
header_keep = lambda x, y, w: y < 110 or y > 1440   # LeasePLUS phone number, "Page 1 of 5"
wipe(p1, (700, 160, 1000, 212))                       # date
wipe(p1, (58, 148, 352, 356), 'Customer details removed', colour=(243, 244, 246))
wipe(p1, (634, 286, 948, 398), 'Consultant details removed', colour=(243, 244, 246))
wipe(p1, (76, 640, 492, 896), 'Vehicle details removed')
wipe(p1, (500, 612, 990, 930))                        # car photo and award badge
redact_figures(p1, keep=header_keep)
# The FBT method stays: it says which tax treatment the quote assumes, not who the customer is.

# Page 2: "Your Novated Lease in Detail".
p2 = Image.open(SRC / '1y81hte_3.jpg').convert('RGB')
box_blue = p2.getpixel((778, 88))                     # quote number and date box: keep the box, clear its text
wipe(p2, (772, 33, 999, 92), colour=box_blue)
# The deferral note under "Lease Payment" is small italic text: clear it and set it again without the
# payment count and amount, so no neighbouring letters are clipped.
wipe(p2, (154, 252, 760, 274), colour=(255, 255, 255))
ImageDraw.Draw(p2).text((157, 256), "- (On a two-month deferral basis. … monthly payments of $… per month. Comparison",
                         font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Italic.ttf', 13), fill='#111111')
redact_figures(p2, keep=lambda x, y, w: y > 1190 or (250 < y < 276 and x < 720))

P1, P2 = padded(p1), padded(p2)
WIDTH = 1400
s1, s2 = min(1, WIDTH / P1.width), min(1, WIDTH / P2.width)

d = ImageDraw.Draw(P1)
m1 = {}
marker(d, '3', (72, 472, 470, 497), markers=m1, field='term', scale=s1)
marker(d, '11', (72, 498, 470, 523), markers=m1, field='mileage', scale=s1)
marker(d, '1', (72, 525, 470, 552), markers=m1, field='baseValue', scale=s1)
marker(d, '2', (640, 472, 985, 497), cx=612, markers=m1, field='driveaway', scale=s1)
marker(d, '6', (640, 498, 985, 523), cx=612, markers=m1, field='residual', scale=s1)
marker(d, '2', (398, 1262, 527, 1356), cx=372, cy=1309, markers=m1, field='driveaway', scale=s1)

d = ImageDraw.Draw(P2)
m2 = {}
marker(d, '7', (38, 250, 1008, 298), markers=m2, field='payment', scale=s2)
marker(d, '4', (150, 252, 600, 274), cx=176, cy=233, markers=m2, field='defer', scale=s2)
marker(d, '10', (38, 302, 1008, 328), markers=m2, field='fees', scale=s2)
marker(d, '9', (38, 331, 1008, 535), markers=m2, field='running', scale=s2)


def shrink(im, s):
    return im if s == 1 else im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


images = {}
page1, page2 = shrink(P1, s1), shrink(P2, s2)
page1.save(OUT / 'redacted-quote-page-1.webp', quality=86)
page2.save(OUT / 'redacted-quote.webp', quality=86)
images['leaseplus/redacted-quote-page-1.webp'] = {'w': page1.width, 'h': page1.height}
images['leaseplus/redacted-quote.webp'] = {'w': page2.width, 'h': page2.height}
W1, W2 = P1.width, P2.width


def stack(*parts):
    w = max(p.width for p in parts)
    out = Image.new('RGB', (w, sum(p.height for p in parts) + 12 * (len(parts) - 1)), 'white')
    y = 0
    for p in parts:
        out.paste(p, (0, y))
        y += p.height + 12
    return out


crops = {  # field: image
    'baseValue': P1.crop((0, 430, W1, 582)),
    'driveaway': stack(P1.crop((0, 430, W1, 582)), P1.crop((LEFT + 20, 1215, W1, 1365))),
    'residual': P1.crop((0, 430, W1, 582)),
    'mileage': P1.crop((0, 430, W1, 582)),
    'defer': P2.crop((0, 175, W2, 305)),
    'payment': P2.crop((0, 175, W2, 305)),
    'running': P2.crop((0, 175, W2, 580)),
    'fees': P2.crop((0, 175, W2, 580)),
}
for field, c in crops.items():
    c = shrink(c, min(1, WIDTH / c.width))
    c.save(OUT / f'field-{field}.webp', quality=88)
    images[f'leaseplus/field-{field}.webp'] = {'w': c.width, 'h': c.height}

m = json.loads(MANIFEST.read_text())
m['images'] = {k: v for k, v in m['images'].items() if not k.startswith('leaseplus/')}
m['images'].update(images)
m['pages']['leaseplus'] = {'image': 'leaseplus/redacted-quote.webp', 'w': page2.width, 'h': page2.height}
m['markers']['leaseplus'] = {k: v for k, v in m2.items()}
labels = {}
for src in (m1, m2):
    for f, v in src.items():
        for x in v:
            if x['label'] not in labels.setdefault(f, []):
                labels[f].append(x['label'])
m['lineLabels']['leaseplus'] = dict(sorted(labels.items()))
MANIFEST.write_text(json.dumps(m, indent=2, ensure_ascii=False) + '\n')
print('Created', len(images), 'Leaseplus images')
