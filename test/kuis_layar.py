# Uji v9.5 + v9.47 Kuis Islami (pilihan Semua/Anak/Remaja/Dewasa, level, permainan, main bergambar, keluarga, suara) untuk tamu, ustadz, dan wali → test/out/kuis/ (server dist :8765).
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
TAMU = "(()=>{const L=localStorage;if(!L.getItem('mq:tamu-uji')){L.setItem('mq:tamu-uji','1');if(window.__mqMasuk)history.replaceState(null,'',location.pathname);L.setItem('mk_tema','%s');L.setItem('mq:kuis-gol','GOLKU');L.setItem('mq:tamu-id',JSON.stringify({nama:'Tamu Uji',gol:'GOLKU',ts:1}));L.setItem('mq:adzan','0')}})()"
TEMA = {"360": ("anak", ["hitungku", "hewanku", "warnaku", "inggris", "tahukah", "sholatku", "adabku", "rukun", "hurufku", "surahku", "doa"]), "390": ("dewasa", ["harian", "fiqih", "adab", "doa", "bekal", "quran", "tajwid", "asma", "tahukah"]), "1440": ("remaja", ["pergaulan", "fiqih", "adab", "doa", "quran", "tajwid", "asma", "tahukah", "inggris", "hewanku"])}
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
def main_kilat(g, w):  # 60 detik: dimainkan sampai waktunya habis hanya di 390, selebihnya beberapa soal
    g.locator(".gm-k.g-kilat").click(); g.wait_for_selector(".ki-siap"); g.wait_for_selector(".kl-op", timeout=6000); n = 0
    while n < (500 if w == 390 else 5) and g.locator(".kl-piala").count() == 0:
        n += 1; g.evaluate("()=>{const s=__kuisGame.sesi(),q=s.q[s.i%s.q.length];const b=document.querySelectorAll('.ki-soal .kl-op')[q.k==='b'?q.y:q.benar];b&&!b.disabled&&b.click()}"); cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, "kilat meluber")
        if n == 4: g.screenshot(path=str(O / f"{w}_kilat.png"))
        g.wait_for_timeout(420)
    if w == 390: g.wait_for_selector(".kl-piala"); cek(g.locator(".kl-bt3 .on").count() == 3, "kilat 3 bintang"); g.wait_for_timeout(900); g.screenshot(path=str(O / f"{w}_kilat_hasil.png"))
    else: cek(g.locator(".ki-n b").first.inner_text() != "0", "kilat menghitung benar")
    g.evaluate("__nav.back()"); g.wait_for_timeout(300)
TAB = lambda g, i: (g.locator(".lb-tab button").nth(i).click(), g.wait_for_timeout(200))
def main_sambung(g, w):  # satu surah pendek dengan bayangan sampai selesai, lalu dari hafalan
    g.locator(".sb-pintu").first.click(); g.wait_for_selector(".sb-sr"); g.wait_for_timeout(500); g.screenshot(path=str(O / f"{w}_sambung.png")); cek(g.locator(".sb-sr").count() == 37, "37 surah di Juz 30")
    g.locator(".sb-juz button", has_text="29").first.click(); g.wait_for_timeout(200); cek(g.locator(".sb-sr").count() == 11, "11 surah di Juz 29"); g.locator(".sb-sr").first.click(); cek(g.locator(".sb-bg button").count() > 1, "surah panjang dibagi"); g.locator(".sb-juz button").first.click()
    g.locator(".sb-sr").nth(2).click()  # Al-Ikhlas
    for cara in (0, 1):
        g.wait_for_selector(".sb-op button"); cek(g.locator(".sb-hal p em").count() == (4 if cara == 0 else 0), "bayangan ayat"); n = 0
        while g.locator(".kl-piala").count() == 0 and n < 40:
            n += 1; cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, "sambung meluber"); g.wait_for_function("!__kuisSambung.sesi().jeda")
            if g.evaluate("!!__kuisSambung.sesi().hasil"): g.wait_for_selector(".kl-piala"); break
            if n == 3 and cara == 0:
                for _ in (0, 1): g.evaluate("()=>{const s=__kuisSambung.sesi(),y=s.ayat[s.n].k[s.p];[...document.querySelectorAll('.sb-op button')].find(e=>e.textContent!==y).click()}"); g.wait_for_timeout(60)
                cek(g.locator(".sb-op .bantu").count() == 1, "kata benar ditandai setelah 2 kali keliru"); g.screenshot(path=str(O / f"{w}_sambung_main.png"))
            g.evaluate("()=>{const s=__kuisSambung.sesi(),y=s.ayat[s.n].k[s.p];[...document.querySelectorAll('.sb-op button')].find(e=>e.textContent===y).click()}"); g.wait_for_timeout(40)
        cek(g.locator(".kl-piala").count() == 1, f"sambung cara {cara} selesai"); cek(g.locator(".kl-bt3 .on").count() == (2 if cara == 0 else 3), f"sambung cara {cara} bintang")
        if cara == 0: g.wait_for_timeout(900); g.screenshot(path=str(O / f"{w}_sambung_hasil.png")); g.locator(".kl-kedua", has_text="dari hafalan").click()
    g.locator(".kl-kedua", has_text="Pilih surah lain").click(); g.wait_for_selector(".sb-sr"); cek(g.locator(".sb-sr").nth(2).locator(".on").count() == 3, "bintang sambung tersimpan"); g.evaluate("__nav.back()"); g.wait_for_selector(".gm-rak")
