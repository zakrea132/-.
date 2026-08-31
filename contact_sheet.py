from pathlib import Path
from PIL import Image, ImageOps, ImageDraw, ImageFont
files = sorted(Path('/home/ubuntu/upload').glob('*.jpg'))
thumb_w, thumb_h = 220, 270
cols = 4
rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (cols * thumb_w, rows * thumb_h), '#f4eee6')
draw = ImageDraw.Draw(sheet)
for i, path in enumerate(files):
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert('RGB')
        im.thumbnail((thumb_w - 20, thumb_h - 55), Image.Resampling.LANCZOS)
        x = (i % cols) * thumb_w + (thumb_w - im.width) // 2
        y = (i // cols) * thumb_h + 8
        sheet.paste(im, (x, y))
    label = path.name
    draw.text(((i % cols) * thumb_w + 8, (i // cols) * thumb_h + thumb_h - 38), label, fill='#2a1a14')
sheet.save('/home/ubuntu/tmp-semi-verify/local_contact_sheet.jpg', quality=92)
