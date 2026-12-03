# Вырезает 3D-модель из скриншотов (тёмный фон → прозрачность) → shots/model-side.png, shots/model-front.png
import os
from PIL import Image, ImageChops, ImageDraw, ImageFilter

S = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots')


def cut(src, box, out, wipe=()):
    im = Image.open(os.path.join(S, src)).convert('RGB')
    d = ImageDraw.Draw(im)
    for r in wipe:  # убрать элементы интерфейса поверх фона
        d.rectangle(r, fill=(28, 29, 33))
    im = im.crop(box)
    r, g, b = im.split()
    dark = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v < 52 else 0)
    # фон — только тёмные области, связанные с краем кадра
    pad = Image.new('L', (im.width + 2, im.height + 2), 255)
    pad.paste(dark, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    alpha = pad.crop((1, 1, im.width + 1, im.height + 1)).point(lambda v: 0 if v == 128 else 255)
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    res = im.convert('RGBA')
    res.putalpha(alpha)
    res = res.crop(alpha.getbbox())
    res.save(os.path.join(S, out))
    print(out, res.size)


cut('patient-clean.png', (480, 110, 1800, 1240), 'model-side.png')
cut('workspace.png', (1140, 430, 1700, 1010), 'model-front.png')
