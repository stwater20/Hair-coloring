"""Generate og-image.png (1200x630) in the site's paper / ink / vermilion style.
Run from the project root: python3 tools/make_og.py  (needs Pillow + macOS CJK fonts)"""
import math
import random
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
PAPER, INK, MUTED, RED, PLATE = "#eeeae2", "#151311", "#7d776c", "#c8361b", "#121110"
img = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(img)
random.seed(1129)

SERIF = "/System/Library/Fonts/Supplemental/Songti.ttc"
SANS = "/System/Library/Fonts/STHeiti Medium.ttc"


def font(path, size, idx=0):
    try:
        return ImageFont.truetype(path, size, index=idx)
    except Exception:
        return ImageFont.load_default()


# paper grain
for _ in range(14000):
    x, y = random.random() * W, random.random() * H
    g = random.randint(150, 200)
    d.point((x, y), fill=(g, g - 6, g - 14))

# plate with hair: black at left, bleaching through warm tones to silver at right
px0, py0, px1, py1 = 610, 48, 1152, 540
d.rectangle((px0, py0, px1, py1), fill=PLATE)
pal = ["#342a24", "#3b1d14", "#7a3519", "#b45a22", "#d8963e", "#ecd08a", "#e4e5e4", "#f7f9fd"]
plate = Image.new("RGB", (px1 - px0, py1 - py0), PLATE)
pd = ImageDraw.Draw(plate)
pw, ph = plate.size
for i in range(520):
    u = i / 520
    x0 = u * pw * 1.05 - 10
    lv = min(7, int(u * 8))
    pts = []
    length = ph * (0.75 + random.random() * 0.25)
    phase = random.random() * 6
    for k in range(22):
        f = k / 21
        pts.append((x0 + math.sin(phase + f * 2.2) * 8 * f, -6 + f * length))
    pd.line(pts, fill=pal[lv], width=random.choice([1, 1, 2, 2, 3]))
img.paste(plate, (px0, py0))
d = ImageDraw.Draw(img)
d.text((px0, py1 + 14), "圖 1　黑髮漂成銀白，依序經過紅棕、橙、黃", font=font(SANS, 18), fill=MUTED)

# stamp
stamp = Image.new("RGBA", (150, 150), (0, 0, 0, 0))
sd = ImageDraw.Draw(stamp)
sd.rectangle((6, 6, 143, 143), fill=PAPER, outline=RED, width=6)
sf = font(SERIF, 46, 1)
sd.text((75, 52), "今日", font=sf, fill=RED, anchor="mm")
sd.text((75, 102), "限定", font=sf, fill=RED, anchor="mm")
stamp = stamp.rotate(8, resample=Image.BICUBIC, expand=True)
img.paste(stamp, (1010, 380), stamp)

# left column
d.rectangle((48, 48, 560, 50), fill=INK)
d.text((48, 64), "銀髮研究所　第一號", font=font(SANS, 18), fill=MUTED)
tf = font(SERIF, 104, 1)
d.text((44, 120), "一夜銀白", font=tf, fill=INK)
d.text((44, 238), "今日限定", font=tf, fill=RED)
d.text((48, 392), "黑髮變銀白，到底要漂幾次？", font=font(SANS, 30), fill=INK)
d.text((48, 440), "漂髮層次　紫色補色　染回黑髮　過敏測試", font=font(SANS, 22), fill=MUTED)
d.rectangle((48, 540, 560, 541), fill=INK)
d.rectangle((48, 556, 76, 584), fill=RED)
d.text((62, 570), "銀", font=font(SERIF, 18, 1), fill=PAPER, anchor="mm")
d.text((88, 556), "今日限定銀髮研究所", font=font(SERIF, 22, 1), fill=INK)

img.save("og-image.png", optimize=True)
print("ok")