def layar(w, h, tema):
  gol, T = TEMA[str(w)]; SL = "adabku" if gol == "anak" else T[0]  # tema yang satu soalnya dijawab keliru
  with sync_playwright() as p:
    b = p.chromium.launch(); hp = w < 1000; c = b.new_context(viewport={"width": w, "height": h}, is_mobile=hp, has_touch=hp); c.add_init_script((TAMU % tema).replace("GOLKU", gol)); c.route("**/everyayah.com/**", QARI); g = c.new_page()
    g.on("pageerror", lambda e: cek(False, f"{w} galat {str(e)[:160]}")); foto = lambda n: (g.wait_for_timeout(700), g.screenshot(path=str(O / f"{w}_{n}.png")))
    g.goto(URL); g.wait_for_selector(".tmh"); g.wait_for_function("!document.querySelector('.sp3')"); g.evaluate("__nav.go('kuis')"); g.wait_for_selector(".qz-tema button"); foto("1_rumah"); cek(g.locator(".qz-tema button:not(.campur)").count() == len(T), "tema golongan " + gol)
    for t in T:
        g.evaluate("t=>__nav.go('kuisTema',{t})", t); g.wait_for_timeout(200); cek(g.locator(".qz-level button:not(:disabled)").count() == 1, f"{t} hanya level 1 terbuka")
        g.locator(".qz-level button").first.click(); g.wait_for_selector(".kl-op"); main_level(g, t, 1 if t == SL else 0)
        cek(g.locator(".kl-bt3 .on").count() == (2 if t == SL else 3), f"{t} bintang")
        if t == SL:
            foto("2_hasil"); g.wait_for_timeout(700); cek(g.locator(".kbn-pohon.besar .kbn-buah.on").count() == 2, "2 bintang = 2 buah")
            g.locator(".kl-tautan").first.click(); g.wait_for_timeout(2000); cek(len(g.locator(".app>.scr").first.inner_text()) > 200, "Pelajari terbuka"); g.evaluate("__nav.back()"); g.wait_for_timeout(500); cek(g.locator(".kl-piala").count() == 1, "hasil tetap ada setelah kembali")
        g.evaluate("__nav.back()"); g.wait_for_timeout(250); cek(g.locator(".qz-level button:not(:disabled)").count() == 2, f"{t} level 2 terbuka"); g.evaluate("__nav.back()"); g.wait_for_timeout(200)
    TAB(g, 1); foto("3_permainan")
    cek(g.locator(".gm-k").count() in (9, 10) and g.locator(".gm-k.utama").count() == 1, "permainan + campuran, satu pilihan hari ini")
    main_kilat(g, w); g.wait_for_selector(".gm-rak")
    for x in ("jejak", "panen", "simak", "susun", "tebak", "kartu", "geser"): main_game(g, x); foto("3_" + x); g.locator(".kl-kedua").click(); g.wait_for_selector(".gm-rak"); cek("Tingkat 2" in g.locator(f".gm-k.g-{x}").inner_text(), f"{x} tingkat tersimpan")
    main_sambung(g, w)
    TAB(g, 2); foto("4_juara"); TAB(g, 3); foto("4_tugas"); cek(g.locator(".ks-misi.ok").count() == 1, "tugas harian selesai"); TAB(g, 1)
    g.locator(".gm-k.g-campur").click(); g.wait_for_selector(".kl-op"); main_level(g, "campur"); g.evaluate("__nav.back()"); g.wait_for_timeout(300)
    TAB(g, 0); g.locator(".qz-dua button").nth(1).click(); g.wait_for_selector(".kz-awal", timeout=8000); g.wait_for_timeout(400); g.screenshot(path=str(O / f"{w}_5_bersama_awal.png")); g.locator(".kz-awal .btn").click(); g.wait_for_selector(".kl-op"); q = g.evaluate("()=>__kuis.soalPekan(window.__P_harian,__kuis.putaranIni()).map(q=>q.benar)")
    for i, y in enumerate(q):
        g.locator(".kl-op").nth(y).click(); g.wait_for_selector(".kl-kaki"); cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, "kuis bersama meluber")
        if i == 1: foto("5_bersama")
        g.locator(".kl-kaki .kl-lanjut").click(); g.wait_for_timeout(80)
    g.wait_for_selector(".kz-hasil"); foto("5_bersama_hasil"); cek("5" in g.locator(".kz-skor").inner_text(), "skor kuis bersama"); g.evaluate("__nav.back()"); g.wait_for_timeout(300); cek(g.locator(".lb-tab").count() == 1, "kembali dari kuis bersama"); TAB(g, 0); foto("4_rumah")
    for l in ("kuisBalita", "kuisKeluarga"): g.evaluate("l=>__nav.go(l,{})", l); foto("6_" + l); cek(g.evaluate("document.documentElement.scrollWidth-innerWidth") <= 0, l + " meluber"); g.evaluate("__nav.back()"); g.wait_for_timeout(300)
    b.close()
