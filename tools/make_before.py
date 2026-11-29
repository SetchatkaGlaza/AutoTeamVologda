"""Генерирует «до»-версии демо-фото (мутная фара, паутинка/царапины на ЛКП).
Демо-контент: замените реальными фото работ через админку."""
import random, math
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops
import numpy as np
random.seed(7); np.random.seed(7)
SRC = 'assets-src/'

def headlight():
    im = Image.open(SRC + 'ba-headlight-after.png').convert('RGB')
    W, H = im.size
    poly = [(172,262),(200,190),(230,150),(300,128),(450,108),(590,100),(606,128),(570,185),(505,248),(420,286),(330,298),(240,284),(178,272)]
    poly = [(x*2, y*2) for x, y in poly]
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).polygon(poly, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(10))
    lens = im.filter(ImageFilter.GaussianBlur(4.5))
    lens = ImageEnhance.Contrast(lens).enhance(0.6)
    lens = ImageEnhance.Color(lens).enhance(0.3)
    arr = np.asarray(lens).astype(np.float32)
    yellow = np.array([205, 170, 95], np.float32)
    arr = arr * 0.62 + yellow * 0.30
    # пятна окисления
    noise = np.random.rand(H // 8, W // 8)
    noise = np.asarray(Image.fromarray((noise * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(6))).astype(np.float32) / 255
    arr = arr * (0.8 + 0.35 * noise[..., None])
    grain = np.random.normal(0, 9, arr.shape)
    arr = np.clip(arr + grain, 0, 255).astype(np.uint8)
    lens = Image.fromarray(arr)
    # мелкие царапины
    d = ImageDraw.Draw(lens)
    for _ in range(90):
        x, y = random.randint(380, 1180), random.randint(230, 560)
        l = random.randint(8, 34); a = random.uniform(-0.5, 0.5)
        d.line([(x, y), (x + l * math.cos(a), y + l * math.sin(a))], fill=(196, 182, 140), width=1)
    lens = lens.filter(ImageFilter.GaussianBlur(0.7))
    out = Image.composite(lens, im, mask)
    out.save(SRC + 'ba-headlight-before.png')

def door():
    im = Image.open(SRC + 'ba-door-after.png').convert('RGB')
    W, H = im.size
    base = ImageEnhance.Contrast(im).enhance(0.74)
    base = ImageEnhance.Color(base).enhance(0.6)
    haze = Image.new('RGB', im.size, (120, 130, 150))
    base = Image.blend(base, haze, 0.16)
    # паутинка: мелкие концентрические дуги вокруг бликов (как под лампой)
    over = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(over)
    lum = np.asarray(im.convert('L')).astype(np.float32)
    ys, xs = np.where(lum > 185)
    keep = ys > 250
    ys, xs = ys[keep], xs[keep]
    idx = np.random.choice(len(xs), size=min(180, len(xs)), replace=False)
    for i in idx:
        cx, cy = xs[i], ys[i]
        for _ in range(14):
            r = random.uniform(6, 70)
            st = random.uniform(0, 360); e = st + random.uniform(10, 45)
            d.arc([cx - r, cy - r, cx + r, cy + r], st, e, fill=random.randint(30, 80), width=1)
    # несколько царапин на двери
    for _ in range(6):
        x, y = random.randint(200, 900), random.randint(330, 520)
        l = random.randint(80, 260); a = random.uniform(-0.12, 0.12)
        d.line([(x, y), (x + l * math.cos(a), y + l * math.sin(a))], fill=random.randint(120, 175), width=1)
    body = Image.new('L', im.size, 0)
    ImageDraw.Draw(body).rectangle([0, 240, 1270, 600], fill=255)
    body = body.filter(ImageFilter.GaussianBlur(30))
    over = ImageChops.multiply(over, body).filter(ImageFilter.GaussianBlur(0.8))
    light = Image.new('RGB', im.size, (225, 230, 240))
    out = Image.composite(light, base, over)
    # сколы
    d2 = ImageDraw.Draw(out)
    for _ in range(12):
        x, y = random.randint(60, 1150), random.randint(150, 560); r = random.uniform(1, 2.2)
        d2.ellipse([x - r, y - r, x + r, y + r], fill=(110, 115, 128))
    out.save(SRC + 'ba-door-before.png')

headlight(); door(); print('ok')
