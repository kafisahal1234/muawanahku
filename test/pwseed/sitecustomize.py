# Uji lokal: isi data CONTOH (test/contoh/seed.json — nama fiktif) ke localStorage sebelum aplikasi dimuat.
# v8.76: tanpa akun aplikasi selalu mulai di Beranda tamu. Skrip lama mulai di layar masuk → alamat diberi #masuk; setel mq:tamu-uji untuk menguji sebagai pengunjung.
# v9.52: isian masuk ada di lembar yang dibuka tombol Masuk → dibuka sendiri di sini; setel mq:pintu-uji untuk menguji halaman depannya.
# Pakai: PYTHONPATH=test/pwseed python3 test/<skrip>.py
import json, pathlib
SEED = json.loads((pathlib.Path(__file__).resolve().parents[1] / "contoh" / "seed.json").read_text())
JS = """(()=>{try{const K='muawanahku_demo_v1',S=%s;const d=JSON.parse(localStorage.getItem(K)||'{}');let ub=false;for(const c of ['staffEdit','akun','santriEdit']){d[c]=d[c]||{};for(const [k,v] of Object.entries(S[c])) if(!(k in d[c])){d[c][k]=v;ub=true;}}if(ub)localStorage.setItem(K,JSON.stringify(d));if(!localStorage.getItem('mq:tamu-uji')&&!localStorage.getItem('mk_user')&&!sessionStorage.getItem('mk_user')&&!location.hash){history.replaceState(null,'','#masuk');window.__mqMasuk=1;}if(!localStorage.getItem('mq:kenalan-uji')&&!localStorage.getItem('mq:tamu-id'))localStorage.setItem('mq:tamu-id','{\"nama\":\"Tamu Uji\",\"gol\":\"dewasa\",\"ts\":1}');if(!localStorage.getItem('mq:akhir-uji')&&!localStorage.getItem('mk_user'))localStorage.removeItem('mq:akun-akhir');if(!localStorage.getItem('mq:panduan-uji'))localStorage.setItem('mq:panduan-lewati','1');const bk=()=>{if(localStorage.getItem('mq:pintu-uji')||document.querySelector('.l3-balik'))return;const b=document.querySelector('.l3-buka');if(b&&b!==window.__mqBk){window.__mqBk=b;b.click();}};new MutationObserver(bk).observe(document,{childList:true,subtree:true});}catch(e){}})();""" % json.dumps(SEED)
try:
    from playwright.async_api._generated import Browser
    _nc, _np = Browser.new_context, Browser.new_page
    async def new_context(self, *a, **k):
        c = await _nc(self, *a, **k); await c.add_init_script(JS); return c
    async def new_page(self, *a, **k):
        p = await _np(self, *a, **k); await p.context.add_init_script(JS); return p
    Browser.new_context, Browser.new_page = new_context, new_page
except Exception as e:
    print("seed patch gagal:", e)
