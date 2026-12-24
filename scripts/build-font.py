#!/usr/bin/env python3
"""Buduje czcionkę „GainForm” z geometrii liter G i F w logo (brand/gainform-logo-original.png).

Uruchom po zmianie kształtów:  pip install fonttools brotli shapely && python3 scripts/build-font.py
Wynik: src/fonts/GainForm.woff2 (aplikacja) i brand/GainForm.ttf (do instalacji na komputerze).

Siatka: 1 jednostka = 1 piksel logo, linia bazowa y=0 (spód litery G), góra liter y=400, kreska 100.
Wielkie G i F to obrysy z logo, z ostrzami schodzącymi pod linię. Pozostałe litery mają tę samą
grubość kreski, ścięcia 45° i ostre końce. Małe litery mają wysokość 290 i kreskę 86.
"""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.affinity import translate
from shapely.geometry import LineString, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
SCALE = 1.75  # wysokość liter 400 -> 700/1000 em
GAP = 34      # odstęp między literami, taki jak szczelina między G i F w logo


def stroke(points, start='', end='', w=100, tip=60):
    """Kreska o stałej grubości; start/end = 'L'/'R' dodaje ostre ścięcie po tej stronie kreski."""
    shape = LineString(points).buffer(w / 2, cap_style='flat', join_style='mitre', mitre_limit=10)
    for side, a, b in ((start, points[1], points[0]), (end, points[-2], points[-1])):
        if not side:
            continue
        dx, dy = b[0] - a[0], b[1] - a[1]
        n = (dx * dx + dy * dy) ** .5
        dx, dy = dx / n, dy / n
        s = w / 2 if side == 'L' else -w / 2
        left, right = (b[0] - dy * s, b[1] + dx * s), (b[0] + dy * s, b[1] - dx * s)
        back = (b[0] - dx, b[1] - dy)
        shape = shape.union(Polygon([left, (left[0] + dx * tip, left[1] + dy * tip), right, back]))
    return shape


def logo(points, x0, top):
    return Polygon([(x - x0, top - y + 400) for x, y in points])


# --- obrysy przerysowane z logo (współrzędne pikseli obrazu) ---
G_TOP = [(330, 425), (670, 425), (597, 520), (378, 520), (270, 625), (378, 730), (490, 730), (543, 785),
         (543, 656), (365, 656), (433, 588), (630, 588)]
G_LOGO = logo(G_TOP + [(630, 1030), (467, 822), (313, 822), (135, 625)], 135, 425)
F_BAR = logo([(755, 435), (1122, 435), (1025, 549), (658, 549)], 658, 435)
F_LOGO = F_BAR.union(logo([(658, 620), (697, 583), (978, 583), (903, 672), (762, 672), (762, 848), (658, 960)], 658, 435))

