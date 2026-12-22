# Tangkapan layar Beranda + semua tab tiap akun (wali, ustadz, Wadir, Mudir, Yayasan, Admin) dengan data contoh lengkap → test/out/akun/
# Memeriksa galat JS dan layar yang meluber ke samping ("MASALAH 0"). Perlu server: python3 -m http.server 8765 -d dist
# Pakai: PYTHONPATH=test/pwseed python3 test/akun_layar.py [akun,..] [hp,hp_gelap,kecil,pc,pc_gelap] [layar tambahan JSON: [["nama","layar",{param}],..]]
import asyncio, hashlib, json, re, sys
from _jalur import OUT, ROOT
from playwright.async_api import async_playwright
URL = "http://localhost:8765/index.html"
D = OUT / "akun"; D.mkdir(exist_ok=True)
KINI = "2026-12-16T09:10:00+07:00"  # Rabu pagi, hari aktif
_src = (ROOT / "src" / "data.js").read_text()
def _ambil(k):
    i = _src.index(f'"{k}": [') + len(k) + 4
    return json.JSONDecoder().raw_decode(_src[i:])[0]
JADWAL = _ambil("jadwal")
AKUN = {"wali": ("wali", "t002"), "wali_iqra": ("wali", "t009"), "admin": ("staff", "admin"), "yayasan": ("staff", "yys")}
LEBAR = {"hp": (390, 844, "terang"), "hp_gelap": (390, 844, "gelap"), "kecil": (320, 640, "terang"), "tablet": (820, 1100, "terang"), "pc": (1366, 860, "terang"), "pc_gelap": (1366, 860, "gelap")}
# Data contoh Nov–16 Des 2026: absen, setoran, mutaba'ah, nilai, izin, pelanggaran, pengumuman (semua fiktif)
ISI = """([JADWAL,yh])=>{const K='muawanahku_demo_v1',d=JSON.parse(localStorage.getItem(K)||'{}');let r=11;const rnd=()=>{r=(r*9301+49297)%233280;return r/233280};
const S=Object.entries(d.santriEdit).filter(([k,v])=>!v.hapus&&v.halaqah),Z=t=>new Date(t).toISOString().slice(0,10),HARI=['Ahad','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
d.staffEdit.yys={nama:'H. Fulan Ketua Yayasan (contoh)',pendek:'H. Fulan',username:'yayasan1',roles:['yayasan'],ajar:[],hp:'',sandiHash:yh};
for(const c of ['absenHalaqah','absenKelas','setoran','mutabaah','nilaiMapel','izin','bap','pengumuman','khidmah','tahsin'])d[c]={};
d.kalender={...(d.kalender||{}),setelan:{...((d.kalender||{}).setelan||{}),mulaiPakai:'2026-10-05'}};
const hq=[...new Set(S.map(([k,v])=>v.halaqah))],pos={};S.forEach(([k,v])=>{const a=v.awal||{};pos[k]={juz:a.aktif||30,b:a.baris||0};});
for(let t=Date.parse('2026-11-02T12:00:00Z');t<=Date.parse('2026-12-16T12:00:00Z');t+=864e5){const g=Z(t),w=new Date(t).getUTCDay(),ini=g==='2026-12-16';if(!w)continue;
 (w===6?['Shubuh']:ini?['Shubuh']:['Shubuh','Dhuha','Malam']).forEach(se=>hq.forEach(h=>{const st={};S.filter(([k,v])=>v.halaqah===h).forEach(([k])=>{const x=rnd();st[k]=x<.93?'H':x<.96?'S':x<.985?'I':'A'});d.absenHalaqah[h+'_'+g+'_'+se]={halaqah:h,tanggal:g,sesi:se,status:st,guru:'x',ts:t}}));
 if(w===6)continue;
 S.forEach(([k,v],i)=>{const p=pos[k];if(rnd()<.6&&!(ini&&i%2)){const b=5+Math.floor(rnd()*9);if(p.b+b<290){d.setoran['z'+g+k]={santri:k,jenis:'ziyadah',tanggal:g,sesi:'Shubuh',juz:p.juz,sebelum:p.b,sesudah:p.b+b,baris:b,lulus:true,nilai:80+Math.floor(rnd()*19),guru:'x',ts:t};p.b+=b}}
  if(rnd()<.5){const a=1+Math.floor(rnd()*14);d.setoran['m'+g+k]={santri:k,jenis:'murojaah',tanggal:g,sesi:'Dhuha',juz:30,halDari:a,halSampai:a+3,nilai:86,lulus:true,guru:'x',ts:t+1}}
  if(!ini&&rnd()<.95)d.mutabaah[k+'_'+g]={santri:k,tanggal:g,ibadah:Array.from({length:20},(_,n)=>n).filter(()=>rnd()<.93),adab:Array.from({length:15},(_,n)=>n).filter(()=>rnd()<.95),guru:'x',ts:t}});
 JADWAL.filter(j=>j.hari===HARI[w]&&!ini).forEach(j=>{const st={};S.filter(([k,v])=>v.kelas===j.kelas).forEach(([k])=>{const x=rnd();st[k]=x<.95?'H':x<.98?'S':'A'});d.absenKelas[j.id+'_'+g]={jadwal:j.id,kelas:j.kelas,mapel:j.mapel,guru:j.guru,tanggal:g,status:st,materi:'Bab '+(1+Math.floor(rnd()*6)),target:'Tercapai',ts:t}})}
S.filter((x,i)=>i%9===1).forEach(([k])=>{d.setoran['t'+k]={santri:k,jenis:'tasmi',tanggal:'2026-12-08',juz:30,lulus:true,nilai:92,guru:'x',ts:Date.parse('2026-12-08T04:00:00Z')}});
[...new Set(JADWAL.map(j=>j.mapel+'|'+j.kelas))].forEach(x=>{const[m,k]=x.split('|'),pj={},pts={};S.filter(([a,v])=>v.kelas===k).forEach(([a])=>{pj[a]=68+Math.floor(rnd()*30);pts[a]=62+Math.floor(rnd()*36)});d.nilaiMapel[m+'_'+k]={mapel:m,kelas:k,projekList:[{nama:'Projek 1',tgl:'2026-11-20'}],projekNilai:[pj],projek:pj,pts,pas:{},aspek:{},guru:'x',ts:1}});
const iso=x=>new Date(x+'+07:00').toISOString();d.izin.i1={santri:'t002',jenis:'Perpulangan',alasan:'Acara keluarga',keluar:iso('2026-11-14T08:00'),kembali:iso('2026-11-15T16:00'),kembaliAktual:iso('2026-11-15T15:10'),penjemput:'Bapak Fulan (ayah)',status:'kembali',oleh:'yudistira',ts:1};
d.izin.i2={santri:'t030',jenis:'Keluar',alasan:'Kontrol kesehatan',keluar:iso('2026-12-16T08:00'),kembali:iso('2026-12-16T12:00'),penjemput:'Musyrif',status:'aktif',oleh:'yudistira',ts:2};
d.pengumuman.p1={judul:'Pembagian rapor semester ganjil',isi:'Rapor dibagikan Sabtu pukul 08.00 di aula pondok.',ts:Date.parse('2026-12-15T02:00:00Z'),oleh:'admin'};
localStorage.setItem(K,JSON.stringify(d));return S.length}"""
async def main():
    akun = sys.argv[1].split(",") if len(sys.argv) > 1 and sys.argv[1] else ["wali", "ugi", "ridho", "yudistira", "hidayat", "kaafi", "syamsul", "yayasan", "admin"]
    ukuran = sys.argv[2].split(",") if len(sys.argv) > 2 and sys.argv[2] else ["hp", "hp_gelap", "pc"]
    tambahan = json.loads(sys.argv[3]) if len(sys.argv) > 3 else []
    yh = hashlib.sha256(b"yayasan1:yayasan1123").hexdigest(); masalah = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for uk in ukuran:
            w, h, tema = LEBAR[uk]
            c = await b.new_context(viewport={"width": w, "height": h}, has_touch=w < 1000, reduced_motion="reduce"); g = await c.new_page()
            tempat = [""]; g.on("pageerror", lambda e: masalah.append((tempat[0], "JS", str(e)[:200])))
            await g.route('**/manifest.webmanifest*', lambda r: r.abort() if r.request.method == 'HEAD' else r.continue_())  # jam server dimatikan: pakai jam uji
            await g.clock.set_fixed_time(KINI); await g.goto(URL); await g.wait_for_timeout(400); await g.evaluate(ISI, [JADWAL, yh])
            for a in akun:
                kind, uid = AKUN.get(a, ("staff", a)); tempat[0] = f"{a} {uk}"
                await g.evaluate("([k,i,t])=>{localStorage.setItem('mk_user',JSON.stringify({kind:k,id:i}));localStorage.setItem('mq:adzan','0');localStorage.setItem('mk_tema',t)}", [kind, uid, tema])
                await g.goto(URL); await g.wait_for_timeout(1500)
                async def foto(nama):
                    tempat[0] = f"{a} {uk} {nama}"
                    # gulir sampai bawah agar bagian yang ditunda ikut digambar
                    await g.evaluate("async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)}"); await g.wait_for_timeout(250)
                    await g.screenshot(path=str(D / f"{a}_{uk}_{nama}.png"), full_page=True)
                    lu = await g.evaluate("document.documentElement.scrollWidth-innerWidth")
                    if lu > 1: masalah.append((tempat[0], "meluber", lu))
                if tambahan:
                    for nama, layar, par in tambahan:
                        await g.evaluate("([s,p])=>__nav.go(s,p)", [layar, par]); await g.wait_for_timeout(700); await foto(nama)
                        await g.evaluate("()=>__nav.back()"); await g.wait_for_timeout(250)
                    continue
                await foto("beranda")
                tab = await g.evaluate("[...document.querySelectorAll('.bnav button em, .bnav button')].filter(x=>x.tagName==='BUTTON').map(x=>x.innerText.trim())") or []
                for i in range(1, 5):
                    ok = await g.evaluate("i=>{const b=[...document.querySelectorAll('.bnav button')][i]||[...document.querySelectorAll('.sidenav button, .side button')][i];if(!b)return '';b.click();return b.innerText.trim()||'x'}", i)
                    if not ok: continue
                    nm = re.sub(r"\W+", "", ok.split("\n")[0]).lower() or str(i)
                    if nm == "kabar": continue
                    await g.wait_for_timeout(500); await foto(nm)
            await c.close()
        await b.close()
    print("MASALAH", len(masalah)); [print(m) for m in masalah]
asyncio.run(main())
