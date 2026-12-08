# blacklist-bot/apercu/outils/compresser_png.py
# Réduit le poids des captures (palette de 256 couleurs, sans tramage) :
# environ -70 %, sans différence visible sur ce type d'image (interface
# plate). Usage : python3 compresser_png.py <dossier>
import os
import sys

from PIL import Image

folder = sys.argv[1]
before = after = 0
for name in sorted(os.listdir(folder)):
    if not name.endswith(".png"):
        continue
    path = os.path.join(folder, name)
    before += os.path.getsize(path)
    image = Image.open(path).convert("RGB")
    image.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(path, optimize=True)
    after += os.path.getsize(path)
print(f"Images compressées : {before // 1024} Ko -> {after // 1024} Ko")
