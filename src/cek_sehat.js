// v19.8 Cek Kesehatan Bulanan santri (permintaan pemilik: BB, TB, tekanan darah, gula darah, keluhan; IMT dihitung otomatis).
// Layar: cekSehat {aid?, bulan?, tab?} (daftar & rekap per bulan), cekSehatIsi {sid, bulan} (isian satu santri),
// KartuCekSehat (rincian santri, tab Catatan), CekSehatWali (menu Izin akun wali). Hitungan di sehat_data.js.
// Terpisah dari catatan sakit (mk_kesehatan). Catatan petugas tidak pernah tampil untuk wali. Tanpa notifikasi berisi data kesehatan.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Seg, Btn, Empty, Field, Stat } from "./ui.js";
import { all, put, toast, bedaTambal } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { Panel } from "./s_rekapmodul.js";
import * as SD from "./sehat_data.js";
import { sehatBulan } from "./rekap_pimpinan.js";

const { KOL, KELUHAN, TANDA, URUT_TANDA, URUT_KATEGORI, KATEGORI_IMT, angka, fmt1, fmtAngka, labelBulan, bulanIni, bulanGeser, akhirBulan, cekOf, idCek } = SD;
const NADA_PILL = { merah: "red", kuning: "gold", hijau: "green" }, NADA_BAR = { merah: "merah", kuning: "emas", hijau: "hijau" };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const urutNama = (a, b) => a.nama.localeCompare(b.nama);
const daftarBulan = (n = 12) => Array.from({ length: n }, (_, i) => bulanGeser(bulanIni(), -i));

const ChipTanda = ({ t, maks = 3 }) => (t && t.length ? html`<span class="ck-tl">${t.slice(0, maks).map(k => html`<span key=${k} class=${"ck-t " + TANDA[k][2]}>${TANDA[k][0]}</span>`)}${t.length > maks ? html`<span class="ck-t">+${t.length - maks}</span>` : null}</span>` : null);
export const ringkasAngka = r => [`BB ${fmtAngka(angka(r.bb))} kg`, `TB ${fmtAngka(angka(r.tb))} cm`, `IMT ${fmt1(SD.imtCek(r))}`].join(" · ");
const teksKeluhan = r => [...(r.keluhan || []).filter(k => k !== "lain").map(SD.namaKeluhan), (r.keluhan || []).includes("lain") && (r.keluhanLain || "Lainnya")].filter(Boolean).join(", ");
const teksKategori = k => (k && k.kode ? k.label : (k && k.alasan) || "kategori belum bisa dihitung");

// ---------------- v19.9 rekap untuk Mudir & Yayasan (angka saja, tanpa nama santri) ----------------
// Pengguna: "Yayasan dan Mudir hanya menerima rekapan. Yang punya data detail ada di Wadir2." Angka dari mk_rekapPimpinan (rekap_pimpinan.js).
export const rekapPimpinan = st => !!st && (st.roles || []).some(r => r === "mudir" || r === "yayasan");
const pondokPimpinan = st => ((st.roles || []).includes("mudir") && !(st.roles || []).includes("yayasan") && (L.mudirPondok(st) || []).length ? L.mudirPondok(st) : null);
function RekapSehatPimpinan({ st, b0 }) {
  const [b, setB] = useState(b0 || bulanIni()), pd = pondokPimpinan(st), daftarP = pd || [...new Set(L.santriList().map(s => L.pondokOfSantri(s)).filter(Boolean))].sort();
  const per = daftarP.map(p => ({ p, r: sehatBulan([p], b) })), t = sehatBulan(daftarP, b);
  const tanda = URUT_TANDA.filter(k => t.tanda[k]).map(k => ({ k, n: t.tanda[k] })), kat = URUT_KATEGORI.filter(k => t.kat[k]).map(k => ({ k, n: t.kat[k] }));
  return html`<${SubHeader} title="Cek Kesehatan Bulanan" sub=${`${labelBulan(b)} · ${pd && pd.length === 1 ? "Pondok " + pd[0] : "Semua pondok"} · rekap`} />
    <div class="wrap cs ck">
      <${Field} label="Bulan"><select class="in" value=${b} onChange=${e => setB(e.target.value)}>${daftarBulan().map(x => html`<option value=${x}>${labelBulan(x)}</option>`)}</select></${Field}>
      ${!t.ada ? html`<${Card}><${Empty} t=${`Belum ada rekap cek kesehatan ${labelBulan(b)}.`} icon="heart" /></${Card}>` : html`
      <${Card}><div class="stats"><${Stat} label="Sudah dicek" value=${`${pct(t.dicek, t.total) ?? 0}%`} sub=${`${t.dicek} dari ${t.total} santri`} />
        <${Stat} label="Perlu diperiksa" value=${t.merah} sub="santri, tanda merah" tone=${t.merah ? "red" : ""} /><${Stat} label="Perlu dicek ulang" value=${t.kuning} sub="santri" tone=${t.kuning ? "gold" : ""} /></div></${Card}>
      ${per.length > 1 ? html`<${Card} title="Per pondok"><div>${per.map(x => html`<div class="kv" key=${x.p}><span>Pondok ${x.p}</span><b>${x.r.ada ? `${x.r.dicek} dari ${x.r.total} dicek${x.r.merah ? ` · ${x.r.merah} perlu diperiksa` : ""}` : "Belum ada rekap"}</b></div>`)}</div></${Card}>` : null}
      ${tanda.length ? html`<${Card} title="Tanda yang muncul"><div>${tanda.map(x => html`<div class="kv" key=${x.k}><span>${TANDA[x.k][1]}</span><b>${x.n} santri</b></div>`)}</div></${Card}>` : null}
      ${kat.length ? html`<${Card} title="Kategori IMT menurut umur"><div>${kat.map(x => html`<div class="kv" key=${x.k}><span>${KATEGORI_IMT[x.k][0]}</span><b>${x.n} santri</b></div>`)}</div></${Card}>` : null}`}
      <p class="cs-ket">Ini rekap angka. Nama santri dan hasil pemeriksaannya dipegang Wadir Kesantrian, wali asrama, dan Petugas Kesehatan. ${SD.CATATAN_TANDA}</p></div>`;
}

