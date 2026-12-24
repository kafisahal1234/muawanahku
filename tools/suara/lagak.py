# v12.2 Suara dewasa dibiarkan apa adanya karena olahan nada membuatnya terdengar kaku; hanya anak, kakek, dan lebah yang digeser tipis.
# v11.3 Membuat rekaman lebih berlagak: naik-turun nada diperlebar (x) dan tinggi suara digeser (st, setengah nada) dengan PSOLA Praat.
# Bacaan tidak lagi datar, dan satu daftar suara bisa menjadi banyak tokoh (adik, kakek, lebah). Pakai: lagak.py masuk.wav keluar.wav <x> <st>
import sys
import numpy as np
import parselmouth
from parselmouth.praat import call

masuk, keluar, x, st = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
if x == 1 and st == 0:  # rekaman apa adanya: paling alami
    import shutil
    shutil.copy(masuk, keluar)
    sys.exit()
s = parselmouth.Sound(masuk)
f = s.to_pitch(time_step=0.01, pitch_floor=75, pitch_ceiling=600).selected_array["frequency"]
f = f[f > 0]
if len(f) < 8:
    s.save(keluar, "WAV")
    sys.exit()
tengah = float(np.median(f))
m = call(s, "To Manipulation", 0.01, 75, 600)
t = call(m, "Extract pitch tier")
# jarak dari nada tengah (dalam oktaf) dikali x lalu digeser st; dibatasi supaya tetap wajar didengar
bawah, atas = tengah * 2 ** ((st - 9) / 12), tengah * 2 ** ((st + 13) / 12)
call(t, "Formula", f"min({atas}, max({bawah}, {tengah} * 2 ^ (ln(self / {tengah}) / ln(2) * {x} + {st / 12})))")
call([t, m], "Replace pitch tier")
h = call(m, "Get resynthesis (overlap-add)")
if st:  # warna suara ikut sedikit bergeser: anak terdengar kecil, kakek terdengar besar
    k = 2 ** (st * 0.4 / 12)
    h = call(h, "Change gender", 75, 1200, k, 0, 1, 1)
h.save(keluar, "WAV")