S = stroke
O = S([(50, 200), (50, 145), (145, 50), (255, 50), (350, 145), (350, 255), (255, 350), (145, 350), (50, 255), (50, 199)])
BOWL = [(50, 350), (250, 350), (320, 290), (320, 215), (260, 155), (50, 155)]
G = {
    'A': S([(50, 60), (50, 230), (170, 350), (330, 350), (330, 60)], 'R', 'L').union(S([(50, 155), (330, 155)], w=84)),
    'B': S([(50, 50), (50, 350), (240, 350), (300, 290), (300, 262), (250, 205), (50, 205)], w=100).union(S([(50, 205), (260, 205), (325, 150), (325, 110), (265, 50), (0, 50)])),
    'C': S([(300, 350), (195, 350), (50, 200), (195, 50), (300, 50)], 'L', 'R', tip=80),
    'D': S([(0, 50), (200, 50), (340, 180), (340, 220), (200, 350), (0, 350)]).union(S([(50, 60), (50, 340)])),
    'E': S([(270, 350), (50, 350), (50, 50), (270, 50)], 'R', 'L', tip=80).union(S([(50, 200), (250, 200)], end='L', w=80)),
    'G': G_LOGO, 'F': F_LOGO,
    'H': S([(50, 60), (50, 340)], 'R', 'R').union(S([(330, 60), (330, 340)], 'L', 'L')).union(S([(50, 200), (330, 200)])),
    'I': S([(50, 60), (50, 340)], 'R', 'R'),
    'J': S([(270, 400), (270, 130), (190, 50), (70, 50)], end='R'),
    'K': S([(50, 60), (50, 340)], 'R', 'R').union(S([(90, 200), (290, 400)], w=105)).union(S([(120, 230), (320, 0)], w=105)).intersection(Polygon([(0, 0), (420, 0), (420, 400), (0, 400)])),
    'L': S([(50, 400), (50, 50), (250, 50)], end='L', tip=80),
    'M': S([(50, 60), (50, 400)], 'R').union(S([(410, 60), (410, 400)], 'L')).union(Polygon([(0, 400), (110, 400), (230, 265), (350, 400), (460, 400), (460, 330), (230, 85), (0, 330)])),
    'N': S([(50, 60), (50, 400)], 'R').union(S([(330, 0), (330, 340)], end='R')).union(Polygon([(0, 400), (110, 400), (380, 110), (380, 0), (270, 0), (0, 290)])),
    'O': O,
    'P': S(BOWL).union(S([(50, 60), (50, 400)], 'R')),
    'Q': O.union(Polygon([(190, 150), (270, 150), (420, 0), (300, 0), (190, 110)])),
    'R': S(BOWL).union(S([(50, 60), (50, 400)], 'R')).union(Polygon([(130, 160), (260, 160), (380, 0), (245, 0)])),
    'S': S([(270, 350), (110, 350), (50, 295), (50, 255), (105, 200), (245, 200), (300, 145), (300, 105), (240, 50), (80, 50)], 'R', 'R', tip=80),
    'T': S([(80, 350), (280, 350)], 'R', 'L', tip=80).union(S([(180, 350), (180, 60)], end='R')),
    'U': S([(50, 400), (50, 150), (150, 50), (330, 50)]).union(S([(330, 0), (330, 340)], end='R')),
    'V': Polygon([(0, 400), (115, 400), (200, 170), (285, 400), (400, 400), (245, 0), (155, 0)]),
    'W': Polygon([(0, 400), (110, 400), (165, 175), (235, 330), (305, 330), (375, 175), (430, 400), (540, 400), (430, 0), (350, 0), (270, 180), (190, 0), (110, 0)]),
    'X': Polygon([(0, 400), (130, 400), (380, 0), (250, 0)]).union(Polygon([(250, 400), (380, 400), (130, 0), (0, 0)])),
    'Y': S([(190, 200), (190, 60)], end='R').union(Polygon([(0, 400), (125, 400), (190, 285), (255, 400), (380, 400), (240, 165), (140, 165)])),
    'Z': S([(80, 350), (340, 350)], 'R').union(S([(0, 50), (260, 50)], end='L', tip=80)).union(Polygon([(205, 320), (340, 320), (340, 300), (135, 80), (0, 80), (0, 100)])).intersection(Polygon([(0, 0), (340, 0), (340, 400), (0, 400)])),
    '0': O,
    '1': S([(130, 0), (130, 400)]).union(Polygon([(0, 270), (100, 400), (150, 400), (150, 300), (0, 270)])),
    '2': S([(60, 350), (240, 350), (300, 290), (300, 250), (100, 50), (290, 50)], 'R', 'L').union(Polygon([(0, 0), (120, 0), (120, 100), (0, 0)])),
    '3': S([(50, 350), (240, 350), (300, 295), (300, 255), (245, 200), (110, 200)], 'R').union(S([(110, 200), (245, 200), (310, 145), (310, 105), (250, 50), (50, 50)], end='R')),
    '4': S([(60, 400), (60, 150), (370, 150)]).union(S([(290, 60), (290, 340)], 'L', 'L')),
    '5': S([(280, 350), (50, 350), (50, 215), (240, 215), (310, 155), (310, 110), (250, 50), (50, 50)], 'R', 'R'),
    '6': S([(290, 350), (180, 350), (50, 220), (50, 110), (110, 50), (250, 50), (310, 110), (310, 155), (250, 215), (50, 215)], 'L'),
    '7': S([(50, 350), (330, 350)], 'R').union(Polygon([(215, 320), (330, 320), (330, 300), (190, 0), (75, 0)])),
    '8': S([(180, 200), (110, 200), (60, 250), (60, 295), (115, 350), (245, 350), (300, 295), (300, 250), (250, 200), (179, 200)]).union(S([(180, 200), (110, 200), (50, 145), (50, 105), (110, 50), (250, 50), (310, 105), (310, 145), (250, 200), (179, 200)])),
    '9': S([(80, 50), (190, 50), (310, 180), (310, 290), (250, 350), (110, 350), (50, 290), (50, 245), (110, 185), (310, 185)], 'L'),
    '.': Polygon([(0, 0), (50, 0), (100, 50), (100, 100), (0, 100)]),
    ',': Polygon([(0, -70), (100, 40), (100, 100), (0, 100)]),
    '-': S([(60, 200), (180, 200)], 'R', 'L', w=90),
    '!': S([(50, 180), (50, 340)], '', 'R').union(Polygon([(0, 0), (50, 0), (100, 50), (100, 100), (0, 100)])),
    ':': Polygon([(0, 30), (100, 30), (100, 130), (0, 130)]).union(Polygon([(0, 250), (100, 250), (100, 350), (0, 350)])),
    '+': S([(0, 200), (280, 200)], w=90).union(S([(140, 60), (140, 340)], w=90)),
    '/': Polygon([(0, 0), (105, 0), (265, 400), (160, 400)]),
}