// ---------------- daftar & rekap bulanan ----------------
export function CekSehat({ aid: a0, bulan: b0, tab: t0 }) {
  useApp();
  const st = me(), semua = SD.santriLingkupSehat(st);
  const asr = [...new Set(semua.map(s => s.asrama))].map(id => L.asramaAman(id)).sort((x, y) => String(x.pondok).localeCompare(String(y.pondok)) || x.nama.localeCompare(y.nama));
  const [aid, setAid] = useState(a0 && asr.some(a => a.id === a0) ? a0 : asr.length === 1 ? asr[0].id : "all");
  const [b, setB] = useState(b0 || bulanIni()), [tab, setTab] = useState(t0 || "daftar"), [saring, setSaring] = useState("semua");
  if (!SD.bolehLihatSehat(st)) return rekapPimpinan(st) ? html`<${RekapSehatPimpinan} st=${st} b0=${b0} />` : html`<${SubHeader} title="Cek Kesehatan Bulanan" /><div class="wrap"><${Card}><${Empty} t="Akun ini tidak memegang cek kesehatan santri." icon="heart" /></${Card}></div>`;
  const list = semua.filter(s => aid === "all" || s.asrama === aid).sort(urutNama), rk = SD.rekapBulan(list, b);
  const namaA = aid === "all" ? (asr.length > 1 ? "Semua asrama" : "Belum ada santri") : "Asrama " + L.asramaAman(aid).nama;
  return html`<${SubHeader} title="Cek Kesehatan Bulanan" sub=${`${labelBulan(b)} · ${namaA}`}>
      <${Seg} items=${[["daftar", "Daftar santri"], ["rekap", "Rekap"]]} value=${tab} onChange=${setTab} /></${SubHeader}>
    <div class="wrap cs ck">
      <div class="ck-pil">
        <${Field} label="Bulan"><select class="in" value=${b} onChange=${e => setB(e.target.value)}>${daftarBulan().map(x => html`<option value=${x}>${labelBulan(x)}</option>`)}</select></${Field}>
        ${asr.length > 1 ? html`<${Field} label="Asrama"><select class="in" value=${aid} onChange=${e => setAid(e.target.value)}><option value="all">Semua asrama</option>${asr.map(a => html`<option value=${a.id}>${a.nama}${a.pondok ? " · Pondok " + a.pondok : ""}</option>`)}</select></${Field}>` : null}
      </div>
      ${tab === "rekap" ? html`<${RekapSehat} list=${list} rk=${rk} aid=${aid} asr=${asr} />` : html`<${DaftarSehat} rk=${rk} b=${b} saring=${saring} setSaring=${setSaring} st=${st} />`}
      <p class="cs-ket">${SD.CATATAN_TANDA}${SD.tabelSiap() ? " Kategori IMT dibaca menurut umur dan jenis kelamin (acuan WHO 2007)." : " Kategori IMT menurut umur belum aktif karena tabel acuan WHO belum dipasang; angka IMT tetap tampil."}</p></div>`;
}

