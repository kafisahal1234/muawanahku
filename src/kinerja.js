// v6.98 Kinerja Ustadz (keputusan pengguna 17 Des 2026). Data & aturan: kinerja_data.js.
// Nilai bulanan = rata-rata 15 perilaku Budaya Kerja. Sebagian besar otomatis dari input yang sudah ada
// (ceklis musyrif, absen halaqah/kelas, jurnal, mutaba'ah, capaian santri). v8.31 (keputusan pengguna 21 Des 2026): SEMUA otomatis —
// tidak ada penilaian manual atasan; perilaku tanpa data tidak dihitung ("Belum ada data"). Tanpa centang tambahan.
// Mudir, Yayasan, Admin melihat HASIL semua ustadz (nilai, poros, perilaku, tren) — bukan isi input/catatan. Wadir melihat bawahannya.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Seg, Sheet, Btn, Empty, Pill, Avatar, Kerangka } from "./ui.js";
import { S, all, get, put, toast, uid } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { kinerjaStaf, tahfidzSantri, pasangNilaiKinerja } from "./evaluasi.js";
import { rekapKhidmah } from "./s_khidmah.js";
import * as KJ from "./kinerja_data.js";
import { sloganHariIni } from "./slogan.js";

const rata = a => { const v = a.filter(x => x != null && !isNaN(x)); return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : null; };
const klip = (v, a = 0, b = 100) => (v == null ? null : Math.max(a, Math.min(b, v)));
const BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const namaBulan = ym => { const [y, m] = ym.split("-"); return `${BLN[Number(m) - 1]} ${y}`; };
const bulanLalu = ym => { const [y, m] = ym.split("-").map(Number); const d = new Date(y, m - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const asli = id => L.staffById(id) || { id, roles: [] }; // peran asli (bukan perluasan Admin penuh)
const jabatan = g => (g.roles || []).filter(r => r !== "yayasan").map(r => L.ROLE_LABEL[r] || r).join(", ");

// ---------- hitungan (disimpan sementara selama data tidak berubah) ----------
const KOL = ["setoran", "absenHalaqah", "absenKelas", "mutabaah", "khidmah", "izinGuru", "staffEdit", "asramaEdit", "halaqahEdit", "kalender", "santriEdit"];
let _versi = [], _cache = new Map();
function cekVersi() { const v = KOL.map(c => S.data[c]); if (v.some((x, i) => x !== _versi[i])) { _versi = v; _cache = new Map(); } }
const pctButir = (pb, ids) => rata(ids.map(k => (pb[k] && pb[k].n ? (pb[k].ok / pb[k].n) * 100 : null)));

function bidang(g, rg, ym) {
  const k = "b|" + g.id + "|" + ym; if (_cache.has(k)) return _cache.get(k);
  const pk = (L.mudirPondok(g) || []).length ? L.mudirPondok(g) : (KJ.punya(g, "wadir_kesantrian") && g.pondok ? [g.pondok] : ["29", "21"]);
  const ss = L.santriList().filter(s => pk.includes(L.pondokOfSantri(s)));
  const out = {};
  if (KJ.punya(g, "wadir_tahfidz") || KJ.punya(g, "mudir")) {
    out.tahfidz = { dampak: rata(L.HALAQAH.filter(h => pk.includes(L.pondokHalaqah(h))).map(h => L.kinerjaHalaqah(h.id, rg).pct)),
      target: rata(ss.map(s => { const t = tahfidzSantri(s, rg, "bulanan"); return t.pctTarget == null ? null : Math.min(100, t.pctTarget); })) };
  }
  if (KJ.punya(g, "wadir_kesantrian") || KJ.punya(g, "mudir")) {
    out.kesantrian = { dampak: rata(ss.map(s => { const m = L.mutPersen(s.id, rg); return rata([m.ibadah, m.adab]); })),
      target: rata(L.ASRAMA.filter(a => a.musyrif && pk.includes(a.pondok)).map(a => rekapKhidmah(a.musyrif, rg).pct)) };
  }
  // v19.8 KBM dihitung per kelas pondok yang dipegang (Mudir Pondok 21 tidak lagi melihat angka Pondok 29)
  if (KJ.punya(g, "wadir_kurikulum") || KJ.punya(g, "mudir")) { const ms = [...new Set(L.jadwalAll().map(j => j.kelas))].filter(k => pk.includes(L.pondokKelas(k))).map(k => L.kinerjaMapel(null, rg, k)), n = f => ms.reduce((a, m) => a + m[f], 0), sesi = n("sesi");
    out.kurikulum = { dampak: sesi ? Math.round((n("absen") / sesi) * 100) : null, target: sesi ? Math.round((n("jurnal") / sesi) * 100) : null }; }
  _cache.set(k, out); return out;
}

// sumber tiap perilaku: { s: skor 0–100 | null, src: teks sumber, atasan: dinilai atasan? }
function hitung(g, ym, tanpaTren) {
  const rg = L.periodeRange("bulanan", ym + "-01"), rh = L.rentangHitung(rg);
  if (rh.kosong) return null;
  const ks = kinerjaStaf(g, rg), tg = Object.fromEntries(ks.tugas.map(t => [t.t, t.v]));
  const aAsr = L.asramaOf(g.id), hq = KJ.punya(g, "guru_tahfidz") ? L.halaqahOf(g.id) : null;
  const kh = KJ.punya(g, "musyrif") && aAsr ? rekapKhidmah(g.id, rg) : null, pb = kh ? kh.perButir : {};
  const bd = (["mudir", "wadir_tahfidz", "wadir_kesantrian", "wadir_kurikulum"].some(r => KJ.punya(g, r))) ? bidang(g, rg, ym) : {};
  const absenHq = rata(ks.tugas.filter(t => t.t.startsWith("Absen ")).map(t => t.v));
  const kbm = tg["KBM terlaksana"], jurnal = tg["Jurnal mengajar"], mut = rata(ks.tugas.filter(t => t.t.startsWith("Mutaba'ah ")).map(t => t.v));
  const tepatCeklis = kh && kh.hari ? Math.round((kh.hariIsi / kh.hari) * 100) : null;
  const santriHq = hq ? L.santriHalaqah(hq.id) : [], santriAsr = aAsr ? L.santriAsrama(aAsr.id) : [];
  const tsHq = santriHq.map(s => tahfidzSantri(s, rg, "bulanan"));
  const targetHq = hq ? rata(tsHq.map(t => (t.pctTarget == null ? null : Math.min(100, t.pctTarget)))) : null;
  const hadirHq = hq ? rata(tsHq.map(t => t.kh.pct)) : null;
  const ibadahAsr = aAsr && KJ.punya(g, "musyrif") ? rata(santriAsr.map(s => { const m = L.mutPersen(s.id, rg); return rata([m.ibadah, m.adab]); })) : null;
  const bDampak = rata(Object.values(bd).map(x => x.dampak)), bTarget = rata(Object.values(bd).map(x => x.target));
  const v = {
    ikhlas: kh ? { s: pctButir(pb, ["amal", "dzikir"]), src: "Ceklis musyrif · amal pribadi" } : null,
    disiplin: { s: rata([absenHq, kbm, kh ? pctButir(pb, ["bangun", "hadir", "takbir", "rehat"]) : null, tepatCeklis]), src: kh ? "Ceklis musyrif · absen tepat hari" : "Absen halaqah / kelas" },
    sop: { s: kh ? pctButir(pb, ["aman", "bersih1", "bersih2", "kamar", "apel"]) : rata(ks.tugas.map(t => t.v)), src: kh ? "Ceklis musyrif · aman, piket, kamar" : "Kelengkapan input" },
    tuntas: { s: rata([mut, kh ? pctButir(pb, ["catat"]) : null, jurnal]), src: "Input aplikasi" },
    dampak: { s: rata([ibadahAsr, hadirHq, bDampak]), src: bDampak != null ? "Capaian bidang" : "Capaian santri" },
    empati: kh ? { s: pctButir(pb, ["malam", "simak"]), src: "Ceklis musyrif · sharing & menyimak santri" } : null,
    belajar: kh ? { s: pctButir(pb, ["literasi"]), src: "Ceklis musyrif · literasi" } : null,
    target: { s: rata([targetHq, bTarget]), src: bTarget != null ? "Target bidang" : "Target hafalan santri" },
    monev: { s: bTarget != null ? rata([bDampak, bTarget]) : rata(ks.tugas.map(t => t.v)), src: bTarget != null ? "Pemantauan bidang" : "Kelengkapan input" },
  };
  // v8.31: perilaku tanpa data otomatis tidak dihitung (tanpa penilaian manual atasan)
  const hasil = {};
  KJ.PERILAKU.forEach(p => {
    if (p.id === "perbaikan") return;
    const x = v[p.id];
    hasil[p.id] = x && x.s != null ? { s: klip(x.s), src: x.src } : null;
  });
  const dasar = rata(Object.values(hasil).filter(Boolean).map(x => x.s));
  let lalu = null;
  if (!tanpaTren) { const r = nilai(g, bulanLalu(ym), true); lalu = r ? r.dasar : null; }
  hasil.perbaikan = { s: lalu == null || dasar == null ? 85 : klip(85 + (dasar - lalu) * 3, 50, 100), src: lalu == null ? "Belum ada bulan lalu · Baik" : `Dibanding ${namaBulan(bulanLalu(ym))}` };
  const total = rata(Object.values(hasil).filter(Boolean).map(x => x.s));
  const poros = KJ.POROS.map((po, i) => rata(KJ.PERILAKU.filter(p => p.p === i).map(p => hasil[p.id] && hasil[p.id].s)));
  const otomatis = Object.values(hasil).filter(Boolean).length;
  return { g, ym, total, dasar, laluDasar: lalu, poros, hasil, otomatis, adaData: ks.tugas.length > 0 || !!kh };
}
export function nilai(g, ym, tanpaTren) {
  cekVersi(); const k = g.id + "|" + ym + "|" + (tanpaTren ? 1 : 0);
  if (!_cache.has(k)) _cache.set(k, hitung(g, ym, tanpaTren));
  return _cache.get(k);
}
pasangNilaiKinerja((g, ym) => nilai(g, ym));
export const predikat = v => (v == null ? null : L.predikat(v).h);
const nadaPred = p => ({ A: "green", B: "green", C: "gold", D: "red" }[p] || "blue");

// ---------- tampilan ----------
const KALIMAT = [
  "Jangan bertanya \"ini tugas siapa?\" Bertanyalah, \"apa yang bisa saya bantu agar tujuan pondok tercapai?\"",
  "Budaya kerja adalah kebiasaan nyata setiap hari, bahkan ketika tidak ada yang mengawasi.",
  "Jangan hanya mengulang pekerjaan yang sama setiap hari, belajarlah agar menghasilkan kualitas lebih baik.",
  "Jangan hanya menggugurkan kewajiban. Pastikan amanah ditunaikan dengan kualitas terbaik dan memberikan manfaat.",
  "Bekerja sebagai ibadah, bergerak sebagai tim, berkembang sebagai lembaga.",
];
function bulanPilihan() {
  const st = L.setelan(), out = []; let ym = L.today().slice(0, 7);
  for (let i = 0; i < 4; i++) { if ((st.mulaiPakai || "").slice(0, 7) > ym) break; out.push(ym); ym = bulanLalu(ym); }
  return out.length ? out : [L.today().slice(0, 7)];
}
const bolehUbah = ym => ym >= bulanLalu(L.today().slice(0, 7));

function Cincin({ v, p }) {
  const r = 34, c = 2 * Math.PI * r, isi = v == null ? 0 : (v / 100) * c;
  return html`<div class="kj-cincin" aria-label=${`Nilai ${v == null ? "belum ada" : v}`}><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r=${r} class="kj-cl" /><circle cx="40" cy="40" r=${r} class=${"kj-ci " + (p || "")} stroke-dasharray=${`${isi} ${c}`} transform="rotate(-90 40 40)" /></svg><b>${v == null ? "—" : v}</b></div>`;
}
const Bilah = ({ v }) => html`<span class="kj-bilah"><i style=${`transform:scaleX(${(v || 0) / 100})`}></i></span>`;
const Tren = ({ r }) => { if (!r || r.dasar == null || r.laluDasar == null) return html`<small class="kj-tren">Bulan pertama</small>`;
  const d = r.dasar - r.laluDasar; return html`<small class=${"kj-tren " + (d > 0 ? "naik" : d < 0 ? "turun" : "")}>${d > 0 ? `Naik ${d}` : d < 0 ? `Turun ${-d}` : "Tetap"} dari ${BLN[Number(bulanLalu(r.ym).slice(5)) - 1]}</small>`; };

function Ringkas({ r }) {
  const p = predikat(r.total);
  return html`<${Card} cls="kj-atas"><div class="kj-atas-in"><${Cincin} v=${r.total} p=${p} />
    <div><b>${namaBulan(r.ym)}${p ? ` · Predikat ${p}` : ""}</b><${Tren} r=${r} /><small class="kj-mut">Otomatis dari input di aplikasi · ${r.otomatis} dari 15 perilaku ada datanya</small></div></div>
    <div class="kj-poros">${KJ.POROS.map((po, i) => html`<div><span>${po.n}</span><${Bilah} v=${r.poros[i]} /><b>${r.poros[i] ?? "—"}</b></div>`)}</div></${Card}>`;
}
function DaftarPerilaku({ r }) {
  return html`<${Card} title="15 perilaku budaya kerja">${KJ.POROS.map((po, i) => html`<p class="kj-grp">${po.n} · ${po.k}</p>
    ${KJ.PERILAKU.filter(p => p.p === i).map(p => { const h = r.hasil[p.id];
      return html`<div class="kj-pr"><span class="kj-no">${String(p.no).padStart(2, "0")}</span><span class="kj-pt"><b>${p.n}</b><small>${h ? h.src : "Belum ada data otomatis"}</small></span>${h ? html`<span class="kj-pv"><${Bilah} v=${h.s} /><b>${h.s}</b></span>` : html`<span class="kj-pv"><small>—</small></span>`}</div>`; })}`)}</${Card}>`;
}
function Apresiasi({ sid }) {
  const l = KJ.apresiasiKe(sid).slice(0, 10); if (!l.length) return null;
  return html`<${Card} title="Apresiasi" cls="kj-apr">${l.map(a => { const d = L.staffById(a.dari), p = KJ.perilakuById(a.p);
    return html`<div class="kj-apr-i"><${Icon} n="heart" s=${18} /><div><b>Jazakallah khairan${d ? " · " + (d.pendek || d.nama) : ""}</b><small>${p ? p.n + (a.teks ? ": " : "") : ""}${a.teks || ""}</small><small class="kj-mut">${L.fmtShort(new Date(a.ts).toISOString().slice(0, 10))}</small></div></div>`; })}</${Card}>`;
}
function TabSaya({ ym }) {
  const g = asli(me().id), [siap, setSiap] = useState(false);
  useEffect(() => { setSiap(false); const h = setTimeout(() => setSiap(true), 40); return () => clearTimeout(h); }, [ym]); // layar tampil dulu, hitungan menyusul
  if (!S.ready || !siap) return html`<${Kerangka} n=${4} />`;
  const r = nilai(g, ym);
  if (!r) return html`<${Empty} t="Belum ada hari yang dihitung pada bulan ini." icon="chart" />`;
  return html`<${Ringkas} r=${r} /><${Apresiasi} sid=${g.id} /><${DaftarPerilaku} r=${r} />
    <${Card} cls="kj-acuan"><button type="button" class="kj-link" onClick=${() => nav.go("dokumen")}><${Icon} n="file" s=${20} /><span><b>Baca SOP & Budaya Kerja</b><small>Info Pondok</small></span><${Icon} n="right" s=${18} /></button></${Card}>`;
}

function LembarApresiasi({ x, onClose }) {
  const [p, setP] = useState("tim"), [teks, setTeks] = useState(""), [sibuk, setSibuk] = useState(false);
  const kirim = async () => { if (sibuk) return; setSibuk(true);
    const id = uid("kja"); const ok = await put("kinerjaApresiasi", id, { ke: x.id, dari: me().id, p, teks: teks.trim().slice(0, 200), ts: Date.now() });
    setSibuk(false); if (ok !== false) { toast(`Apresiasi terkirim ke ${x.pendek || x.nama}`); onClose(); } };
  return html`<${Sheet} open=${true} title=${`Apresiasi untuk ${x.pendek || x.nama}`} onClose=${onClose}>
    <p class="kj-mut" style="margin:0 2px 8px">Pilih perilaku yang ingin diapresiasi.</p>
    <div class="kj-chips" data-tanpa-tarik>${KJ.PERILAKU.map(q => html`<button type="button" class=${p === q.id ? "on" : ""} aria-pressed=${p === q.id} onClick=${() => setP(q.id)}>${q.n}</button>`)}</div>
    <label class="field"><span>Pesan (boleh kosong)</span><textarea class="in" rows="3" maxlength="200" placeholder="Menemani santri sakit ke klinik" value=${teks} onInput=${e => setTeks(e.target.value)}></textarea></label>
    <${Btn} onClick=${kirim} disabled=${sibuk}><${Icon} n="heart" s=${18} /> Kirim Jazakallah khairan</${Btn}></${Sheet}>`;
}

function DetailHasil({ r, onClose }) {
  const [apr, setApr] = useState(false), bisa = KJ.bisaMenilai(asli(me().id), r.g);
  if (apr) return html`<${LembarApresiasi} x=${r.g} onClose=${() => { setApr(false); onClose(); }} />`;
  return html`<${Sheet} open=${true} title=${r.g.nama} onClose=${onClose}>
    <p class="kj-mut" style="margin:-4px 2px 10px">${jabatan(r.g)} · ${namaBulan(r.ym)}</p>
    ${bisa ? html`<div class="kj-baris"><button type="button" class="kj-btn2" onClick=${() => setApr(true)}><${Icon} n="heart" s=${16} /> Beri apresiasi</button></div>` : null}
    <${Ringkas} r=${r} /><${DaftarPerilaku} r=${r} /></${Sheet}>`;
}
function TabUstadz({ ym }) {
  const st = asli(me().id), semua = KJ.lihatSemua(st) || (KJ.punya(me(), "mudir") && !me().mudirPondok && !st.mudirPondok), l = semua ? KJ.stafDinilai() : KJ.bawahan(st);
  const [det, setDet] = useState(null), [n, setN] = useState(4);
  // dihitung bertahap (2 ustadz per giliran saat HP luang) agar layar tidak tersendat
  useEffect(() => { setN(4); }, [ym]);
  useEffect(() => { if (n >= l.length) return; const f = () => setN(x => x + 2), h = window.requestIdleCallback ? requestIdleCallback(f, { timeout: 120 }) : setTimeout(f, 16);
    return () => (window.cancelIdleCallback && window.requestIdleCallback ? cancelIdleCallback(h) : clearTimeout(h)); }, [n, l.length, ym]);
  if (!S.ready) return html`<${Empty} />`;
  const urutNama = [...l].sort((a, b) => a.nama.localeCompare(b.nama)), selesai = n >= l.length;
  let rs = urutNama.map((g, i) => (i < n ? nilai(g, ym) || { g, ym, total: null } : { g, ym, total: null, tunggu: true }));
  if (selesai) rs = rs.sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
  const pondok = p => rata(rs.filter(r => L.pondokStaff(r.g).includes(p)).map(r => r.total));
  return html`${semua ? html`<div class="kj-pd">${["29", "21"].map(p => html`<div><small>Pondok ${p}</small><b>${pondok(p) ?? "—"}</b></div>`)}<div><small>Semua</small><b>${rata(rs.map(r => r.total)) ?? "—"}</b></div></div>` : null}
    ${!selesai ? html`<p class="kj-mut" style="margin:0 4px 6px">Menghitung ${Math.min(n, l.length)} dari ${l.length} ustadz…</p>` : null}
    <p class="kj-mut" style="margin:4px 4px 8px">Hanya nilai, predikat, dan tren. Isi input dan catatan tidak ditampilkan.</p>
    <div class="kj-list">${rs.map(r => { const p = predikat(r.total);
      return html`<button type="button" class="kj-row" onClick=${() => r.hasil && setDet(r)}><${Avatar} name=${r.g.nama} /><span class="kj-pt"><b>${r.g.nama}</b><small>${jabatan(r.g)}</small></span>
        <span class="kj-rv">${r.tunggu ? html`<small>Menghitung…</small>` : r.total == null ? html`<small>Belum ada data</small>` : html`<b>${r.total}</b> <${Pill} t=${p} tone=${nadaPred(p)} /><${Tren} r=${r} />`}</span></button>`; })}</div>
    ${det ? html`<${DetailHasil} r=${det} onClose=${() => setDet(null)} />` : null}`;
}

export function Kinerja({ tab: tabAwal, fokus }) {
  useApp();
  const st = asli(me().id), dinilai = !KJ.punya(st, "yayasan"), ustadzTab = KJ.lihatSemua(st) || KJ.punya(me(), "mudir") || KJ.bawahan(st).length > 0;
  const tabs = [dinilai && ["saya", "Saya"], ustadzTab && ["ustadz", "Ustadz"]].filter(Boolean);
  const [tab, setTab] = useState(tabs.some(t => t[0] === tabAwal) ? tabAwal : tabs[0][0]);
  const bl = bulanPilihan(), [ym, setYm] = useState(bl[0]);
  const [ki] = useState(() => { const x = sloganHariIni({ untuk: "staf", jenis: "budaya" }); return x ? x.t : KALIMAT[Math.floor(Date.now() / 864e5) % KALIMAT.length]; });
  return html`<div class="kj"><${SubHeader} title="Kinerja" sub="Budaya kerja & tugas jabatan">
      ${tabs.length > 1 ? html`<div class="kj-tabs"><${Seg} items=${tabs} value=${tab} onChange=${setTab} /></div>` : null}</${SubHeader}>
    <div class="wrap">
      <div class="kj-bulan" data-tanpa-tarik>${bl.map(b => html`<button type="button" class=${b === ym ? "on" : ""} aria-pressed=${b === ym} onClick=${() => setYm(b)}>${namaBulan(b)}</button>`)}</div>
      ${tab === "saya" ? html`<p class="kj-kutip">${ki}</p>` : null}
      ${tab === "saya" ? html`<${TabSaya} ym=${ym} />` : html`<${TabUstadz} ym=${ym} />`}
    </div></div>`;
}

// kartu "Tugas hari ini" (s_home): v8.31 tidak ada lagi penilaian manual → tanpa tugas kinerja
export function tugasKinerja() { return []; }
