"""בונה את תמונות הרקע של המשחק, בסגנון של המקור (החלטה 80):
גרפיקה דו-ממדית של המותג, לוגו ענק מטושטש, קרני אור וזוהר רצפה, ומעליהם התפריטים.
פלט: brand/backdrops/*.svg. ההמרה ל-JPG לאפליקציה: node brand/render_backdrops.mjs (צריך sharp).
הלוגואים נלקחים מ-brand/logo-sketches.html, אז כל שינוי בלוגו מתעדכן גם ברקע.
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'backdrops')
W, H = 1920, 1080

html = open(os.path.join(HERE, 'logo-sketches.html'), encoding='utf-8').read()
svgs = {}
for m in re.finditer(r'<svg viewBox="([^"]+)" role="img" aria-label="([^"]+)">(.*?)</svg>', html, re.S):
    svgs[m.group(2)] = (m.group(1), m.group(3))


def logo(label, prefix):
    vb, body = svgs[label]
    # מזהים ייחודיים לכל שימוש, כדי שלא יתנגשו כשהלוגו מופיע פעמיים באותו קובץ
    body = re.sub(r'id="([^"]+)"', lambda m: f'id="{prefix}{m.group(1)}"', body)
    body = re.sub(r'url\(#([^)]+)\)', lambda m: f'url(#{prefix}{m.group(1)})', body)
    return vb, body


# מותג: (שם הלוגו, צבע ראשי, צבע כהה, צבע קרניים)
BRANDS = {
    'rage': ('LWF Rage logo sketch', '#C8102E', '#1a0508', '#ff4a4a'),
    'throwdown': ('LWF Throwdown logo sketch', '#6B2FA0', '#120724', '#c9b6f2'),
    'ignite': ('LWF Ignite logo sketch', '#FF6A13', '#1a0b02', '#ffb35c'),
    'breakout': ('LWF Breakout logo sketch', '#00C2C7', '#031416', '#8ff3ea'),
    'uproar': ('LWF Uproar logo sketch', '#FFC72C', '#171204', '#ffe58a'),
    'lwf': ('LWF Legends Wrestling Federation logo with custom letters', '#C9A227', '#0b0d14', '#ffe7a0'),
    'ple': ('LWF logo version B, gold crown letters', '#D4AF37', '#120d03', '#fff1b8'),
}


def backdrop(key):
    label, main, dark, beam = BRANDS[key]
    vb, body = logo(label, f'{key}_')
    vw, vh = [float(x) for x in vb.split()[2:4]]
    # הלוגו הגדול: רוחב 135% מהמסך, מעט ימינה, מטושטש וחלש, כמו ברקעים של המקור
    lw = W * (1.0 if key in ('ple', 'lwf') else 1.35)
    lh = lw * vh / vw
    lx, ly = W * 0.5 - lw / 2 + W * 0.06, H * 0.46 - lh / 2
    beams = ''.join(
        f'<path d="M{x} -60 L{x + 120} -60 L{x + 520 + i * 40} {H + 60} L{x + 300 + i * 40} {H + 60} Z" fill="{beam}" opacity="{op}"/>'
        for i, (x, op) in enumerate([(180, .10), (620, .07), (1080, .09), (1500, .06)])
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
  <defs>
    <radialGradient id="base" cx=".58" cy=".38" r=".85">
      <stop offset="0" stop-color="{main}" stop-opacity=".55"/>
      <stop offset=".45" stop-color="{dark}"/>
      <stop offset="1" stop-color="#030406"/>
    </radialGradient>
    <radialGradient id="floor" cx=".5" cy="1.05" r=".6">
      <stop offset="0" stop-color="{main}" stop-opacity=".45"/>
      <stop offset="1" stop-color="{main}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vig" cx=".5" cy=".5" r=".75">
      <stop offset=".55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".85"/>
    </radialGradient>
    <filter id="blurBig" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22"/></filter>
    <filter id="blurBeam" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="40"/></filter>
    <pattern id="scan" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="1" fill="#fff" opacity=".035"/></pattern>
  </defs>
  <rect width="{W}" height="{H}" fill="url(#base)"/>
  <g filter="url(#blurBig)" opacity="{'.7' if key in ('ple', 'lwf') else '.42'}">
    <svg x="{lx:.0f}" y="{ly:.0f}" width="{lw:.0f}" height="{lh:.0f}" viewBox="{vb}" preserveAspectRatio="xMidYMid meet">{body}</svg>
  </g>
  <g filter="url(#blurBeam)">{beams}</g>
  <rect width="{W}" height="{H}" fill="url(#floor)"/>
  <rect width="{W}" height="{H}" fill="url(#scan)"/>
  <rect width="{W}" height="{H}" fill="url(#vig)"/>
</svg>
'''


os.makedirs(OUT, exist_ok=True)
for k in BRANDS:
    open(os.path.join(OUT, f'{k}.svg'), 'w', encoding='utf-8').write(backdrop(k))
print(len(BRANDS), 'backdrops')