function DaftarSehat({ rk, b, saring, setSaring, st }) {
  const lewat = b < bulanIni();
  const l = saring === "belum" ? rk.belum : saring === "tanda" ? rk.ditandai : rk.baris;
  return html`<${Card}><div class="stats"><${Stat} label="Sudah dicek" value=${`${rk.dicek.length}/${rk.total}`} sub="santri" />
      <${Stat} label="Perlu perhatian" value=${rk.ditandai.length} sub="santri" tone=${rk.ditandai.some(x => x.nada === "merah") ? "red" : rk.ditandai.length ? "gold" : ""} />
      <${Stat} label=${lewat ? "Tidak dicek" : "Belum dicek"} value=${rk.belum.length} sub="santri" tone=${lewat && rk.belum.length ? "gold" : ""} /></div></${Card}>
    <${Seg} small items=${[["semua", "Semua"], ["belum", `${lewat ? "Tidak" : "Belum"} dicek (${rk.belum.length})`], ["tanda", `Perlu perhatian (${rk.ditandai.length})`]]} value=${saring} onChange=${setSaring} />
    <${Card}>${l.length ? html`<div class="list">${l.slice(0, 200).map(x => html`<button type="button" key=${x.s.id} class="row cs-br" onClick=${() => nav.go("cekSehatIsi", { sid: x.s.id, bulan: b })}>
        <span class="row-t"><b>${x.s.nama}</b><small>Kelas ${x.s.kelas || "—"} · ${L.asramaAman(x.s.asrama).nama}</small>
          ${x.r ? html`<small>${ringkasAngka(x.r)}</small>` : null}<${ChipTanda} t=${x.t} /></span>
        <span class=${"cs-tanda " + (x.r ? (x.nada === "merah" ? "sakit" : x.nada ? "emas" : "baik") : "")}>${x.r ? (x.nada ? "Perlu perhatian" : "Sudah dicek") : lewat ? "Tidak dicek" : "Belum dicek"}${x.r ? html`<i>${L.fmtShort(x.r.tanggal)}</i>` : SD.bolehIsiSehat(st, x.s) && !lewat ? html`<i>Ketuk untuk mengisi</i>` : null}</span></button>`)}</div>`
      : html`<${Empty} t=${saring === "belum" ? "Semua santri sudah dicek." : saring === "tanda" ? "Tidak ada santri yang perlu perhatian." : "Belum ada santri."} icon="check" />`}</${Card}>`;
}

