# v10.4 memainkan semua Petualangan, Cerita, dan Pilah di Arena Ilmu sampai layar hasil (server dist :8765): python3 test/petualang_layar.py [360|390|1440] [gelap] [foto] [peta.wudhu ...]; harus "MASALAH 0"
import sys,json,subprocess,os,tempfile
AKAR=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=AKAR+"/test/out/petualang/"; os.makedirs(OUT,exist_ok=True)
MJS=tempfile.gettempdir()+"/petualang_isi.mjs"; subprocess.check_call(["npx","esbuild",AKAR+"/src/petualang_isi.js","--bundle","--format=esm","--outfile="+MJS,"--log-level=error"],cwd=AKAR)
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 390; dark="gelap" in sys.argv; foto="foto" in sys.argv; hanya=[a for a in sys.argv[2:] if "." in a]
isi=json.loads(subprocess.check_output(["node","--input-type=module","-e","import('"+MJS+"').then(m=>console.log(JSON.stringify({peta:m.PETA,cerita:m.CERITA,pilah:m.PILAH})))"]))
H={360:740,390:844,1440:900}[W]; masalah=[]; n=0
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":W,"height":H},has_touch=W<1000,is_mobile=W<1000,reduced_motion="reduce"); g=c.new_page(); g.set_default_timeout(6000)
    g.route("**/everyayah.com/**",lambda r:r.abort()); g.on("pageerror",lambda e:masalah.append("GALAT "+str(e)))
    g.add_init_script("localStorage.setItem('mq:adzan','0');"+("localStorage.setItem('mk_tema','gelap');" if dark else ""))
    g.goto("http://localhost:8765/",timeout=60000)  # belasan peramban dibuka bersamaan di GitHub Actions
    g.wait_for_selector(".tmh",timeout=20000); g.wait_for_timeout(1200)
    if dark: g.evaluate("document.documentElement.dataset.tema='gelap'")
    g.evaluate("__nav.go('kuis')"); g.wait_for_timeout(800)
    if g.locator("#ti-nama").count(): g.fill("#ti-nama","Fulan"); g.locator(".ti button[type=submit]").click()
    g.wait_for_selector(".gi-awal .rk button"); g.locator(".gi-awal .rk button").nth(2).click()
    g.wait_for_selector(".lb-tab button")
    def ambil(nm):
        global n
        lb=g.evaluate("document.documentElement.scrollWidth-innerWidth"); 
        if lb>1: masalah.append(f"LEBAR {nm} {lb}")
        if foto: g.screenshot(path=f"{OUT}{nm}.png")
    def pilih(t): g.locator(".kl-op",has_text=t).filter(has=g.locator("span",has_text=t)).first.click()
    for j,l in isi.items():
        for m in l:
            nm=f"{j}.{m['id']}"
            if hanya and nm not in hanya: continue
            try:
                g.evaluate("([j,id])=>__nav.go('kuisLangkah',{j,id})",[j,m["id"]]); g.wait_for_timeout(450)
                L=m.get("l") or [{"k":"pilah","i":m["i"]}]
                for i,x in enumerate(L):
                    k=x["k"]; ambil(f"{nm}.{i}{k}")
                    if k=="adegan" and g.locator(".pt-film.main .pt-film-t").count(): g.wait_for_timeout(500); ambil(f"{nm}.{i}film"); g.locator(".pt-film-t").click(); g.wait_for_timeout(150)  # v11.2 adegan diputar seperti film: lewati
                    if k=="buka":
                        for q in range(len(x["i"])): g.locator(".pt-buka button").nth(q).click()
                    elif k=="pilih": g.locator(".kl-ops button").nth(0).click(); g.evaluate("t=>{const b=[...document.querySelectorAll('.kl-ops button')].find(x=>x.textContent===t);b&&!b.disabled&&b.click()}",x["o"][0])
                    elif k=="adegan" and x.get("o"): 
                        g.evaluate("t=>[...document.querySelectorAll('.kl-ops button')].find(x=>x.textContent===t).click()",[o for o in x["o"] if not o[1]][0][0]); g.wait_for_timeout(120); ambil(f"{nm}.{i}salah")
                        g.evaluate("t=>[...document.querySelectorAll('.kl-ops button')].find(x=>x.textContent===t).click()",[o for o in x["o"] if o[1]][0][0])
                    elif k=="urut":
                        for t in x["o"]: g.evaluate("t=>[...document.querySelectorAll('.pt-kepi button')].find(x=>x.textContent===t).click()",t); g.wait_for_timeout(60)
                    elif k=="pilah":
                        d={q[0]:q[1] for q in x["i"]}
                        for q in range(len(x["i"])):
                            t=g.evaluate("(()=>{const e=document.querySelector('.pt-kartu');const i=e.querySelector('img');return i?i.alt:e.textContent})()"); g.locator(".pt-krj").nth(1-d[t] if q==0 else d[t]).click()
                            if q==0: g.wait_for_timeout(150); ambil(f"{nm}.{i}salah"); g.locator(".pt-krj").nth(d[t]).click()
                            g.wait_for_timeout(130)
                    elif k=="peraga":
                        g.wait_for_selector(".kl-ops",timeout=1600*len(x["d"])+3000); ambil(f"{nm}.{i}soal"); g.evaluate("t=>[...document.querySelectorAll('.kl-ops button')].find(x=>x.textContent===t).click()",x["o"][0])
                    elif k=="wudhu":
                        for q in range(9):
                            for z in range(3): g.locator(".ad-dr.kini").first.dispatch_event("click"); g.wait_for_timeout(40)
                            if q==3: ambil(f"{nm}.{i}tengah")
                    elif k=="sujud":
                        for q in range(g.locator(".ad-sj").count()): g.locator(".ad-sj").nth(q).dispatch_event("click"); g.wait_for_timeout(40)
                    elif k=="matahari":
                        for v in [500,700,840,950,50]:
                            g.evaluate("v=>{const e=document.querySelector('.pt-geser');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",v); g.wait_for_timeout(60); ambil(f"{nm}.{i}m{v}"); g.locator(".pt-wudhu .kl-lanjut").click(); g.wait_for_timeout(60)
                    elif k=="tulis":
                        kv=g.locator(".pt-tulis canvas").first
                        if kv.count():
                            bx=kv.bounding_box(); g.mouse.move(bx["x"]+5,bx["y"]+5); g.mouse.down()
                            for r in range(0,int(bx["height"]),14): g.mouse.move(bx["x"]+(5 if (r//14)%2 else bx["width"]-5),bx["y"]+r,steps=6)
                            g.mouse.up()
                    g.wait_for_timeout(150)
                    if i==len(L)-1 or k in("buka","urut"): ambil(f"{nm}.{i}jadi")
                    g.locator(".kl-kaki .kl-lanjut, .pt-bawah .kl-lanjut").first.click(); g.wait_for_timeout(220)
                g.wait_for_selector(".pt-aksi"); g.wait_for_timeout(700); ambil(nm+".hasil"); n+=1
            except Exception as e: masalah.append(f"MACET {nm} langkah {i}{k}: {str(e)[:160]}"); g.screenshot(path=f"{OUT}macet_{nm}.png")
    print("tamat",n,"| MASALAH",len(masalah)); [print(x) for x in masalah]; b.close()
