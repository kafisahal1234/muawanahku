# Uji v9.2 Kuis Islami (kebun + level + 7 permainan + suara) untuk tamu, ustadz, dan wali → test/out/kuis/ (server dist :8765).
# PYTHONPATH=test/pwseed python3 test/kuis_layar.py [360|390|1440|soal|suara|akun]   tanpa pilihan = semuanya bergantian; tiap bagian boleh dijalankan bersamaan.
# Jalankan juga setelah soal diubah: node tools/kuis/rakit.mjs
import sys; sys.path.insert(0, "test")
from playwright.sync_api import sync_playwright
from _jalur import OUT
import io, wave, math, struct
def nada(dtk=1.0):  # pengganti rekaman qari (everyayah.com tidak dihubungi saat uji)
    b = io.BytesIO(); w = wave.open(b, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000); w.writeframes(b"".join(struct.pack("<h", int(6000 * math.sin(i / 4))) for i in range(int(8000 * dtk)))); w.close(); return b.getvalue()
WAV = nada(); QARI = lambda r: r.fulfill(status=200, content_type="audio/wav", headers={"access-control-allow-origin": "*"}, body=WAV)
O = OUT / "kuis"; O.mkdir(parents=True, exist_ok=True); URL = "http://localhost:8765/"; SALAH = []
def cek(ok, apa):
    if not ok: SALAH.append(apa); print("SALAH", apa)
TAMU = "(()=>{const L=localStorage;if(!L.getItem('mq:tamu-uji')){L.setItem('mq:tamu-uji','1');if(window.__mqMasuk)history.replaceState(null,'',location.pathname);L.setItem('mk_tema','%s')}})()"
def main_level(g, t, salah=0):  # menjawab satu level; `salah` soal pilihan pertama dijawab keliru
    while g.locator(".kl-piala").count() == 0:
        q = g.evaluate("()=>{const s=__kuisLevel.sesi(),q=s.q[s.i];return {k:q.k,o:q.o,b:q.benar,y:q.y,n:(q.opsi||[]).length}}")
        cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, f"{t} meluber")
        if q["k"] == "p": g.locator(".kl-op").nth((q["b"] + 1) % q["n"] if salah else q["b"]).click(); salah = max(0, salah - 1)
        elif q["k"] == "b": g.locator(".kl-op").nth(0 if q["y"] == 0 else 1).click()
        elif q["k"] == "u":
            for x in q["o"]: g.evaluate("x=>[...document.querySelectorAll('.kl-op.urut')].find(e=>e.querySelector('span').textContent===x).click()", x); g.wait_for_timeout(40)
            g.locator(".kl-lanjut").click()
        else:
            for a, v in q["o"]:
                for sisi, x in (("first", a), ("last", v)): g.evaluate("([s,x])=>[...document.querySelectorAll(`.kl-pas>div:${s}-child button`)].find(e=>e.textContent===x).click()", [sisi, x]); g.wait_for_timeout(50)
        g.wait_for_selector(".kl-kaki"); g.locator(".kl-kaki .kl-lanjut").click(); g.wait_for_timeout(80)