// rekap mengikuti gaya Rekap pondok: tanpa tautan ke halaman lain (isi/ubah lewat tab Daftar santri)
function RekapSehat({ list, rk, aid, asr }) {
  const lalu = SD.rekapBulan(list, bulanGeser(rk.b, -1)), pDicek = pct(rk.dicek.length, rk.total), pLalu = pct(lalu.dicek.length, lalu.total);
  const banding = (n, m, sat = "") => (m == null ? "" : n === m ? `sama dengan bulan lalu` : `bulan lalu ${m}${sat}`);
  const perA = aid === "all" && asr.length > 1 ? asr.map(a => { const ids = list.filter(s => s.asrama === a.id), n = ids.filter(s => cekOf(s.id, rk.b)).length; return { nama: a.nama, sub: `${n} dari ${ids.length} santri`, nilai: pct(n, ids.length), v: `${pct(n, ids.length) ?? 0}%`, pct: true }; }) : null;
  const rowsTanda = URUT_TANDA.filter(k => rk.perTanda[k].length || lalu.perTanda[k].length).map(k => ({ nama: TANDA[k][1], sub: banding(rk.perTanda[k].length, lalu.perTanda[k].length, " santri"), nilai: rk.perTanda[k].length, v: `${rk.perTanda[k].length} santri`, nada: NADA_BAR[TANDA[k][2]] }));
  const rowsKat = [...URUT_KATEGORI.map(k => ({ nama: KATEGORI_IMT[k][0], nilai: rk.kategori[k], v: `${rk.kategori[k]} santri`, nada: NADA_BAR[KATEGORI_IMT[k][1]], sub: banding(rk.kategori[k], lalu.kategori[k], " santri") })),
    ...(rk.kategori.tak ? [{ nama: "Kategori belum bisa dihitung", sub: SD.tabelSiap() ? "Tanggal lahir belum diisi atau umur di luar tabel" : "Tabel acuan WHO belum dipasang", nilai: rk.kategori.tak, v: `${rk.kategori.tak} santri`, nada: "mut" }] : [])];
  const merah = rk.ditandai.filter(x => x.nada === "merah").length;
  if (!rk.total) return html`<${Card}><${Empty} t="Belum ada santri." icon="users" /></${Card}>`;
  return html`<${Card}><div class="stats"><${Stat} label="Sudah dicek" value=${pDicek == null ? "—" : pDicek + "%"} sub=${pLalu == null ? `${rk.dicek.length} santri` : `bulan lalu ${pLalu}%`} />
      <${Stat} label="Perlu perhatian" value=${rk.ditandai.length} sub=${`bulan lalu ${lalu.ditandai.length}`} tone=${rk.ditandai.length ? "gold" : ""} />
      <${Stat} label="Perlu diperiksa" value=${merah} sub="tanda merah" tone=${merah ? "red" : ""} /></div></${Card}>
    <${Panel} ic="checksq" warna="hijau" judul="Santri yang sudah dicek" besar=${pDicek == null ? null : pDicek + "%"} besarNada=${pDicek >= 90 ? "hijau" : pDicek >= 60 ? "emas" : "merah"} ket=${`${rk.dicek.length} dari ${rk.total} santri · ${pLalu == null ? "bulan lalu belum ada data" : "bulan lalu " + pLalu + "%"}`} rows=${perA} persen=${true} />
    <${Panel} ic="alert" warna="emas" judul="Tanda yang perlu diperhatikan" besar=${rk.dicek.length ? `${rk.ditandai.length} santri` : null} ket=${`Bulan lalu ${lalu.ditandai.length} santri · satu santri bisa punya lebih dari satu tanda`} rows=${rowsTanda} kosongT=${rk.dicek.length ? "Alhamdulillah, tidak ada tanda bulan ini." : "Belum ada yang dicek bulan ini."} />
    <${Panel} ic="chart" warna="biru" judul="Kategori IMT menurut umur" besar=${rk.dicek.length ? `${rk.kategori.normal} normal` : null} ket=${SD.tabelSiap() ? "Acuan WHO 2007 untuk umur 5–19 tahun" : "Tabel acuan WHO belum dipasang, kategori belum dihitung"} rows=${rk.dicek.length ? rowsKat : []} kosongT="Belum ada yang dicek bulan ini." />
    <${Card} title="Santri yang perlu diperhatikan" right=${html`<small>${rk.ditandai.length} santri</small>`}>${rk.ditandai.length ? html`<div class="list">${rk.ditandai.map(x => html`<div key=${x.s.id} class="row cs-br">
        <span class="row-t"><b>${x.s.nama}</b><small>Kelas ${x.s.kelas || "—"} · ${L.asramaAman(x.s.asrama).nama}</small><small>${x.t.map(k => TANDA[k][1]).join(" · ")}</small></span>
        <span class=${"cs-tanda " + (x.nada === "merah" ? "sakit" : "emas")}>${x.nada === "merah" ? "Perlu diperiksa" : "Dicek ulang"}</span></div>`)}</div>` : html`<${Empty} t="Tidak ada santri yang perlu diperhatikan." icon="check" />`}</${Card}>
    ${rk.belum.length ? html`<${Card} title=${rk.b < bulanIni() ? "Tidak dicek bulan ini" : "Belum dicek"} right=${html`<small>${rk.belum.length} santri</small>`}><p class="ck-nama">${rk.belum.slice(0, 60).map(x => x.s.nama).join(", ")}${rk.belum.length > 60 ? `, dan ${rk.belum.length - 60} lainnya` : ""}</p></${Card}>` : null}`;
}