def soal():  # penyusun permainan: 5 tingkat × 60 susunan
  with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(); c.add_init_script((TAMU % "terang").replace("GOLKU", "dewasa")); g = c.new_page(); g.goto(URL); g.wait_for_selector(".tmh"); g.wait_for_function("!document.querySelector('.sp3')"); g.evaluate("__nav.go('kuisGame',{g:'susun'})"); g.wait_for_selector(".gm-ruas")
    for x in g.evaluate("""()=>{const H=window.__P_harian,sl=[],F=__kuisGame.susunGame;for(let tk=1;tk<=5;tk++)for(let i=0;i<60;i++){
      const a=F(H,'susun',tk,i*7+1);if(a.length!==5||a.some(q=>q.k.join(' ')!==q.t||q.acak.length!==q.k.length))sl.push('susun '+tk+' '+a.length);
      const t=F(H,'tebak',tk,i*7+1);if(t.length!==5||t.some(q=>new Set(q.opsi).size!==4||!q.opsi.includes(q.s)||q.opsi.some(s=>s!==q.s&&H.pendek[s].includes(q.t))))sl.push('tebak '+tk+' '+t.length);
      const k=F(H,'kartu',tk,i*7+1);if(k.kartu.length!==12||new Set(k.pas.map(p=>p[1])).size!==6)sl.push('kartu '+tk+' '+k.kartu.length);
      const s=F(H,'geser',tk,i*7+1);if(s.length!==10||s.some(q=>!q.t||!q.j||!q.s||![0,1].includes(q.y)||/undefined/.test(q.t+q.j)||(q.sr&&(q.t===q.j)!==!!q.y)))sl.push('geser '+tk+' '+s.length);
      const j=F(H,'jejak',tk,i*7+1),sb=(a,b)=>Math.abs(a%3-b%3)+Math.abs((a/3|0)-(b/3|0))===1;if(j.length!==5||j.some(q=>q.isi.length!==q.baris*3||q.isi.some(w=>!w)||new Set(q.j).size!==q.k.length||q.j.some((p,n)=>q.isi[p]!==q.k[n]||(n&&!sb(p,q.j[n-1])))||new Set(q.isi).size!==q.isi.length))sl.push('jejak '+tk+' '+j.length);
      const p=F(H,'panen',tk,i*7+1);if(p.length!==4||p.some(q=>q.buah.length!==9||new Set(q.buah.map(b=>b.v)).size!==9||q.buah.filter(b=>b.ok).length<3||!q.s||q.buah.some(b=>!b.v)))sl.push('panen '+tk+' '+p.length);
      const m=F(H,'simak',tk,i*7+1);if(m.length!==5||m.some(q=>q.opsi.length!==4||new Set(q.opsi.map(o=>o.v)).size!==4||q.opsi.filter(o=>o.ok).length!==1||H.pendek[q.s][q.a-1]!==q.t||(q.jn==='lanjut'&&q.opsi.find(o=>o.ok).v!==H.pendek[q.s][q.a])))sl.push('simak '+tk+' '+m.length);
    }return [...new Set(sl)]}"""): cek(False, x)
    g.evaluate("__nav.go('kuisSambung',{})"); g.wait_for_selector(".sb-sr")
    h = g.evaluate("""()=>{const S=__kuisSambung,T=S.teks(),sl=[];let n=0,jz=0;for(let s=1;s<=114;s++){const b=S.bagian(T,s);let a=1;b.forEach(([x,z],i)=>{if(x!==a||z<x)sl.push('batas '+s);a=z+1;const q=S.susunSambung(T,s,i,s*131+i);n++;
      if(q.ayat.length!==z-x+1)sl.push('ayat '+s+'.'+i);q.ayat.forEach(y=>y.k.forEach((w,h)=>{const o=y.o[h];if(o.length!==4||new Set(o).size!==4||!o.includes(w))sl.push('pilihan '+s+':'+y.a)}))});if(a!==T[s-1].length+1)sl.push('ayat kurang '+s)}
      for(let j=1;j<=30;j++)jz+=S.isiJuz(T,j).reduce((a,x)=>a+x.b.length,0);if(jz!==n)sl.push('bagian per juz '+jz+' dari '+n);return {n,sl:[...new Set(sl)].slice(0,8)}}""")
    print("   Sambung Surah:", h["n"], "bagian"); [cek(False, "sambung " + x) for x in h["sl"]]
    b.close()