# --- małe litery ---
def s2(points, start='', end='', w=86, tip=50):
    return stroke(points, start, end, w, tip)


X = 290  # wysokość małych liter
RING = s2([(43, 145), (43, 110), (110, 43), (185, 43), (252, 110), (252, 180), (185, 247), (110, 247), (43, 180), (43, 144)])
BOWL_L = s2([(227, 247), (110, 247), (43, 180), (43, 110), (110, 43), (184, 43)])           # brzusek po lewej: a d g q
BOWL_R = s2([(43, 247), (160, 247), (227, 180), (227, 110), (160, 43), (43, 43)])           # brzusek po prawej: b p
ARCH = s2([(43, 247), (165, 247), (227, 185), (227, 50)], end='L')                          # łuk: h n
I_STEM = s2([(43, 50), (43, X)], 'R')
SPARK = Polygon([(0, 325), (86, 325), (86, 415), (0, 370)])                                 # kropka nad i, j
G.update({
    'a': BOWL_L.union(s2([(227, 50), (227, X)], 'L')),
    'b': BOWL_R.union(s2([(43, 0), (43, 350)], end='R')),
    'c': s2([(205, 247), (110, 247), (43, 180), (43, 110), (110, 43), (205, 43)], 'L', 'R'),
    'd': BOWL_L.union(s2([(227, 0), (227, 350)], end='L')),
    'e': s2([(215, 43), (110, 43), (43, 110), (43, 180), (110, 247), (175, 247), (232, 190), (232, 140), (43, 140)], 'L', w=80),
    'f': s2([(185, 357), (135, 357), (83, 305), (83, 50)], 'L', 'L').union(s2([(20, 247), (165, 247)], end='L')),
    'g': BOWL_L.union(s2([(227, X), (227, -45), (165, -107), (60, -107)], end='R')),
    'h': ARCH.union(s2([(43, 50), (43, 350)], 'R', 'R')),
    'i': I_STEM.union(SPARK),
    'j': s2([(93, X), (93, -15), (45, -63), (0, -63)], end='R').union(translate(SPARK, 50, 0)),
    'k': s2([(43, 50), (43, 350)], 'R', 'R').union(Polygon([(60, 120), (145, 120), (260, 0), (150, 0), (60, 95)])).union(Polygon([(60, 110), (60, 170), (145, X), (255, X), (130, 110)])),
    'l': s2([(43, 350), (43, 95), (95, 43), (120, 43)], 'L', 'L', tip=40),
    'm': ARCH.union(I_STEM).union(translate(ARCH, 184, 0)).union(Polygon([(150, 230), (240, 230), (240, X), (150, X)])),
    'n': ARCH.union(I_STEM),
    'o': RING,
    'p': BOWL_R.union(s2([(43, -60), (43, X)], 'R')),
    'q': BOWL_L.union(s2([(227, -60), (227, X)], 'L')),
    'r': I_STEM.union(s2([(43, 247), (150, 247)], end='L', tip=60)),
    's': s2([(205, 252), (90, 252), (39, 208), (39, 190), (90, 145), (165, 145), (216, 100), (216, 82), (165, 38), (50, 38)], 'R', 'R', w=76),
    't': s2([(83, 350), (83, 95), (135, 43), (175, 43)], 'L', 'R', tip=40).union(s2([(20, 247), (165, 247)], end='L')),
    'u': s2([(43, X), (43, 105), (105, 43), (184, 43)]).union(s2([(227, 50), (227, X)], 'L')),
    'v': Polygon([(0, X), (95, X), (145, 135), (195, X), (290, X), (185, 0), (105, 0)]),
    'w': Polygon([(0, X), (90, X), (125, 135), (165, 235), (235, 235), (275, 135), (310, X), (400, X), (325, 0), (250, 0), (200, 120), (150, 0), (75, 0)]),
    'x': Polygon([(0, X), (105, X), (280, 0), (175, 0)]).union(Polygon([(175, X), (280, X), (105, 0), (0, 0)])),
    'y': Polygon([(0, X), (95, X), (150, 125), (200, X), (295, X), (150, -110), (50, -110), (100, 5)]),
    'z': s2([(55, 247), (245, 247)], 'R').union(s2([(0, 43), (190, 43)], end='L')).union(Polygon([(140, 215), (245, 215), (245, 204), (105, 75), (0, 75), (0, 86)])),
})


