# Питч JawView, 12 слайдов

- `jawview-pitch.pdf` — показывать это. `jawview-pitch.pptx` — те же слайды картинками.
- `01.png` … `12.png` (1920×1080), `deck-sheet.png` — обзорный лист.
- `speech.md` — речь на 3 минуты, абзац = слайд.

Скриншоты сняты с <https://jawview.vercel.app> (русский язык, синтетический образец — не пациент;
на слайде 2 снимок обработан: затемнение, мягкость, зерно). Дисклеймер — на слайде 12.
Цифр, клиник, пользователей и показателей точности в колоде нет намеренно.

## Пересборка (из корня репо)

Нужны Playwright, Python с Pillow и python-pptx. Если в репо нет `node_modules`,
укажите `PW_ROOT` — папку, где есть `node_modules/playwright`.

```bash
node docs/pitch/src/shots.mjs      # скриншоты продукта
node docs/pitch/src/pano.mjs       # чистый синтетический снимок
python docs/pitch/src/cut.py       # крупные кадры: вырезы модели, снимок без водяных знаков
node docs/pitch/src/build.mjs      # PNG, PDF, pptx, обзорный лист
```

`src/shots/qr.png` — QR на веб-версию.