// ---------------- isian satu santri ----------------
const BATAS = { bb: [10, 200, "Berat badan"], tb: [80, 230, "Tinggi badan"], tdSis: [50, 260, "Sistolik"], tdDia: [30, 160, "Diastolik"], gds: [20, 700, "Gula darah"] };
const keTeks = v => (v == null || v === "" ? "" : String(v).replace(".", ","));
export function CekSehatIsi({ sid, bulan }) {
  useApp();
  const b = /^\d{4}-\d{2}$/.test(bulan || "") ? bulan : bulanIni(), st = me(), s = L.santriById(sid);
  if (!s || !SD.santriLingkupSehat(st).some(x => x.id === sid)) return html`<${SubHeader} title="Cek Kesehatan" /><div class="wrap"><${Card}><${Empty} t="Santri ini tidak ada di lingkup akun Anda." icon="users" /></${Card}></div>`;
  return html`<${FormCek} key=${sid + b} s=${s} b=${b} st=${st} />`;
}
function FormCek({ s, b, st }) {
  const r0 = cekOf(s.id, b), lalu = cekOf(s.id, bulanGeser(b, -1)), boleh = SD.bolehIsiSehat(st, s) && b <= bulanIni();
  const [f, setF] = useState(() => ({ tanggal: (r0 && r0.tanggal) || (b === bulanIni() ? L.today() : akhirBulan(b)), bb: keTeks(r0 && r0.bb), tb: keTeks(r0 && r0.tb), tdSis: keTeks(r0 && r0.tdSis), tdDia: keTeks(r0 && r0.tdDia),
    gds: keTeks(r0 && r0.gds), gdsJenis: (r0 && r0.gdsJenis) || "sewaktu", keluhan: (r0 && r0.keluhan) || [], keluhanLain: (r0 && r0.keluhanLain) || "", catatan: (r0 && r0.catatan) || "" }));
  const [sibuk, setSibuk] = useState(false), set = (k, v) => setF(o => ({ ...o, [k]: v }));
  const togK = k => set("keluhan", f.keluhan.includes(k) ? f.keluhan.filter(x => x !== k) : [...f.keluhan, k]);
  const draf = { santri: s.id, bulan: b, tanggal: f.tanggal, bb: angka(f.bb), tb: angka(f.tb), tdSis: angka(f.tdSis), tdDia: angka(f.tdDia), gds: angka(f.gds), gdsJenis: f.gdsJenis, keluhan: f.keluhan, keluhanLain: f.keluhanLain };
  const imt = SD.imtDari(draf.bb, draf.tb), kat = SD.kategoriImt(imt, s, f.tanggal || akhirBulan(b)), tanda = SD.hitungTanda(draf, lalu, s);
  const ket = (k, sat) => (lalu && angka(lalu[k]) != null ? `Bulan lalu: ${fmtAngka(angka(lalu[k]))} ${sat}` : null);
  const minT = b + "-01", maxT = [akhirBulan(b), L.today()].sort()[0];
  const urutA = L.santriAsrama(s.asrama).filter(x => SD.bolehIsiSehat(st, x)).sort(urutNama), berikut = urutA.find(x => x.nama.localeCompare(s.nama) > 0 && !cekOf(x.id, b) && x.id !== s.id) || urutA.find(x => !cekOf(x.id, b) && x.id !== s.id);

  const simpan = async lanjut => {
    if (!f.tanggal || f.tanggal < minT || f.tanggal > maxT) return toast(`Tanggal cek harus di bulan ${labelBulan(b)} dan tidak lewat hari ini.`, "err");
    if (draf.bb == null || draf.tb == null) return toast("Berat badan dan tinggi badan wajib diisi.", "err");
    for (const [k, [lo, hi, nama]] of Object.entries(BATAS)) { const v = draf[k]; if (v != null && (v < lo || v > hi)) return toast(`${nama} ${fmtAngka(v)} tidak wajar. Periksa lagi angkanya.`, "err"); }
    if ((draf.tdSis == null) !== (draf.tdDia == null)) return toast("Tekanan darah perlu dua angka: sistolik dan diastolik.", "err");
    if (draf.tdSis != null && draf.tdDia >= draf.tdSis) return toast("Angka diastolik (bawah) harus lebih kecil dari sistolik (atas).", "err");
    const isi = { santri: s.id, bulan: b, tanggal: f.tanggal, asrama: s.asrama || "", pondok: L.pondokOfSantri(s), bb: draf.bb, tb: draf.tb, gdsJenis: draf.gds != null ? f.gdsJenis : undefined,
      tdSis: draf.tdSis ?? undefined, tdDia: draf.tdDia ?? undefined, gds: draf.gds ?? undefined, keluhan: f.keluhan.filter(k => KELUHAN.some(x => x[0] === k)),
      keluhanLain: f.keluhan.includes("lain") ? f.keluhanLain.trim().slice(0, 120) || undefined : undefined, catatan: f.catatan.trim().slice(0, 200) || undefined, tanda };
    Object.keys(isi).forEach(k => isi[k] === undefined && delete isi[k]);
    const id = idCek(s.id, b); let ok;
    setSibuk(true);
    try {
      if (r0) { const { id: _, ...asal } = r0, baru = { ...isi, oleh: r0.oleh, ts: r0.ts }; if (asal.diubah) baru.diubah = asal.diubah;
        const t = bedaTambal(asal, baru); ok = !Object.keys(t).length || (await put(KOL, id, { ...t, diubah: { oleh: st.id, ts: L.kini() } }, { gabung: true })); }
      else ok = await put(KOL, id, { ...isi, oleh: st.id, ts: L.kini() }, { gabung: true });
      // tanda bulan berikutnya ikut dihitung ulang (berat turun & keluhan berulang membandingkan bulan ini)
      const nb = cekOf(s.id, bulanGeser(b, 1));
      if (ok && nb) { const t2 = SD.hitungTanda(nb, { ...isi }, s); if (JSON.stringify(t2) !== JSON.stringify(nb.tanda || [])) await put(KOL, nb.id, { tanda: t2 }, { gabung: true }); }
    } finally { setSibuk(false); }
    if (!ok) return;
    toast(`Cek kesehatan ${s.panggilan || s.nama.split(" ")[0]} tersimpan`);
    if (lanjut && berikut) nav.replace("cekSehatIsi", { sid: berikut.id, bulan: b }); else nav.back();
  };

  const hasil = html`<div class=${"ck-imt " + (SD.nadaTanda(tanda) || "hijau")}><div><small>IMT</small><b>${fmt1(imt)}</b></div><div><small>Kategori menurut umur</small><b>${teksKategori(kat)}</b></div></div>
    ${tanda.length ? html`<ul class="ck-tanda">${tanda.map(k => html`<li key=${k} class=${TANDA[k][2]}><${Icon} n="alert" s=${16} /><span>${TANDA[k][1]}</span></li>`)}</ul>` : draf.bb != null ? html`<p class="ck-aman"><${Icon} n="check" s=${16} /> Tidak ada tanda yang perlu diperhatikan.</p>` : null}`;
  const sub = `${labelBulan(b)} · Kelas ${s.kelas || "—"} · ${L.asramaAman(s.asrama).nama}`;
  if (!boleh) return html`<${SubHeader} title=${s.nama} sub=${sub} /><div class="wrap cs ck">
    ${r0 ? html`<${Card} title="Hasil cek"><${HasilCek} r=${r0} s=${s} staf=${true} /></${Card}>` : html`<${Card}><${Empty} t="Belum dicek bulan ini." icon="heart" /></${Card}>`}
    <p class="cs-ket">${b > bulanIni() ? "Bulan ini belum tiba." : "Akun ini hanya bisa melihat hasil cek santri ini."} ${SD.CATATAN_TANDA}</p></div>`;
  return html`<${SubHeader} title=${s.nama} sub=${sub} /><div class="wrap cs ck">
    <${Card} title=${r0 ? "Ubah hasil cek" : "Hasil cek bulan ini"}>
      <${Field} label="Tanggal cek"><input type="date" class="in" min=${minT} max=${maxT} value=${f.tanggal} onInput=${e => set("tanggal", e.target.value)} /></${Field}>
      <div class="ck-dua"><${Field} label="Berat badan (kg)" hint=${ket("bb", "kg")}><input class="in" inputmode="decimal" autocomplete="off" placeholder="Misal 42,5" value=${f.bb} onInput=${e => set("bb", e.target.value)} /></${Field}>
        <${Field} label="Tinggi badan (cm)" hint=${ket("tb", "cm")}><input class="in" inputmode="decimal" autocomplete="off" placeholder="Misal 150" value=${f.tb} onInput=${e => set("tb", e.target.value)} /></${Field}></div>
      ${hasil}
      <div class="field"><span>Tekanan darah (mmHg)</span><div class="ck-td"><input class="in" inputmode="numeric" autocomplete="off" aria-label="Sistolik" placeholder="Atas, misal 110" value=${f.tdSis} onInput=${e => set("tdSis", e.target.value)} /><b>/</b><input class="in" inputmode="numeric" autocomplete="off" aria-label="Diastolik" placeholder="Bawah, misal 70" value=${f.tdDia} onInput=${e => set("tdDia", e.target.value)} /></div>
        ${lalu && SD.teksTensi(lalu) !== "—" ? html`<small>Bulan lalu: ${SD.teksTensi(lalu)}</small>` : html`<small>Boleh dikosongkan bila tidak diukur</small>`}</div>
      <div class="field"><span>Gula darah (mg/dL)</span><input class="in" inputmode="decimal" autocomplete="off" placeholder="Boleh dikosongkan" value=${f.gds} onInput=${e => set("gds", e.target.value)} />
        <div class="mt8"><${Seg} small items=${[["sewaktu", "Sewaktu"], ["puasa", "Puasa"]]} value=${f.gdsJenis} onChange=${v => set("gdsJenis", v)} /></div>
        ${lalu && SD.teksGula(lalu) !== "—" ? html`<small>Bulan lalu: ${SD.teksGula(lalu)}</small>` : null}</div>
      <div class="field"><span>Keluhan</span><div class="chips">${KELUHAN.map(([k, t]) => html`<button type="button" key=${k} class=${"pill " + (f.keluhan.includes(k) ? "green" : "muted")} aria-pressed=${f.keluhan.includes(k)} onClick=${() => togK(k)}>${f.keluhan.includes(k) ? "✓ " : ""}${t}</button>`)}</div>
        ${lalu && (lalu.keluhan || []).length ? html`<small>Bulan lalu: ${teksKeluhan(lalu)}</small>` : html`<small>Kosongkan bila tidak ada keluhan</small>`}</div>
      ${f.keluhan.includes("lain") ? html`<${Field} label="Keluhan lainnya"><input class="in" maxlength="120" value=${f.keluhanLain} placeholder="Tulis singkat" onInput=${e => set("keluhanLain", e.target.value)} /></${Field}>` : null}
      <${Field} label="Catatan petugas" hint="Hanya untuk ustadz dan petugas, tidak tampil untuk wali"><textarea class="in" rows="2" maxlength="200" value=${f.catatan} placeholder="Boleh dikosongkan" onInput=${e => set("catatan", e.target.value)}></textarea></${Field}>
      <${Btn} icon="check" disabled=${sibuk} onClick=${() => simpan(false)}>Simpan</${Btn}>
      ${berikut ? html`<div class="mt8"><${Btn} kind="ghost" disabled=${sibuk} onClick=${() => simpan(true)}>Simpan, lanjut ${berikut.panggilan || berikut.nama.split(" ")[0]}</${Btn}></div>` : null}</${Card}>
    <p class="cs-ket">${SD.CATATAN_TANDA} Tekanan darah dan gula darah sebaiknya diukur ulang sebelum disimpulkan.</p></div>`;
}

