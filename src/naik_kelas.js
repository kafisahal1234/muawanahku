// v9.7 Kenaikan kelas (Admin): semua santri dipindah sekaligus. Kelas 7 → 8, kelas 8 → 9A/9B (pindah asrama Pondok 21), kelas 9 → Data Alumni.
// Rencana disimpan di HP (mq:naik-kelas) sampai dijalankan. Penempatan sebelumnya dicatat di santriEdit/<id>.naik {ts, kelas, asrama, halaqah},
// alumni yang dibuat bertanda `naik: ts`, jadi seluruhnya bisa dibatalkan selama 30 hari.
import { useEffect, useMemo, useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, Seg, Confirm } from "./ui.js";
import { S, put, del, all, toast } from "./store.js";
import * as L from "./logic.js";
import { DATA } from "./data.js";
import { me } from "./common.js";
import { logUbah } from "./s_koreksi.js";
import { muatArsip, catatHasil, sudahDiarsip, tahunIni } from "./arsip.js";

const KUNCI = "mq:naik-kelas", HARI_BATAL = 30, LULUS = "lulus";
const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || "{}") || {}; } catch (e) { return {}; } };
const tulis = o => { try { Object.keys(o).length ? localStorage.setItem(KUNCI, JSON.stringify(o)) : localStorage.removeItem(KUNCI); } catch (e) { } };
export const tingkat = k => (String(k || "").match(/\d+/) || [""])[0];
const cocok = (aid, kls) => { const a = L.ASRAMA.find(x => x.id === aid); return !!a && a.pondok === L.pondokKelas(kls); };
// usulan awal: hanya yang pasti. Kelas 9A/9B dan asrama Pondok 21 dipilih Admin.
const usul = s => ({ "7": { kelas: "8" }, "8": { kelas: "" }, "9": { kelas: LULUS } }[tingkat(s.kelas)] || { kelas: s.kelas });
export function rencana(s, pilih) {
  const r = { asrama: s.asrama, halaqah: s.halaqah, ...usul(s), ...(pilih || {}) }, kurang = [];
  if (r.kelas === LULUS) return { ...r, kurang };
  if (!r.kelas) kurang.push("kelas"); if (r.kelas ? !cocok(r.asrama, r.kelas) : !(pilih && pilih.asrama)) kurang.push("asrama");
  if (!L.HALAQAH.some(h => h.id === r.halaqah)) kurang.push("halaqah");
  return { ...r, kurang };
}
const namaKelas = k => (k === LULUS ? "Lulus" : "Kelas " + k), nmAsrama = id => { const a = L.ASRAMA.find(x => x.id === id); return a ? a.nama : ""; }, nmHalaqah = id => { const h = L.HALAQAH.find(x => x.id === id); return h ? h.nama : ""; };
const jumlahkan = l => { const m = new Map(); l.forEach(k => m.set(k, (m.get(k) || 0) + 1)); return [...m]; };
// kenaikan terakhir yang masih bisa dibatalkan
function terakhir() {
  const l = Object.entries(S.data.santriEdit || {}).filter(([, d]) => d && d.naik && d.naik.ts), ts = Math.max(0, ...l.map(([, d]) => d.naik.ts));
  return ts && Date.now() - ts < HARI_BATAL * 864e5 ? { ts, l: l.filter(([, d]) => d.naik.ts === ts) } : null;
}

