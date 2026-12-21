# Cek: kata (tanpa harakat) di teks kita yang TIDAK ada di OCR cetakan Bulaq 1281 maupun cetakan Dar Soudania -> kemungkinan salah tulis/tambahan.
import json,re,subprocess,sys,difflib
def norm(t):
    t=re.sub(r'[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]','',t)
    t=re.sub(r'[أإآٱ]','ا',t).replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي').replace('ء','').replace('ی','ي').replace('ک','ك')
    return re.findall(r'[\u0621-\u064A]+',t)
ocr=set()
for f in sys.argv[1:]: ocr|=set(norm(open(f,encoding='utf8',errors='ignore').read()))
d=json.loads(subprocess.check_output(['node','-e','import("../../../src/kitab_talim.js").then(m=>console.log(JSON.stringify(m.TALIM)))']))
ol=list(ocr); n=0
for u in d['fasal']:
    txt=' '.join((b.get('ar') or ' '.join(b.get('s',[]))) for b in u['isi'])
    miss=[w for w in norm(txt) if w not in ocr and len(w)>2]
    miss=[w for w in miss if not difflib.get_close_matches(w,ol,1,0.84)]
    if miss: n+=len(miss); print(u['n'],' '.join(sorted(set(miss))))
print('total',n)