// ringkasan hasil satu bulan (staf: dengan keluhan & catatan)
function HasilCek({ r, s, staf }) {
  const t = SD.tandaCek(r), k = SD.kategoriCek(r, s);
  return html`<div class="ck-hasil"><div><small>Berat badan</small><b>${fmtAngka(angka(r.bb))} kg</b></div><div><small>Tinggi badan</small><b>${fmtAngka(angka(r.tb))} cm</b></div>
      <div><small>IMT</small><b>${fmt1(SD.imtCek(r))}</b><small>${teksKategori(k)}</small></div><div><small>Tekanan darah</small><b>${SD.teksTensi(r)}</b></div>
      <div><small>Gula darah</small><b>${SD.teksGula(r)}</b></div><div><small>Dicek</small><b>${L.fmtShort(r.tanggal)}</b></div></div>
    ${staf && (r.keluhan || []).length ? html`<p class="ck-baris"><b>Keluhan:</b> ${teksKeluhan(r)}</p>` : null}
    ${staf && r.catatan ? html`<p class="ck-baris"><b>Catatan:</b> ${r.catatan}</p>` : null}
    ${t.length ? html`<ul class="ck-tanda">${t.map(x => html`<li key=${x} class=${TANDA[x][2]}><${Icon} n="alert" s=${16} /><span>${TANDA[x][1]}</span></li>`)}</ul>` : null}`;
}

