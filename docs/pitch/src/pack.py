# PNG слайдов → jawview-pitch.pdf, jawview-pitch.pptx (слайд = картинка 16:9) и один обзорный лист.
import glob, os
from PIL import Image, ImageDraw, ImageFont, JpegImagePlugin  # noqa: F401 — PDF пишет страницы как JPEG
from pptx import Presentation
from pptx.util import Emu

D = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
files = sorted(glob.glob(os.path.join(D, '[0-9][0-9].png')))
assert files, 'нет PNG слайдов'

# PDF: страница 1920×1080, картинка внутри как есть.
imgs = [Image.open(f).convert('RGB') for f in files]
imgs[0].save(os.path.join(D, 'jawview-pitch.pdf'), save_all=True, append_images=imgs[1:], resolution=144, quality=92)

# PPTX 16:9 (13.333 × 7.5 дюйма), на каждом слайде одна картинка во весь экран.
prs = Presentation()
prs.slide_width, prs.slide_height = Emu(12192000), Emu(6858000)
blank = prs.slide_layouts[6]
for f in files:
    s = prs.slides.add_slide(blank)
    s.shapes.add_picture(f, 0, 0, prs.slide_width, prs.slide_height)
prs.save(os.path.join(D, 'jawview-pitch.pptx'))

# Обзорный лист: вся колода (5 в ряд) с крупными номерами, читается с телефона.
COLS, TW = 3, 720
TH = TW * 9 // 16
GAP, PAD, HEAD, LAB = 24, 40, 120, 58
fb = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 50)
fn = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 40)
rows = (len(files) + COLS - 1) // COLS
W = PAD * 2 + COLS * TW + (COLS - 1) * GAP
H = HEAD + rows * (TH + LAB + GAP) + PAD
sheet = Image.new('RGB', (W, H), (36, 38, 43))
d = ImageDraw.Draw(sheet)
d.text((PAD, 38), f'JawView · питч, {len(files)} слайдов', font=fb, fill=(241, 242, 244))
for i, f in enumerate(files):
    x = PAD + (i % COLS) * (TW + GAP)
    y = HEAD + (i // COLS) * (TH + LAB + GAP)
    d.text((x, y + 4), os.path.basename(f)[:2], font=fn, fill=(200, 202, 208))
    im = Image.open(f).convert('RGB').resize((TW, TH), Image.LANCZOS)
    sheet.paste(im, (x, y + LAB))
    d.rectangle((x - 1, y + LAB - 1, x + TW, y + LAB + TH), outline=(80, 84, 94), width=2)
sheet.save(os.path.join(D, 'deck-sheet.png'), optimize=True)
print('pdf, pptx, sheet:', len(files))
