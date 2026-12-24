#!/usr/bin/env python3
"""Rysuje napis z góry ekranu Dziś: „Gain” z popękanego chromu, „Form” z metalicznych włókien mięśni.

Litery pochodzą z brand/GainForm.ttf. Uruchom po zmianie czcionki lub wyglądu:
  pip install numpy scipy pillow && python3 scripts/render-wordmark.py
Wynik: src/assets/wordmark.webp (aplikacja) i brand/gainform-napis.png (duży, przezroczyste tło).
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter as blur, map_coordinates

ROOT = Path(__file__).resolve().parent.parent
W, H, SIZE, X0, TOP = 2400, 680, 480, 60, 40
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

font = ImageFont.truetype(str(ROOT / 'brand/GainForm.ttf'), SIZE)
CAP = TOP + font.getbbox('F')[1]          # góra wielkich liter
BASE = CAP + .7 * SIZE                    # linia bazowa


def text_mask(text, x):
    im = Image.new('L', (W, H))
    ImageDraw.Draw(im).text((x, TOP), text, font=font, fill=255)
    return np.asarray(im, np.float32) / 255


gain = text_mask('Gain', X0)
form = text_mask('Form', X0 + font.getlength('Gain'))
mask = np.maximum(gain, form)


def noise(sy, sx=None):
    n = blur(rng.standard_normal((H, W)).astype(np.float32), (sy, sx or sy))
    return n / n.std()


def ramp(t, stops):
    pos = [p for p, _ in stops]
    cols = np.array([[int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, c in stops])
    return np.stack([np.interp(t, pos, cols[:, i]) for i in range(3)], -1)


def normals(height, strength):
    gy, gx = np.gradient(height * strength)
    n = np.sqrt(gx * gx + gy * gy + 1)
    return -gx / n, -gy / n, 1 / n


def shine(n, light, power):
    lx, ly, lz = np.array(light) / np.linalg.norm(light)
    hx, hy, hz = np.array([lx, ly, lz + 1]) / np.linalg.norm([lx, ly, lz + 1])
    return np.clip(n[0] * hx + n[1] * hy + n[2] * hz, 0, 1) ** power


dist = distance_transform_edt(mask > .5).astype(np.float32)
bevel = blur(np.minimum(blur(dist, 1.6), 20), 2)
level = np.clip((yy - CAP) / (BASE - CAP), 0, 1.5)   # 0 góra liter, 1 linia bazowa

# --- pęknięcia: łamane biegnące od krawędzi litery w głąb, z odnogami ---
K = 3  # rysowanie w powiększeniu, żeby krawędzie były gładkie
crack_im = Image.new('L', (W * K, H * K))
pen = ImageDraw.Draw(crack_im)
veins = []


def crack(x, y, angle, length, width):
    pts = [(x, y)]
    while length > 0 and width > .8:
        step = rng.uniform(9, 24)
        a = angle + rng.normal(0, .55)
        nx, ny = x + np.cos(a) * step, y + np.sin(a) * step
        pen.line([(x * K, y * K), (nx * K, ny * K)], fill=255, width=round(width * K))
        pen.ellipse([nx * K - width, ny * K - width, nx * K + width, ny * K + width], fill=255)
        if rng.random() < .3:
            crack(nx, ny, a + rng.choice([-1, 1]) * rng.uniform(.6, 1.1), length * .45, width * .6)
        x, y, length, width = nx, ny, length - step, width * .93
        pts.append((x, y))
    veins.append(pts)


u = SIZE * 1.75 / 1000  # jednostka siatki czcionki w pikselach


def at(letter_x, y):  # punkt w siatce czcionki: x od początku słowa, y od linii bazowej
    return letter_x * u, BASE - y * u


gx0, fx0 = X0, X0 + font.getlength('Gain')
for ox, gx, gy, ang, ln, wd in [
    (gx0, 235, 400, 1.9, 150, 7), (gx0, 60, 265, .5, 120, 6), (gx0, 150, 5, -1.1, 130, 6), (gx0, 494, 150, 2.7, 110, 6),
    (gx0, 650, 290, 1.2, 120, 6), (gx0, 1030, 120, 3.0, 85, 5), (gx0, 1090, 290, 1.3, 120, 6),
    (fx0, 250, 400, 1.9, 120, 6), (fx0, 0, 60, -.5, 110, 6), (fx0, 540, 290, 1.7, 90, 5), (fx0, 1030, 290, 1.4, 120, 6),
]:
    px, py = at(gx, gy)
    crack(ox + px, py, ang, ln * u * 1.2, wd)
cracks = blur(np.asarray(crack_im.resize((W, H), Image.LANCZOS), np.float32) / 255, .8) * mask

# --- „Gain”: chrom, perłowa biel z ostrym horyzontem odbicia ---
n = normals(bevel + noise(26) * 1.3 - cracks * 5, .95)
t = level * .62 + .17 - n[1] * .42 + n[0] * .1 + noise(9, 60) * .012
chrome = ramp(t, [(-.25, '#8f97a3'), (0, '#ffffff'), (.2, '#f7f4f1'), (.36, '#c3cad4'), (.47, '#ffffff'), (.525, '#f4f1ee'),
                  (.55, '#23262d'), (.64, '#4a4d56'), (.78, '#b9b4b0'), (.9, '#f3ece6'), (1.05, '#5b5552'), (1.25, '#1b1a1c')])
phase = xx / 190 + level * 2.2 + n[1] * 2
pearl = np.stack([np.sin(phase), np.sin(phase + 2.1), np.sin(phase + 4.2)], -1)
chrome = chrome * (1 + pearl * .045)
chrome += (noise(.7, 22) * .018)[..., None]                                  # szczotkowany metal
chrome += (shine(n, (-.5, -.8, .7), 60) * .8)[..., None]

# --- „Form”: włókna biegnące wzdłuż kresek liter (szum rozciągnięty po stycznej do krawędzi) ---
gy, gx = np.gradient(blur(dist, 2))
j11, j22, j12 = (blur(a * mask, 16) for a in (gx * gx, gy * gy, gx * gy))
theta = .5 * np.arctan2(2 * j12, j11 - j22) + np.pi / 2 + .3 + noise(60) * .05  # +.3 rad: skręt jak w linie, nie słoje drewna
tx, ty = np.cos(theta), np.sin(theta)
ys, xs = np.where(form > 0)
box = (slice(max(ys.min() - 4, 0), ys.max() + 4), slice(xs.min() - 4, xs.max() + 4))


def fibres(src, steps, h=2.0):
    total = np.zeros_like(xx[box])
    for sign in (1, -1):
        px, py = xx[box].copy(), yy[box].copy()
        dx, dy = tx[box] * sign, ty[box] * sign
        for _ in range(steps):
            px += dx * h
            py += dy * h
            total += map_coordinates(src, [py, px], order=1, mode='nearest')
            ix, iy = np.clip(px, 0, W - 1).astype(int), np.clip(py, 0, H - 1).astype(int)
            ax, ay = tx[iy, ix], ty[iy, ix]
            flip = np.where(ax * dx + ay * dy < 0, -1, 1)
            dx, dy = ax * flip, ay * flip
    out = np.zeros((H, W), np.float32)
    out[box] = (total - total.mean()) / total.std()
    return out


strands, threads = blur(fibres(noise(5.6), 150), 1.1), fibres(noise(1.6), 70)
bundle = np.abs(np.cos(strands * 2.3)) ** .6            # okrągłe wiązki rozdzielone ostrymi rowkami
n = normals(blur(np.minimum(blur(dist, 1.6), 30), 2) * .8 + blur(bundle, 1.6) * 13 + threads * .8 - cracks * 5, .6)
light = np.clip(n[0] * -.35 + n[1] * -.75 + n[2] * .55, 0, 1)
macro = normals(blur(np.minimum(blur(dist, 1.6), 30), 3), .9)                      # odbicie jak na chromie „Gain”
sheen = np.interp(level * .62 + .17 - macro[1] * .4, [0, .2, .42, .62, .8, 1, 1.2], [.1, .04, .1, -.2, -.1, .04, -.2])
flesh = ramp(bundle * .52 + light * .5 + threads * .035 + sheen - .03,
             [(0, '#140003'), (.25, '#5a0308'), (.45, '#b0150a'), (.62, '#ee3f08'), (.8, '#ff6d12'), (.98, '#ff9a35'), (1.15, '#ffe2b8')])
flesh += (shine(n, (-.35, -.9, .55), 34) * 1.0)[..., None] * np.array([1, .9, .74])  # mokry, metaliczny połysk
flesh += (shine(n, (.6, .6, .4), 24) * .3)[..., None] * np.array([1, .2, .08])
tendon = np.clip(1 - dist / 9, 0, 1) * np.clip(-n[1] * 1.6, 0, 1)                    # jasna krawędź chromu
flesh += tendon[..., None] * np.array([.9, .7, .5])

rgb = np.where((form > gain)[..., None], flesh, chrome)

# --- krawędź, ciemniejący dół (przezroczyste -> czerń), rysy ---
rgb *= (.35 + .65 * np.clip(dist / 5, 0, 1))[..., None]
rgb *= (1 - .85 * np.clip((level - .62) / .85, 0, 1) ** 1.1)[..., None]
lip = np.clip(np.roll(cracks, (3, 2), (0, 1)) - cracks, 0, 1)
rgb = rgb * (1 - cracks[..., None] * .93) + lip[..., None] * .3

# --- krew: cienko w części pęknięć i kilka strużek ---
blood_im = Image.new('L', (W, H))
pen = ImageDraw.Draw(blood_im)
for pts in veins:
    if len(pts) > 3 and rng.random() < .6:
        pen.line(pts[:max(3, len(pts) * 2 // 3)], fill=255, width=4, joint='curve')
for ox, gx, gy, ln, wd in [(gx0, 205, 330, 78, 8), (gx0, 455, 70, 150, 9), (gx0, 672, 215, 74, 7), (gx0, 1113, 200, 84, 7),
                           (fx0, 232, 345, 60, 7), (fx0, 30, 80, 130, 8), (fx0, 1042, 225, 105, 7)]:
    px, y = at(gx, gy)
    x, end = ox + px, y + ln * u
    while y < end:
        f = 1 - (end - y) / (ln * u)
        r = wd * (.36 + .16 * np.sin(f * 7) + .35 * max(0, f - .8) / .2)
        pen.ellipse([x - r, y - r, x + r, y + r], fill=255)
        y += 1
        x += rng.normal(0, .12)
blood = blur(np.asarray(blood_im, np.float32) / 255, 1.1)
inside = blur(mask, 1) > .5
blood = np.clip(blood * 1.5 - .2, 0, 1) * inside
nb = normals(blur(blood, 1.6) * 7, 1)
red = ramp(np.clip(.45 - nb[1] * .5 - nb[0] * .25, 0, 1), [(0, '#2b0002'), (.45, '#8d0408'), (1, '#e0141a')])
red += (shine(nb, (-.5, -.8, .6), 50) * .7)[..., None]
rgb = rgb * (1 - blood[..., None] * .92) + red * blood[..., None] * .92

out = np.dstack([np.clip(rgb, 0, 1), mask])
img = Image.fromarray((out * 255).astype(np.uint8), 'RGBA')
l, t_, r, b = img.getbbox()
img = img.crop((l - 4, t_ - 4, r + 4, b + 4))
img.save(ROOT / 'brand/gainform-napis.png')
small = img.resize((1000, round(img.height * 1000 / img.width)), Image.LANCZOS)
(ROOT / 'src/assets').mkdir(exist_ok=True)
small.save(ROOT / 'src/assets/wordmark.webp', quality=88, method=6)
print('OK', img.size, small.size)