BAGIAN = sys.argv[1:] or ["360", "390", "1440", "soal", "suara", "akun"]
def main_game(g, x):
    g.locator(f".gm-k.g-{x}").click(); g.wait_for_selector(".gm-ruas,.gm-meja"); n = 0
    while g.locator(".kl-piala").count() == 0 and n < 60:
        n += 1; cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, f"{x} meluber")
        if x == "susun":
            for _ in range(g.evaluate("(()=>{const s=__kuisGame.sesi();return s.q[s.i].k.length})()")):
                g.evaluate("()=>{const s=__kuisGame.sesi(),q=s.q[s.i],k=document.querySelectorAll('.gm-ayat span:not(.kbn-daun)').length;[...document.querySelectorAll('.gm-kata button')].find(e=>e.textContent===q.k[k]&&!e.disabled).click()}"); g.wait_for_timeout(40)
        elif x == "jejak":
            if n % 2:  # ditarik dengan jari
                for i, (cx, cy) in enumerate(g.evaluate("()=>{const s=__kuisGame.sesi(),q=s.q[s.i],b=[...document.querySelectorAll('.gj button')];document.querySelector('.gj').scrollIntoView({block:'center'});return q.j.map(p=>{const r=b[p].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})}")):
                    if i: g.mouse.move(cx, cy, steps=6)
                    else: g.mouse.move(cx, cy); g.mouse.down()
                g.mouse.up()
            else:
                for q in g.evaluate("(()=>{const s=__kuisGame.sesi();return s.q[s.i].j})()"): g.locator(".gj button").nth(q).click()
            if n == 1: g.wait_for_timeout(400); g.screenshot(path=str(O / f"{g.viewport_size['width']}_main_jejak.png"))
        elif x == "panen":
            if n == 2: g.wait_for_timeout(600); g.screenshot(path=str(O / f"{g.viewport_size['width']}_main_panen.png"))
            for q in g.evaluate("(()=>{const s=__kuisGame.sesi();return s.q[s.i].buah.map((b,i)=>b.ok?i:-1).filter(i=>i>=0)})()"): g.locator(".pn button").nth(q).click(); g.wait_for_timeout(30)
        elif x == "simak":
            if n == 1: cek(g.locator(".kl-op:not(:disabled)").count() == 0, "pilihan terkunci sebelum didengar"); g.locator(".sm-putar").click()
            g.wait_for_selector(".kl-op:not(:disabled)"); g.wait_for_timeout(100)
            if n == 1: g.screenshot(path=str(O / f"{g.viewport_size['width']}_main_simak.png"))
            g.evaluate("()=>{const s=__kuisGame.sesi();document.querySelectorAll('.kl-op')[s.q[s.i].opsi.findIndex(o=>o.ok)].click()}")
        elif x == "tebak": g.evaluate("()=>{const s=__kuisGame.sesi(),q=s.q[s.i];document.querySelectorAll('.gm-empat .kl-op')[q.opsi.indexOf(q.s)].click()}")
        elif x == "kartu":
            for i in range(6):
                for j in g.evaluate("i=>__kuisGame.sesi().q.kartu.map((k,j)=>k.i===i?j:-1).filter(j=>j>=0)", i): g.locator(".gm-meja button").nth(j).click(); g.wait_for_timeout(40)
                g.wait_for_timeout(520)
            g.wait_for_selector(".kl-piala"); break
        else:
            y = g.evaluate("(()=>{const s=__kuisGame.sesi();return s.jw.length<s.q.length?s.q[s.jw.length].y:-1})()")
            if y < 0: g.locator(".kl-lanjut").click(); g.wait_for_timeout(80); continue
            if n % 2:  # digeser
                k = g.locator(".gm-kt:not(.b1):not(.b2)").bounding_box(); cx, cy = k["x"] + k["width"] / 2, k["y"] + 90; g.mouse.move(cx, cy); g.mouse.down(); g.mouse.move(cx + (60 if y else -60), cy); g.mouse.move(cx + (130 if y else -130), cy); g.mouse.up()
            else: g.locator(".gm-yn ." + ("ya" if y else "no")).click()
            g.wait_for_function("n=>__kuisGame.sesi().jw.length===n", arg=n); g.wait_for_timeout(60); continue
        g.wait_for_selector(".kl-kaki"); g.locator(".kl-kaki .kl-lanjut").click(); g.wait_for_timeout(80)
    cek(g.locator(".kl-bt3 .on").count() == 3, f"{x} 3 bintang"); cek(g.locator(".kl-naik").count() >= 1, f"{x} tingkat 2 terbuka")