def mark(base, shape, dx):
    return base.union(translate(shape, dx, 0))


ACUTE = Polygon([(0, 440), (85, 440), (175, 540), (60, 540)])
ACUTE_L = translate(ACUTE, 0, -118)
DOT = Polygon([(0, 440), (90, 440), (90, 530), (0, 530)])
OGONEK = Polygon([(0, 10), (100, 10), (45, -65), (110, -65), (75, -125), (-35, -125), (-45, -85)])
G.update({
    'Ą': mark(G['A'], OGONEK, 280), 'Ę': mark(G['E'], OGONEK, 190),
    'Ć': mark(G['C'], ACUTE, 140), 'Ń': mark(G['N'], ACUTE, 120), 'Ó': mark(G['O'], ACUTE, 120),
    'Ś': mark(G['S'], ACUTE, 100), 'Ź': mark(G['Z'], ACUTE, 100), 'Ż': mark(G['Z'], DOT, 130),
    'ą': mark(G['a'], OGONEK, 170), 'ę': mark(G['e'], OGONEK, 130),
    'ć': mark(G['c'], ACUTE_L, 80), 'ń': mark(G['n'], ACUTE_L, 75), 'ó': mark(G['o'], ACUTE_L, 85),
    'ś': mark(G['s'], ACUTE_L, 70), 'ź': mark(G['z'], ACUTE_L, 70), 'ż': mark(G['z'], SPARK, 80),
    'ł': G['l'].union(Polygon([(-45, 140), (130, 225), (130, 300), (-45, 215)])),
    'Ł': G['L'].union(Polygon([(-45, 130), (165, 240), (165, 320), (-45, 210)])),
})


def draw(shape):
    pen = TTGlyphPen(None)
    x0 = shape.bounds[0]
    for poly in getattr(shape, 'geoms', [shape]):
        poly = orient(poly.simplify(.5), -1)  # TrueType: obrys zewnętrzny zgodnie z ruchem wskazówek
        for ring in (poly.exterior, *poly.interiors):
            pts = [(round((x - x0) * SCALE), round(y * SCALE)) for x, y in ring.coords[:-1]]
            pen.moveTo(pts[0])
            for p in pts[1:]:
                pen.lineTo(p)
            pen.closePath()
    return pen.glyph(), round((shape.bounds[2] - x0 + GAP) * SCALE)


glyphs, metrics, cmap = {}, {}, {}
box = Polygon([(0, 0), (240, 0), (240, 400), (0, 400)], [[(30, 30), (210, 30), (210, 370), (30, 370)]])
glyphs['.notdef'], width = draw(box)
metrics['.notdef'] = (width, 0)
glyphs['space'], metrics['space'], cmap[32] = TTGlyphPen(None).glyph(), (300, 0), 'space'
for ch, shape in G.items():
    name = f'uni{ord(ch):04X}'
    glyphs[name], width = draw(unary_union(shape))
    metrics[name] = (width, 0)
    cmap[ord(ch)] = name

fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(list(glyphs))
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (w, glyphs[n].xMin if glyphs[n].numberOfContours else 0) for n, (w, _) in metrics.items()})
fb.setupHorizontalHeader(ascent=950, descent=-380)
fb.setupNameTable({'familyName': 'GainForm', 'styleName': 'Regular', 'uniqueFontIdentifier': 'GainForm 1.0',
                   'fullName': 'GainForm', 'psName': 'GainForm-Regular', 'version': 'Version 1.000'})
fb.setupOS2(sTypoAscender=950, sTypoDescender=-380, usWinAscent=950, usWinDescent=380, sCapHeight=700, sxHeight=508)
# Ciaśniejsze pary: skosy obok siebie zostawiają optyczną dziurę.
u = lambda c: cmap[ord(c)]
pairs = [('F', 'o', -190), ('F', 'a', -190), ('r', 'a', -60), ('r', 'o', -60), ('T', 'a', -110), ('T', 'o', -110), ('A', 'V', -90), ('P', 'a', -40)]
fb.addOpenTypeFeatures('feature kern {\n' + '\n'.join(f'pos {u(a)} {u(b)} {k};' for a, b, k in pairs) + '\n} kern;')
fb.setupPost()
(ROOT / 'src/fonts').mkdir(exist_ok=True)
fb.font['head'].created = fb.font['head'].modified = 3850000000  # stała data = powtarzalny plik
fb.font.recalcTimestamp = False
fb.save(ROOT / 'brand/GainForm.ttf')
fb.font.flavor = 'woff2'
fb.save(ROOT / 'src/fonts/GainForm.woff2')
print('OK', len(G), 'znaków')
