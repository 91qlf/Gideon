# blacklist-bot/apercu/outils/decouper_pack.py
# 2e étape de pack-emojis.js : découpe les grilles rendues par Chromium en
# PNG 128×128 et allège les planches d'aperçu.
#
# Chaque emoji est enregistré en blanc pur avec sa transparence d'origine
# (PNG à palette : 256 niveaux de transparence du blanc). C'est sans perte
# pour ces icônes, et environ 3 fois plus léger que du RGBA.
#
# Usage : python3 -I decouper_pack.py <sortie de pack-emojis.js>
import json
import os
import shutil
import sys

from PIL import Image

out = sys.argv[1]
work = os.path.join(out, ".travail")
with open(os.path.join(work, "manifest.json"), encoding="utf-8") as f:
    manifest = json.load(f)
size = manifest["size"]

WHITE = [255, 255, 255] * 256
ALPHA_LEVELS = bytes(range(256))

grid_name, grid = None, None
for item in manifest["items"]:
    if item["grid"] != grid_name:
        grid_name = item["grid"]
        grid = Image.open(os.path.join(work, grid_name)).convert("RGBA")
    cell = grid.crop((item["x"], item["y"], item["x"] + size, item["y"] + size))
    alpha = cell.getchannel("A")
    emoji = Image.frombytes("P", alpha.size, alpha.tobytes())  # indice = transparence
    emoji.putpalette(WHITE)
    path = os.path.join(out, item["out"])
    os.makedirs(os.path.dirname(path), exist_ok=True)
    emoji.save(path, transparency=ALPHA_LEVELS)

for item in manifest["copies"]:
    path = os.path.join(out, item["out"])
    os.makedirs(os.path.dirname(path), exist_ok=True)
    shutil.copyfile(item["copy"], path)

before = after = 0
for root, _, files in os.walk(os.path.join(out, "_Aperçus")):
    for name in files:
        path = os.path.join(root, name)
        before += os.path.getsize(path)
        sheet = Image.open(path).convert("RGB")
        sheet.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(path, optimize=True)
        after += os.path.getsize(path)

shutil.rmtree(work)
print(f"{len(manifest['items'])} emojis découpés, {len(manifest['copies'])} copiés.")
print(f"Planches d'aperçu : {before // 1024} Ko -> {after // 1024} Ko")
