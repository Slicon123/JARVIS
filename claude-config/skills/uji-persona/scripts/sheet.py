"""python sheet.py <out-dir>/<name> [columns] : all screenshots of one persona on numbered sheets (sheet-1.png, ...)."""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFont
d, cols = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 5
files = sorted(f for f in glob.glob(os.path.join(d, '*.png')) if not os.path.basename(f).startswith('sheet'))
try: font = ImageFont.truetype('arial.ttf', 20)
except OSError: font = ImageFont.load_default()
for s in range(0, len(files), cols):
    part = files[s:s + cols]; ims = [Image.open(f).convert('RGB') for f in part]
    ims = [i.resize((390, round(i.height * 390 / i.width)), Image.LANCZOS) for i in ims]
    page = Image.new('RGB', (400 * len(ims), max(i.height for i in ims) + 30), (110, 110, 110)); draw = ImageDraw.Draw(page)
    for k, (im, f) in enumerate(zip(ims, part)):
        draw.text((400 * k + 4, 4), os.path.basename(f)[:-4], fill='white', font=font); page.paste(im, (400 * k, 30))
    out = os.path.join(d, f'sheet-{s // cols + 1}.png'); page.save(out); print(out)
