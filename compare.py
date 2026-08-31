from pathlib import Path
from PIL import Image, ImageOps
import numpy as np

local_dir = Path('/home/ubuntu/upload')
remote_dir = Path('/home/ubuntu/tmp-semi-verify')
local_files = sorted(local_dir.glob('*.jpg'))
remote_files = sorted(remote_dir.glob('remote_*.webp'), key=lambda p: int(p.stem.split('_')[1]))

def normalized(path):
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert('RGB')
        im.thumbnail((128, 128), Image.Resampling.LANCZOS)
        canvas = Image.new('RGB', (128, 128), 'white')
        canvas.paste(im, ((128 - im.width)//2, (128 - im.height)//2))
        return np.asarray(canvas, dtype=np.float32)

local_arrays = {p.name: normalized(p) for p in local_files}
for remote in remote_files:
    arr = normalized(remote)
    scores = []
    for name, ref in local_arrays.items():
        mse = float(np.mean((arr - ref) ** 2))
        scores.append((mse, name))
    scores.sort()
    print(f'{remote.name}: ' + ', '.join(f'{name}={mse:.1f}' for mse, name in scores[:5]))
