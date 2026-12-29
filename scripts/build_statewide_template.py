"""Build the Statewide quote guide artwork from the private, re-typeset copy of a Reddit quote.

Source: Reddit post 1y9opr0 (30 Nov 2026), a Statewide Novated Leasing quote for Queensland
Government staff. The original screenshots were too blurry to read, so each page was upscaled and
its text redrawn from OCR and a manual reading (private/quote-review-2026-11/images-2026-12/
statewide-1y9opr0/work/render_p*.py). Run those with REDACT=1 first: that writes page1_public.png
and page2_public.png with customer and consultant details and every dollar figure removed.

Only the numbered WebP files written to docs/assets are publishable. Also updates the Statewide
entries in docs/assets/images/quote-guide/manifest.json.
"""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SRC = Path('/Users/changyang1230/Projects/novated-lease-guide/private/quote-review-2026-11/images-2026-12/statewide-1y9opr0')
OUT = ROOT / 'docs/assets/images/quote-guide/statewide'
MANIFEST = ROOT / 'docs/assets/images/quote-guide/manifest.json'
OUT.mkdir(parents=True, exist_ok=True)
MARK = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 30)
LEFT, RIGHT, WIDTH = 64, 80, 1400  # margins for the numbered circles; published width


def padded(name):
    im = Image.open(SRC / name).convert('RGB')
    page = Image.new('RGB', (im.width + LEFT + RIGHT, im.height), 'white')
    page.paste(im, (LEFT, 0))
    return page


def marker(d, label, rect, cx=None, cy=None, trap=False, markers=None, field=None, scale=1.0):
    x0, y0, x1, y1 = [v + (LEFT if i % 2 == 0 else 0) for i, v in enumerate(rect)]
    d.rounded_rectangle((x0, y0, x1, y1), radius=9, outline='#c62828' if trap else '#ea6a29', width=5)
    cx = (cx + LEFT) if cx is not None else x0 - 32
    cy = cy if cy is not None else ((y0 + y1) / 2 if y1 - y0 < 90 else y0 + 26)
    r = 23
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#c62828' if trap else '#15549a', outline='white', width=4)
    box = d.textbbox((0, 0), label, font=MARK)
    d.text((cx - (box[2] - box[0]) / 2, cy - (box[3] - box[1]) / 2 - box[1]), label, font=MARK, fill='white')
    if markers is not None and field:
        markers.setdefault(field, []).append({'label': label, 'y': round(y0 * scale), 'h': round((y1 - y0) * scale)})


# Page 1: the summary page. Field numbers match the calculator.
p1 = padded('page1_public.png')
s1 = WIDTH / p1.width
d = ImageDraw.Draw(p1)
m1 = {}
marker(d, '2', (50, 918, 1000, 968), markers=m1, field='driveaway', scale=s1)
marker(d, '1', (50, 1088, 1000, 1131), markers=m1, field='baseValue', scale=s1)
marker(d, '3', (50, 1133, 1000, 1176), markers=m1, field='term', scale=s1)
marker(d, '4', (1090, 1133, 1480, 1176), cx=1062, markers=m1, field='defer', scale=s1)
marker(d, '6', (50, 1178, 1290, 1220), markers=m1, field='residual', scale=s1)
marker(d, '11', (50, 1222, 1000, 1262), markers=m1, field='mileage', scale=s1)
marker(d, '7', (205, 2093, 400, 2166), cx=428, cy=2129, markers=m1, field='payment', scale=s1)

# Page 2: the Details page.
p2 = padded('page2_public.png')
s2 = WIDTH / p2.width
d = ImageDraw.Draw(p2)
m2 = {}
marker(d, 'X', (758, 222, 1138, 274), cx=734, trap=True)
marker(d, '7', (1572, 172, 1712, 276), cx=1806, markers=m2, field='payment', scale=s2)
marker(d, '9', (1572, 278, 1712, 518), cx=1806, markers=m2, field='running', scale=s2)
marker(d, '10', (1572, 520, 1712, 562), cx=1806, markers=m2, field='fees', scale=s2)
marker(d, '5', (1095, 762, 1712, 790), cx=1070, markers=m2, field='docFee', scale=s2)
marker(d, '4', (36, 1321, 1470, 1350), markers=m2, field='defer', scale=s2)


def shrink(im, s):
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


images = {}
page1, page2 = shrink(p1, s1), shrink(p2, s2)
page1.save(OUT / 'redacted-quote-page-1.webp', quality=86)
page2.save(OUT / 'redacted-quote.webp', quality=86)
images['statewide/redacted-quote-page-1.webp'] = {'w': page1.width, 'h': page1.height}
images['statewide/redacted-quote.webp'] = {'w': page2.width, 'h': page2.height}
W1, W2 = p1.width, p2.width
crops = {  # field: (page, box in padded source pixels)
    'driveaway': (1, (0, 900, W1, 1100)),
    'baseValue': (1, (0, 1070, W1, 1150)),
    'term': (1, (0, 1118, W1, 1192)),
    'defer': (2, (0, 1300, W2, 1370)),
    'residual': (1, (0, 1162, W1, 1236)),
    'mileage': (1, (0, 1206, W1, 1280)),
    'payment': (2, (0, 160, W2, 290)),
    'running': (2, (0, 160, W2, 575)),
    'fees': (2, (0, 160, W2, 575)),
    'docFee': (2, (0, 720, W2, 855)),
}
for field, (pg, box) in crops.items():
    src, s = (p1, s1) if pg == 1 else (p2, s2)
    c = shrink(src.crop(box), s)
    c.save(OUT / f'field-{field}.webp', quality=88)
    images[f'statewide/field-{field}.webp'] = {'w': c.width, 'h': c.height}

m = json.loads(MANIFEST.read_text())
m['images'] = {k: v for k, v in m['images'].items() if not k.startswith('statewide/')}
m['images'].update(images)
m['pages']['statewide'] = {'image': 'statewide/redacted-quote.webp', 'w': page2.width, 'h': page2.height}
m['markers']['statewide'] = {k: v for k, v in m2.items()}
labels = {}
for src in (m1, m2):
    for f, v in src.items():
        for x in v:
            if x['label'] not in labels.setdefault(f, []):
                labels[f].append(x['label'])
m['lineLabels']['statewide'] = dict(sorted(labels.items()))
MANIFEST.write_text(json.dumps(m, indent=2, ensure_ascii=False) + '\n')
print('Created', len(images), 'Statewide images')