def layar(w, h, tema):
  with sync_playwright() as p:
    b = p.chromium.launch(); hp = w < 1000; c = b.new_context(viewport={"width": w, "height": h}, is_mobile=hp, has_touch=hp); c.add_init_script(TAMU % tema); c.route("**/everyayah.com/**", QARI); g = c.new_page()
    g.on("pageerror", lambda e: cek(False, f"{w} galat {str(e)[:160]}")); foto = lambda n: (g.wait_for_timeout(700), g.screenshot(path=str(O / f"{w}_{n}.png")))
    g.goto(URL); g.wait_for_selector(".tmh"); g.wait_for_function("!document.querySelector('.sp3')"); g.evaluate("__nav.go('kuis')"); g.wait_for_selector(".kbn-baris button"); foto("1_rumah"); cek(g.locator(".kbn-baris button").count() == 6, "6 tema"); cek(g.locator(".kbn-tunas").count() == 6, "semua masih tunas")
    for t in ("fiqih", "quran", "tajwid", "adab", "asma", "doa"):
        g.evaluate("t=>__nav.go('kuisTema',{t})", t); g.wait_for_timeout(200); cek(g.locator(".kl-jalur button:not(:disabled)").count() == 1, f"{t} hanya level 1 terbuka")
        g.locator(".kl-jalur button").first.click(); g.wait_for_selector(".kl-op"); main_level(g, t, 1 if t == "fiqih" else 0)
        cek(g.locator(".kl-bt3 .on").count() == (2 if t == "fiqih" else 3), f"{t} bintang")
        if t == "fiqih":
            foto("2_hasil"); g.wait_for_timeout(700); cek(g.locator(".kbn-pohon.besar .kbn-buah.on").count() == 2, "2 bintang = 2 buah")
            g.locator(".kl-tautan").first.click(); g.wait_for_timeout(2000); cek(len(g.locator(".app>.scr").first.inner_text()) > 200, "Pelajari terbuka"); g.evaluate("__nav.back()"); g.wait_for_timeout(500); cek(g.locator(".kl-piala").count() == 1, "hasil tetap ada setelah kembali")
        g.evaluate("__nav.back()"); g.wait_for_timeout(250); cek(g.locator(".kl-jalur button:not(:disabled)").count() == 2, f"{t} level 2 terbuka"); g.evaluate("__nav.back()"); g.wait_for_timeout(200)
    cek(g.locator(".kbn-tunas").count() == 0, "semua tema sudah bertumbuh")
    cek(g.locator(".gm-k").count() == 7 and g.locator(".gm-k.utama").count() == 1, "7 permainan, satu pilihan hari ini")
    for x in ("jejak", "panen", "simak", "susun", "tebak", "kartu", "geser"): main_game(g, x); foto("3_" + x); g.locator(".kl-kedua").click(); g.wait_for_selector(".gm-rak"); cek("Tingkat 2" in g.locator(f".gm-k.g-{x}").inner_text(), f"{x} tingkat tersimpan")
    cek(g.locator(".ks-misi.ok").count() == 1, "tugas harian selesai")
    g.locator(".kl-baris button").first.click(); g.wait_for_selector(".kl-op"); main_level(g, "campur"); g.evaluate("__nav.back()"); g.wait_for_timeout(300)
    g.locator(".kl-baris button").nth(1).click(); g.wait_for_selector(".kz-awal", timeout=8000); g.locator(".kz-awal .btn").click(); g.wait_for_selector(".kl-op"); q = g.evaluate("()=>__kuis.soalPekan(window.__P_harian,__kuis.putaranIni()).map(q=>q.benar)")
    for i, y in enumerate(q):
        g.locator(".kl-op").nth(y).click(); g.wait_for_selector(".kl-kaki"); cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, "kuis bersama meluber")
        if i == 1: foto("5_bersama")
        g.locator(".kl-kaki .kl-lanjut").click(); g.wait_for_timeout(80)
    g.wait_for_selector(".kz-hasil"); foto("5_bersama_hasil"); cek("5" in g.locator(".kz-skor").inner_text(), "skor kuis bersama"); g.evaluate("__nav.back()"); g.wait_for_timeout(300); cek(g.locator(".kbn-diri").count() == 1, "kembali dari kuis bersama"); foto("4_rumah"); b.close()