def tunggu(g, ungkapan, ms=6000):
    try: g.wait_for_function(ungkapan, timeout=ms); return True
    except Exception: return False
def suara():  # tiap bunyi terdengar & tidak pecah; diam saat ayat dibaca; tombol matikan; berhenti saat kuis ditutup; gagal tanpa sinyal
  with sync_playwright() as p:
    b = p.chromium.launch(args=["--autoplay-policy=user-gesture-required"]); c = b.new_context(viewport={"width": 390, "height": 844}); c.add_init_script((TAMU % "terang").replace("GOLKU", "dewasa")); c.route("**/everyayah.com/**", QARI); g = c.new_page(); g.on("pageerror", lambda e: cek(False, f"suara galat {str(e)[:160]}"))
    g.goto(URL); g.wait_for_selector(".tmh"); g.wait_for_function("!document.querySelector('.sp3')"); g.evaluate("__nav.go('kuis')"); g.wait_for_selector(".qz-tema button")
    M = "__kuisSuara.musik()"; S = lambda i: g.locator(".ks-atur button").nth(i); nyala = lambda apa: (g.wait_for_timeout(100), cek(bool(tunggu(g, M)), apa))
    cek(not g.evaluate(M), "belum ada musik sebelum disentuh"); TAB(g, 1); nyala("musik menyala")
    for n, dtk, pk, rms in g.evaluate("""async()=>{const S=__kuisSuara,h=[];S.mesin();const kata=await S.muatKata();const l=[...S.berkasEfek().map(x=>'efek/'+x+'.mp3'),'musik/rumah.mp3','musik/main.mp3','musik/adik.mp3'];for(const f of l){const b=await S.ambil(f);if(!b){h.push([f,0,0,0]);continue}const d=b.getChannelData(0);let p=0,e=0;for(const v of d){p=Math.max(p,Math.abs(v));e+=v*v}h.push([f,b.duration,p,Math.sqrt(e/d.length)])}return h}"""):
        print(f"   {n}: {dtk:.2f} dtk, puncak {pk:.2f}, rms {rms:.3f}"); cek(0.15 < pk <= 1.02 and rms > 0.01, f"berkas {n} puncak {pk:.3f} rms {rms:.3f}")
    cek(g.evaluate("__kuisSuara.sorak('benar')") is not False and tunggu(g, "__kuisSuara.bicaraKini()"), "suara orang bersorak")
    g.locator(".ks-t").first.click(); g.wait_for_selector(".ks-atur"); g.wait_for_timeout(500); g.screenshot(path=str(O / "suara_atur.png")); P = lambda k: g.evaluate("k=>__kuisSuara.pilihan()[k]", k)
    S(0).click(); cek(not g.evaluate(M), "satu tombol mematikan semua suara"); S(0).click(); nyala("suara menyala lagi")
    S(1).click(); cek(not g.evaluate(M), "sakelar musik"); S(1).click(); nyala("musik menyala lagi")
    for i, k in ((2, "bicara"), (3, "efek"), (4, "ayat")): S(i).click(); cek(not P(k), f"sakelar {k} mati"); S(i).click(); cek(P(k), f"sakelar {k} nyala")
    g.keyboard.press("Escape"); g.wait_for_timeout(400); cek(g.evaluate("__kuisSuara.bacaAyat(112,1)") == "main", "ayat dibacakan"); cek(not g.evaluate(M), "musik diam saat ayat dibaca"); g.wait_for_function("!__kuisSuara.qari()", timeout=4000); nyala("musik kembali setelah ayat")
    g.evaluate("__nav.back()"); g.wait_for_timeout(600); cek(not g.evaluate(M), "suara berhenti saat kuis ditutup")
    c.unroute("**/everyayah.com/**"); c.route("**/everyayah.com/**", lambda r: r.abort()); g.evaluate("__nav.go('kuisGame',{g:'simak'})"); g.wait_for_selector(".sm-putar"); g.locator(".sm-putar").click(); g.wait_for_timeout(900); cek("Periksa sinyal" in g.locator(".sm-ket").inner_text(), "pesan saat suara gagal"); b.close()