// garis kecil 12 bulan (BB atau TB); bulan tanpa data dilewati
function Garis({ titik, sat }) {
  const ada = titik.filter(x => x.v != null); if (ada.length < 2) return null;
  const W = 240, H = 44, lo = Math.min(...ada.map(x => x.v)), hi = Math.max(...ada.map(x => x.v)), r = hi - lo || 1;
  const xy = (x, i) => [6 + (i * (W - 12)) / (titik.length - 1), H - 6 - ((x.v - lo) / r) * (H - 12)];
  const pts = titik.map((x, i) => (x.v == null ? null : xy(x, i))).filter(Boolean);
  return html`<svg class="ck-garis" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${`Perubahan ${ada.length} bulan: ${fmtAngka(ada[0].v)} sampai ${fmtAngka(ada[ada.length - 1].v)} ${sat}`}>
    <polyline points=${pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ")} fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
    ${pts.map((p, i) => html`<circle key=${i} cx=${p[0].toFixed(1)} cy=${p[1].toFixed(1)} r=${i === pts.length - 1 ? 3.2 : 2.2} fill="currentColor" />`)}</svg>`;
}

// ---------------- rincian santri (staf, tab Catatan) ----------------
export function KartuCekSehat({ s }) {
  const st = me(); if (!st || !SD.bolehLihatSehat(st) || !SD.santriLingkupSehat(st).some(x => x.id === s.id)) return null;
  const l = all(KOL).filter(r => r.santri === s.id && r.bulan).sort((a, b) => b.bulan.localeCompare(a.bulan)), r = l[0], bi = bulanIni(), boleh = SD.bolehIsiSehat(st, s);
  if (!r && !boleh) return null;
  const bln = Array.from({ length: 12 }, (_, i) => bulanGeser(bi, i - 11)), peta = new Map(l.map(x => [x.bulan, x]));
  const titik = k => bln.map(m => ({ m, v: peta.has(m) ? angka(peta.get(m)[k]) : null }));
  return html`<${Card} title="Cek kesehatan bulanan" cls="cs ck" right=${r ? html`<small>${labelBulan(r.bulan)}</small>` : null}>
    ${r ? html`<${HasilCek} r=${r} s=${s} staf=${true} />
      ${l.length > 1 ? html`<div class="ck-tren"><div><small>Berat badan, 12 bulan</small><${Garis} titik=${titik("bb")} sat="kg" /></div><div><small>Tinggi badan, 12 bulan</small><${Garis} titik=${titik("tb")} sat="cm" /></div></div>` : null}`
      : html`<p class="ck-baris">Belum pernah dicek.</p>`}
    ${boleh ? html`<div class="mt8"><${Btn} kind="ghost" icon=${cekOf(s.id, bi) ? "edit" : "plus"} onClick=${() => nav.go("cekSehatIsi", { sid: s.id, bulan: bi })}>${cekOf(s.id, bi) ? "Ubah cek bulan ini" : "Isi cek bulan ini"}</${Btn}></div>` : null}</${Card}>`;
}