def soal():  # penyusun permainan: 5 tingkat × 60 susunan
  with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(); c.add_init_script(TAMU % "terang"); g = c.new_page(); g.goto(URL); g.wait_for_selector(".tmh"); g.wait_for_function("!document.querySelector('.sp3')"); g.evaluate("__nav.go('kuisGame',{g:'susun'})"); g.wait_for_selector(".gm-ruas")
    for x in g.evaluate("""()=>{const H=window.__P_harian,sl=[],F=__kuisGame.susunGame;for(let tk=1;tk<=5;tk++)for(let i=0;i<60;i++){
      const a=F(H,'susun',tk,i*7+1);if(a.length!==5||a.some(q=>q.k.join(' ')!==q.t||q.acak.length!==q.k.length))sl.push('susun '+tk+' '+a.length);
      const t=F(H,'tebak',tk,i*7+1);if(t.length!==5||t.some(q=>new Set(q.opsi).size!==4||!q.opsi.includes(q.s)||q.opsi.some(s=>s!==q.s&&H.pendek[s].includes(q.t))))sl.push('tebak '+tk+' '+t.length);
      const k=F(H,'kartu',tk,i*7+1);if(k.kartu.length!==12||new Set(k.pas.map(p=>p[1])).size!==6)sl.push('kartu '+tk+' '+k.kartu.length);
      const s=F(H,'geser',tk,i*7+1);if(s.length!==10||s.some(q=>!q.t||!q.j||!q.s||![0,1].includes(q.y)||/undefined/.test(q.t+q.j)||(q.sr&&(q.t===q.j)!==!!q.y)))sl.push('geser '+tk+' '+s.length);
      const j=F(H,'jejak',tk,i*7+1),sb=(a,b)=>Math.abs(a%3-b%3)+Math.abs((a/3|0)-(b/3|0))===1;if(j.length!==5||j.some(q=>q.isi.length!==q.baris*3||q.isi.some(w=>!w)||new Set(q.j).size!==q.k.length||q.j.some((p,n)=>q.isi[p]!==q.k[n]||(n&&!sb(p,q.j[n-1])))||new Set(q.isi).size!==q.isi.length))sl.push('jejak '+tk+' '+j.length);
      const p=F(H,'panen',tk,i*7+1);if(p.length!==4||p.some(q=>q.buah.length!==9||new Set(q.buah.map(b=>b.v)).size!==9||q.buah.filter(b=>b.ok).length<3||!q.s||q.buah.some(b=>!b.v)))sl.push('panen '+tk+' '+p.length);
      const m=F(H,'simak',tk,i*7+1);if(m.length!==5||m.some(q=>q.opsi.length!==4||new Set(q.opsi.map(o=>o.v)).size!==4||q.opsi.filter(o=>o.ok).length!==1||H.pendek[q.s][q.a-1]!==q.t||(q.jn==='lanjut'&&q.opsi.find(o=>o.ok).v!==H.pendek[q.s][q.a])))sl.push('simak '+tk+' '+m.length);
    }return [...new Set(sl)]}"""): cek(False, x)
    b.close()