export function NaikKelas() {
  useApp();
  const [pilih, setP] = useState(baca), [tab, setTab] = useState("7"), [cek, setCek] = useState([]), [atur, setAtur] = useState(null), [tanya, setTanya] = useState(null), [proses, setProses] = useState(null);
  const simpan = o => { setP(o); tulis(o); };
  const semua = L.santriList(), rc = useMemo(() => new Map(semua.map(s => [s.id, rencana(s, pilih[s.id])])), [semua.length, pilih, S.data.santriEdit, S.data.asramaEdit, S.data.halaqahEdit]);
  const adm = me().roles.includes("admin"); useEffect(() => { if (adm) muatArsip(tahunIni()); });
  if (!adm) return html`<${SubHeader} title="Kenaikan Kelas" /><div class="wrap"><${Card}><${Empty} t="Hanya Admin yang bisa menjalankan kenaikan kelas." icon="lock" /></${Card}></div>`;
  const ambil = s => rc.get(s.id) || rencana(s, pilih[s.id]);
  const isi = semua.filter(s => tingkat(s.kelas) === tab).sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama)), belum = semua.filter(s => ambil(s).kurang.length), siap = semua.length - belum.length;
  const st = L.setelan(), lalu = terakhir(), dini = L.today() < st.genapSelesai;
  const terapkan = ubah => { const o = { ...pilih }; atur.forEach(id => (o[id] = { ...(o[id] || {}), ...ubah })); simpan(o); setAtur(null); setCek([]); };
  const jalankan = async () => {
    setTanya(null); const ts = Date.now(), lulus = String(new Date(ts + 252e5).getUTCFullYear()), gagal = []; let n = 0;
    setProses({ n, m: semua.length });
    for (const s of semua) {
      const r = ambil(s), lama = { ...((S.data.santriEdit || {})[s.id] || {}) }, naik = { ts, kelas: s.kelas || "", asrama: s.asrama || "", halaqah: s.halaqah || "" };
      let ok;
      if (r.kelas === LULUS) {
        ok = await put("alumni", "al_" + s.id, { nama: s.nama, nis: s.nis || "", lulus, kelas: s.kelas, hafalan: L.fmtJumlah(L.hafalan(s)), lanjut: "", kota: "", hp: "", catatan: "", santri: s.id, naik: ts, ts });
        if (ok) ok = await put("santriEdit", s.id, { ...lama, hapus: true, naik });
      } else ok = await put("santriEdit", s.id, { ...lama, kelas: r.kelas, asrama: r.asrama, halaqah: r.halaqah, naik });
      if (ok) await catatHasil(s.id, r.kelas === LULUS ? "Lulus" : r.kelas === s.kelas ? `Tetap di kelas ${r.kelas}` : `Naik ke kelas ${r.kelas}`);
      else gagal.push(s.nama); setProses({ n: ++n, m: semua.length });
    }
    setProses(null); logUbah("ubah", "santriEdit", "naik-kelas", `Kenaikan kelas dijalankan untuk ${n - gagal.length} santri`);
    if (gagal.length) return toast(`${gagal.length} santri belum tersimpan: ${gagal.slice(0, 3).join(", ")}. Batalkan lalu jalankan lagi.`, "err");
    simpan({}); toast("Kenaikan kelas selesai");
  };
  const batalkan = async () => {
    setTanya(null); let n = 0, gagal = 0; setProses({ n, m: lalu.l.length });
    for (const [id, d] of lalu.l) {
      const { naik, hapus, ...sisa } = d, ok = await put("santriEdit", id, { ...sisa, kelas: naik.kelas, asrama: naik.asrama, halaqah: naik.halaqah });
      if (ok && hapus) { const a = all("alumni").find(x => x.santri === id && x.naik === naik.ts); if (a) await del("alumni", a.id); }
      if (ok) await catatHasil(id, ""); else gagal++; setProses({ n: ++n, m: lalu.l.length });
    }
    setProses(null); logUbah("ubah", "santriEdit", "naik-kelas", `Kenaikan kelas dibatalkan untuk ${n - gagal} santri`);
    toast(gagal ? `${gagal} santri belum kembali. Tekan Batalkan sekali lagi.` : "Semua santri kembali ke kelas sebelumnya", gagal ? "err" : "ok");
  };
  if (proses) return html`<${SubHeader} title="Kenaikan Kelas" sub="Menyimpan, jangan tutup aplikasi" /><div class="wrap"><${Card}><div class="nk-jalan" role="status"><b>${proses.n} dari ${proses.m} santri</b><i><u style=${`transform:scaleX(${proses.m ? proses.n / proses.m : 0})`}></u></i></div></${Card}></div>`;
  const tj = jumlahkan(semua.filter(s => !ambil(s).kurang.length).map(s => ambil(s).kelas === LULUS ? "Lulus, masuk Data Alumni" : `${namaKelas(s.kelas)} ke ${namaKelas(ambil(s).kelas)}`)), semuaCek = isi.length && isi.every(s => cek.includes(s.id));
  return html`<${SubHeader} title="Kenaikan Kelas" sub=${lalu ? "Sudah dijalankan" : `${siap} dari ${semua.length} santri siap`} />
    <div class="wrap nk">
      ${lalu ? html`<${Card}><div class="nk-lalu"><div><b>Kenaikan kelas ${L.fmtTgl(L.ymd(new Date(lalu.ts)), false)}</b><small>${lalu.l.length} santri sudah dipindah. Bisa dibatalkan sampai ${L.fmtTgl(L.ymd(new Date(lalu.ts + HARI_BATAL * 864e5)), false)}.</small></div><${Btn} kind="outline" onClick=${() => setTanya("batal")}>Batalkan</${Btn}></div></${Card}>`
      : dini ? html`<p class="nk-ingat"><${Icon} n="info" s=${18} /><span>Semester genap baru selesai ${L.fmtTgl(st.genapSelesai, false)}. Pilihannya boleh disiapkan dulu, tetapi jalankan setelah rapor genap dicetak, karena rapor menulis kelas terbaru santri.</span></p>` : null}
      ${lalu || dini || sudahDiarsip() ? null : html`<p class="nk-ingat"><${Icon} n="info" s=${18} /><span>Arsip tahun ini belum disimpan. <button type="button" class="ttp-link" onClick=${() => nav.go("tutupTahun")}>Buka Tutup Tahun</button></span></p>`}
      ${lalu ? null : html`<${Seg} items=${[["7", "Kelas 7"], ["8", "Kelas 8"], ["9", "Kelas 9"]]} value=${tab} onChange=${v => { setTab(v); setCek([]); }} />
      ${isi.length ? html`<${Card}><div class="nk-kep"><label><input type="checkbox" checked=${semuaCek} onChange=${() => setCek(semuaCek ? [] : isi.map(s => s.id))} /><span>${cek.length ? `${cek.length} dipilih` : "Pilih semua"}</span></label>
          <${Btn} kind=${cek.length ? "primary" : "outline"} full=${false} disabled=${!cek.length} onClick=${() => setAtur(cek)}>Atur</${Btn}></div>
        <div class="nk-list">${isi.map(s => { const r = ambil(s); return html`<div class="nk-row" key=${s.id}>
          <label><input type="checkbox" checked=${cek.includes(s.id)} onChange=${() => setCek(c => (c.includes(s.id) ? c.filter(x => x !== s.id) : [...c, s.id]))} aria-label=${"Pilih " + s.nama} /></label>
          <button type="button" onClick=${() => setAtur([s.id])}><b>${s.nama}</b><small>${namaKelas(s.kelas)}, ${nmAsrama(s.asrama) || "tanpa asrama"}</small>
            ${r.kurang.length ? html`<em class="kr">Pilih ${r.kurang.join(" dan ")}</em>` : html`<em>${r.kelas === LULUS ? "Lulus, jadi alumni" : r.kelas === s.kelas ? `Tetap ${namaKelas(r.kelas)}` : `Ke ${namaKelas(r.kelas)}, ${nmAsrama(r.asrama)}, ${nmHalaqah(r.halaqah)}`}</em>`}</button><${Icon} n="right" s=${16} /></div>`; })}</div></${Card}>`
      : html`<${Card}><${Empty} t=${`Belum ada santri kelas ${tab}.`} icon="users" /></${Card}>`}
      <${Card} title="Ringkasan">${tj.map(([k, n]) => html`<div class="kv"><span>${k}</span><b>${n} santri</b></div>`)}${belum.length ? html`<div class="kv"><span>Belum lengkap</span><b class="nk-merah">${belum.length} santri</b></div>` : null}
        <div class="mt12"><${Btn} icon="check" disabled=${!!belum.length || !semua.length} onClick=${() => setTanya("jalan")}>Jalankan kenaikan kelas</${Btn}></div>
        ${belum.length ? html`<p class="small mt8">Lengkapi dulu semua santri di ketiga tab.</p>` : null}</${Card}>`}
    </div>
    ${atur ? html`<${Atur} l=${atur.map(id => L.santriById(id))} r=${ambil} onClose=${() => setAtur(null)} onSimpan=${terapkan} />` : null}
    <${Confirm} open=${tanya === "jalan"} title="Jalankan kenaikan kelas?" text=${`${sudahDiarsip() ? "" : "Arsip tahun ini belum disimpan. Sebaiknya simpan dulu di Tutup Tahun. "}${tj.map(([k, n]) => `${k}: ${n} santri`).join(". ")}. ${dini ? "Semester genap belum selesai: pastikan rapor sudah dicetak. " : ""}Akun wali santri yang lulus ditutup. Masih bisa dibatalkan selama ${HARI_BATAL} hari.`} yes="Jalankan" onYes=${jalankan} onNo=${() => setTanya(null)} />
    <${Confirm} open=${tanya === "batal"} danger title="Batalkan kenaikan kelas?" text=${`${lalu ? lalu.l.length : 0} santri kembali ke kelas, asrama, dan halaqah sebelumnya. Yang sudah lulus aktif lagi dan dihapus dari Data Alumni.`} yes="Batalkan kenaikan" onYes=${batalkan} onNo=${() => setTanya(null)} />`;
}
function Atur({ l, r, onClose, onSimpan }) {
  const satu = l.length === 1, r0 = r(l[0]), sama = f => { const v = r(l[0])[f]; return l.every(s => r(s)[f] === v) ? v || "" : ""; };
  const [kelas, setK] = useState(sama("kelas")), [asrama, setA] = useState(sama("asrama")), [halaqah, setH] = useState(sama("halaqah")), t = tingkat(l[0].kelas);
  const opsi = [...DATA.kelas.map(k => k.id).filter(k => Number(tingkat(k)) === Number(t) || Number(tingkat(k)) === Number(t) + 1), ...(t === "9" ? [LULUS] : [])];
  const asr = kelas && kelas !== LULUS ? L.ASRAMA.filter(a => a.pondok === L.pondokKelas(kelas)) : [], aSah = asr.some(a => a.id === asrama) ? asrama : "";
  const simpan = () => { if (!kelas) return toast("Pilih kelasnya dulu.", "err"); onSimpan(kelas === LULUS ? { kelas } : { kelas, ...(aSah ? { asrama: aSah } : {}), ...(halaqah ? { halaqah } : {}) }); };
  return html`<${Sheet} open=${true} title=${satu ? l[0].nama : `Atur ${l.length} santri`} onClose=${onClose}>
    <${Field} label="Tahun depan"><div class="nk-kls">${opsi.map(k => html`<button type="button" class=${kelas === k ? "on" : ""} aria-pressed=${kelas === k} onClick=${() => setK(k)}>${k === LULUS ? "Lulus" : tingkat(k) === t ? `Tetap di ${k}` : "Kelas " + k}</button>`)}</div></${Field}>
    ${kelas && kelas !== LULUS ? html`<${Field} label=${`Asrama (Pondok ${L.pondokKelas(kelas)})`}><select class="in" value=${aSah} onChange=${e => setA(e.target.value)}><option value="">${satu ? "Pilih asrama" : "Tidak diubah"}</option>${asr.map(a => html`<option value=${a.id}>${a.nama}</option>`)}</select></${Field}>
      <${Field} label="Halaqah"><select class="in" value=${halaqah} onChange=${e => setH(e.target.value)}><option value="">${satu ? "Pilih halaqah" : "Tidak diubah"}</option>${L.HALAQAH.map(h => { const g = L.staffById(h.guru); return html`<option value=${h.id}>${h.nama}${g ? ` · ${g.nama}` : ""}</option>`; })}</select></${Field}>` : null}
    <${Btn} icon="check" onClick=${simpan}>Simpan pilihan</${Btn}></${Sheet}>`;
}