// ---------------- akun wali (menu Izin) ----------------
export function CekSehatWali({ s }) {
  const bi = bulanIni(), l = all(KOL).filter(r => r.santri === s.id && r.bulan && r.bulan <= bi).sort((a, b) => b.bulan.localeCompare(a.bulan)), r = l[0];
  if (!r) return null;
  const t = SD.tandaCek(r), nada = SD.nadaTanda(t), k = SD.kategoriCek(r, s), kini = r.bulan === bi;
  const saran = nada === "merah" ? ["merah", "Perlu diperiksa tenaga kesehatan", "Ada hasil yang sebaiknya diperiksa lebih lanjut oleh dokter atau puskesmas. Silakan berbincang dengan wali asrama ananda."]
    : nada ? ["emas", "Perlu dicek ulang", "Ada hasil yang akan dicek ulang pada pemeriksaan berikutnya."] : ["hijau", "Alhamdulillah, dalam batas wajar", "Tidak ada hasil yang perlu diperhatikan."];
  return html`<section class="wl-card cs ck-wl"><header class="wl-h"><div><small>${kini ? "Cek kesehatan bulan ini" : "Cek kesehatan terakhir"}</small><b>${labelBulan(r.bulan)}</b></div></header>
    <div class="ck-hasil"><div><small>Berat badan</small><b>${fmtAngka(angka(r.bb))} kg</b></div><div><small>Tinggi badan</small><b>${fmtAngka(angka(r.tb))} cm</b></div>
      <div><small>IMT</small><b>${fmt1(SD.imtCek(r))}</b>${k.kode ? html`<small>${k.label} untuk umurnya</small>` : null}</div><div><small>Tekanan darah</small><b>${SD.teksTensi(r)}</b></div>
      <div><small>Gula darah</small><b>${SD.teksGula(r)}</b></div><div><small>Tanggal cek</small><b>${L.fmtShort(r.tanggal)}</b></div></div>
    <div class="wl-row"><span class=${"wl-ic " + saran[0]}><${Icon} n=${nada ? "alert" : "check"} s=${18} /></span><span class="wl-kt"><b>${saran[1]}</b><small>${saran[2]}</small></span></div>
    <p class="ck-kaki">Hasil ini pemeriksaan sederhana di pondok, bukan diagnosis dokter.</p></section>`;
}
