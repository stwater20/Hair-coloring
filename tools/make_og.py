"""Generate og-image.png (1200x630) in the site's wood-café style.
Run from the project root: python3 tools/make_og.py  (needs Pillow + macOS CJK fonts)"""
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1200, 630
WALL, TEXT, TEXT2, MUTED, OLIVE = "#f4efe6", "#3b3128", "#5a4d40", "#8a7d6e", "#6b7b56"
img = Image.new("RGB", (W, H), WALL)
d = ImageDraw.Draw(img)
random.seed(1129)

LIGHT = "/System/Library/Fonts/STHeiti Light.ttc"
MED = "/System/Library/Fonts/STHeiti Medium.ttc"


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    a, b = hex2rgb(a), hex2rgb(b)
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


# plaster grain
for _ in range(16000):
    g = random.randint(200, 230)
    d.point((random.random() * W, random.random() * H), fill=(g, g - 8, g - 18))

# oak panel with horizontal grain
px0, py0, px1, py1 = 600, 40, 1160, 590
panel = Image.new("RGB", (px1 - px0, py1 - py0), "#c9a77c")
pd = ImageDraw.Draw(panel)
pw, ph = panel.size
for y in range(ph):
    if random.random() < 0.35:
        c = mix("#c9a77c", "#9c7a52", random.random() * 0.5)
        pd.line([(0, y), (pw, y + random.randint(-2, 2))], fill=c, width=1)
panel = panel.filter(ImageFilter.GaussianBlur(0.6))
pd = ImageDraw.Draw(panel)

# rod + 11 hanging swatches
sw = ["#100c0b", "#1e1410", "#3b1d14", "#5e2716", "#8a3a1a", "#b45a22", "#cf8233", "#e0ad55", "#ebcf8a", "#f2e6c2", "#dfe1e6"]
labels = [str(i) for i in range(1, 11)] + ["銀"]
pad, rod = 26, 52
gap = (pw - pad * 2) / len(sw)
pd.line([(pad * 0.6, rod), (pw - pad * 0.6, rod)], fill="#7a5a3a", width=8)
tag_font = font(MED, 15)
for i, col in enumerate(sw):
    cx = pad + gap * (i + 0.5)
    tw = gap * 0.74
    top = rod + 14
    length = ph * (0.62 + random.random() * 0.06)
    pd.polygon([(cx - tw * .3 + 5, top + 8), (cx + tw * .3 + 5, top + 8), (cx + tw * .5 + 7, top + length + 6), (cx - tw * .5 + 7, top + length + 6)], fill=mix("#c9a77c", "#5a3e22", 0.25))
    pd.ellipse((cx - 6, rod, cx + 6, rod + 12), outline="#b89a6a", width=2)
    for _ in range(120):
        u = random.random() * 2 - 1
        x0 = cx + u * tw * 0.3
        x1 = cx + u * tw * 0.5
        y1 = top + length * (0.92 + random.random() * 0.08) - abs(u) * length * 0.06
        v = random.random() - 0.5
        c = mix(col, "#ffffff", v * 0.45) if v > 0 else mix(col, "#000000", -v * 0.55)
        pd.line([(x0, top + 6), (x0 + (x1 - x0) * 0.4, top + length * 0.5), (x1, y1)], fill=c, width=random.choice([1, 1, 2]))
    pd.rectangle((cx - tw * .34, top - 1, cx + tw * .34, top + 8), fill=TEXT)
    ty = top + length + 16
    pd.rectangle((cx - 15, ty, cx + 15, ty + 24), fill="#efe4cf", outline=mix("#efe4cf", TEXT, .3))
    pd.text((cx, ty + 12), labels[i], font=tag_font, fill=TEXT2, anchor="mm")

mask = Image.new("L", panel.size, 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, pw - 1, ph - 1), 14, fill=255)
img.paste(panel, (px0, py0), mask)
d = ImageDraw.Draw(img)

# left column
title = font(LIGHT, 92)
d.text((52, 92), "一夜銀白", font=title, fill=TEXT)
d.text((52, 204), "今日限定", font=title, fill=OLIVE)
d.text((56, 356), "黑髮變銀白，到底要漂幾次？", font=font(MED, 30), fill=TEXT)
d.text((56, 404), "漂髮層次　｜　紫色補色　｜　染回黑髮　｜　過敏測試", font=font(LIGHT, 22), fill=MUTED)
d.ellipse((56, 528, 92, 564), fill=OLIVE)
d.text((74, 546), "銀", font=font(MED, 17), fill=WALL, anchor="mm")
d.text((106, 532), "今日限定銀髮研究所", font=font(MED, 22), fill=TEXT)

img.save("og-image.png", optimize=True)
print("ok")
