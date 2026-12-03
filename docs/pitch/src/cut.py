# Крупные кадры из скриншотов: вырезы 3D-модели (фон → прозрачность), снимок без водяных знаков,
# «киношный» вариант синтетического снимка. Координаты заданы для скриншота шириной 2400 px и масштабируются.
import os
import random

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

S = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots')


def shot(src, box):
    im = Image.open(os.path.join(S, src)).convert('RGB')
    f = im.width / 2400
    return im.crop(tuple(round(v * f) for v in box))


def save(im, name):
    im.save(os.path.join(S, name))
    print(name, im.size)


def cut(src, box, out):
    im = shot(src, box)
    r, g, b = im.split()
    dark = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v < 52 else 0)
    # фон — только тёмные области, связанные с краем кадра
    pad = Image.new('L', (im.width + 2, im.height + 2), 255)
    pad.paste(dark, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    alpha = pad.crop((1, 1, im.width + 1, im.height + 1)).point(lambda v: 0 if v == 128 else 255)
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0))
    res = im.convert('RGBA')
    res.putalpha(alpha)
    save(res.crop(alpha.point(lambda v: 255 if v > 20 else 0).getbbox()), out)
    return alpha.point(lambda v: 255 if v > 20 else 0).getbbox()


cut('patient-clean.png', (480, 110, 1800, 1240), 'model-side.png')
cut('workspace.png', (1140, 430, 1700, 1010), 'model-front.png')
box = cut('changes.png', (975, 340, 1800, 1090), 'model-focus.png')
print('focus bbox', box)

# столбцы зубов из шага разметки: без угловых подписей и водяного знака
save(shot('xray-annotate.png', (234, 477, 1237, 862)), 'teeth.png')
# карточка рассказа в режиме пациента
save(shot('patient-3.png', (25, 97, 623, 446)), 'card.png')

# «плёнка»: синтетический снимок темнее, мягче, с зерном и свечением плотных тканей
random.seed(7)
p = Image.open(os.path.join(S, 'pano.png')).convert('L').crop((70, 95, 1530, 640))
p = p.resize((2336, 872), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2))
glow = p.point(lambda v: max(0, v - 120)).filter(ImageFilter.GaussianBlur(22))
p = ImageChops.screen(p, glow)
p = ImageEnhance.Contrast(p).enhance(1.18)
noise = Image.effect_noise(p.size, 26).filter(ImageFilter.GaussianBlur(0.7))
p = ImageChops.add(p, noise, 1, -128)
film = Image.merge('RGB', (p.point(lambda v: int(v * .90)), p.point(lambda v: int(v * .96)), p.point(lambda v: min(255, int(v * 1.05)))))
save(film, 'pano-film.png')