async def akun():  # data contoh (test/pwseed) hanya dipasang pada API async
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(); c = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True); g = await c.new_page(); await c.route("**/everyayah.com/**", lambda r: r.abort())
        g.on("pageerror", lambda e: cek(False, f"akun galat {str(e)[:160]}"))
        await g.goto(URL + "#masuk"); await g.wait_for_selector(".l3-form"); await g.wait_for_timeout(3600); await g.locator(".l3-isi input").nth(0).fill("syamsul"); await g.locator(".l3-isi input").nth(1).fill("syamsul-uji"); await g.keyboard.press("Enter")
        await g.wait_for_selector(".bnav:not(.tm-nav)", timeout=15000); await g.wait_for_timeout(3000); await g.evaluate("__nav.go('kuis')"); await g.wait_for_selector(".qz-tema button", timeout=8000); await g.wait_for_timeout(900); await g.screenshot(path=str(O / "akun_1_kebun.png"))
        await g.locator(".lb-tab button").nth(1).click(); await g.wait_for_timeout(300); await g.locator(".gm-k.g-geser").click(); await g.wait_for_selector(".gm-yn"); await g.wait_for_timeout(500); await g.screenshot(path=str(O / "akun_2_geser.png")); await g.evaluate("__nav.back()"); await g.wait_for_timeout(300)
        await g.locator(".lb-tab button").nth(0).click(); await g.wait_for_timeout(300); await g.locator(".qz-dua button").nth(1).click(); await g.wait_for_selector(".kz-awal", timeout=8000); cek(await g.locator(".kz-pcard").count() == 1, "papan juara ada"); await b.close()
for x in BAGIAN:
    if x == "soal": soal()
    elif x == "suara": suara()
    elif x == "akun": import asyncio; asyncio.run(akun())
    else: layar(*{"360": (360, 640, "gelap"), "390": (390, 844, "terang"), "1440": (1440, 900, "terang")}[x])
print("SALAH", len(SALAH))
