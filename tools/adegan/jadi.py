"""PNG hasil Blender → WebP kecil di aset_adegan/: jadi.py <folder png> <folder tujuan>. Tokoh dipangkas warnanya sedikit lebih hangat, tempat lebih cerah."""
import glob, os, shutil, sys
from PIL import Image, ImageEnhance

dari, ke = sys.argv[1:3]; os.makedirs(ke, exist_ok=True)
for f in sorted(glob.glob(dari + "/**/*.png", recursive=True)):
    n = os.path.basename(f)[:-4]; g = Image.open(f); tokoh = "_" in n
    if tokoh:
        g = g.convert("RGBA"); a = g.getchannel("A"); w = ImageEnhance.Brightness(ImageEnhance.Color(g.convert("RGB")).enhance(1.14)).enhance(1.05); w.putalpha(a); g = w
    else:
        gelap = n in ("malam", "asramaMalam", "gua"); g = g.convert("RGB").resize((1200, 700), Image.LANCZOS)
        g = ImageEnhance.Brightness(ImageEnhance.Color(g).enhance(1.12 if gelap else 1.28)).enhance(1.12 if gelap else 1.09)
    g.save(f"{ke}/{n}.webp", quality=82, method=6)
for f in glob.glob(dari + "/muka_*.json"): shutil.copy(f, ke)   # letak potongan wajah untuk gerak mulut dan kedipan