def suara():  # tiap bunyi terdengar & tidak pecah; diam saat ayat dibaca; tombol matikan; berhenti saat kuis ditutup; gagal tanpa sinyal
  with sync_playwright() as p:
    b = p.chromium.launch(args=["--autoplay-policy=user-gesture-required"]); c = b.new_context(viewport={"width": 390, "height": 844}); c.add_init_script(TAMU % "terang"); c.route("**/everyayah.com/**", QARI); g = c.new_page(); g.on("pageerror", lambda e: cek(False, f"suara galat {str(e)[:160]}"))
    g.goto(URL); g.wait_for_selector(".tmh"); g.wait_for_function("!document.querySelector('.sp3')"); g.evaluate("__nav.go('kuis')"); g.wait_for_selector(".kbn-baris button")
    for n, i, pk, rms in g.evaluate("""async()=>{const {BUNYI,rangkai}=__kuisSuara,h=[];for(const n in BUNYI)for(const i of [0,3]){const c=new OfflineAudioContext(1,44100*2.4,44100),A=rangkai(c);BUNYI[n](A,.02,i);const d=(await c.startRendering()).getChannelData(0);let p=0,e=0;for(const v of d){p=Math.max(p,Math.abs(v));e+=v*v}h.push([n,i,p,Math.sqrt(e/d.length)])}return h}"""):
        print(f"   {n} {i}: puncak {pk:.2f} rms {rms:.4f}"); cek(0.03 < pk < 0.98, f"bunyi {n} puncak {pk:.3f}")
    A = "__kuisSuara.alam()"; cek(not g.evaluate(A), "belum ada suara sebelum disentuh"); g.locator(".kbn-diri").click(); g.wait_for_timeout(200); cek(g.evaluate(A), "suasana kebun menyala")
    g.locator(".ks-t").click(); cek(not g.evaluate(A), "tombol mematikan semua suara"); g.locator(".ks-t").click(); cek(g.evaluate(A), "suara menyala lagi")
    cek(g.evaluate("__kuisSuara.bacaAyat(112,1)") == "main", "ayat dibacakan"); cek(not g.evaluate(A), "suasana diam saat ayat dibaca"); g.wait_for_function("!__kuisSuara.qari()", timeout=4000); cek(g.evaluate(A), "suasana kembali setelah ayat")
    g.locator(".kl-baris button").nth(2).click(); g.wait_for_selector(".ks-atur"); g.wait_for_timeout(500); g.screenshot(path=str(O / "suara_atur.png")); g.locator(".ks-atur button").nth(1).click(); cek(not g.evaluate(A), "sakelar suasana"); g.locator(".ks-atur button").nth(1).click(); g.keyboard.press("Escape"); g.wait_for_timeout(400)
    g.evaluate("__nav.back()"); g.wait_for_timeout(600); cek(not g.evaluate(A), "suara berhenti saat kuis ditutup")
    c.unroute("**/everyayah.com/**"); c.route("**/everyayah.com/**", lambda r: r.abort()); g.evaluate("__nav.go('kuisGame',{g:'simak'})"); g.wait_for_selector(".sm-putar"); g.locator(".sm-putar").click(); g.wait_for_timeout(900); cek("Periksa sinyal" in g.locator(".sm-ket").inner_text(), "pesan saat suara gagal"); b.close()
async def akun():  # data contoh (test/pwseed) hanya dipasang pada API async
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(); c = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True); g = await c.new_page(); await c.route("**/everyayah.com/**", lambda r: r.abort())
        g.on("pageerror", lambda e: cek(False, f"akun galat {str(e)[:160]}"))
        await g.goto(URL + "#masuk"); await g.wait_for_selector(".l3-form"); await g.wait_for_timeout(3600); await g.locator(".l3-isi input").nth(0).fill("syamsul"); await g.locator(".l3-isi input").nth(1).fill("syamsul-uji"); await g.keyboard.press("Enter")
        await g.wait_for_selector(".bnav:not(.tm-nav)", timeout=15000); await g.wait_for_timeout(3000); await g.evaluate("__nav.go('kuis')"); await g.wait_for_selector(".kbn-baris button", timeout=8000); await g.wait_for_timeout(900); await g.screenshot(path=str(O / "akun_1_kebun.png"))
        await g.locator(".gm-k.g-geser").click(); await g.wait_for_selector(".gm-yn"); await g.wait_for_timeout(500); await g.screenshot(path=str(O / "akun_2_geser.png")); await g.evaluate("__nav.back()"); await g.wait_for_timeout(300)
        await g.locator(".kl-baris button").nth(1).click(); await g.wait_for_selector(".kz-awal", timeout=8000); cek(await g.locator(".kz-pcard").count() == 1, "papan juara ada"); await b.close()
for x in BAGIAN:
    if x == "soal": soal()
    elif x == "suara": suara()
    elif x == "akun": import asyncio; asyncio.run(akun())
    else: layar(*{"360": (360, 640, "gelap"), "390": (390, 844, "terang"), "1440": (1440, 900, "terang")}[x])
print("SALAH", len(SALAH))
