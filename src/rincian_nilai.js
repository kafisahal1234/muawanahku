// v25.3 "dari mana angka ini?" (permintaan pengguna 31 Des 2026): nilai kehadiran dan Mutaba'ah bisa diketuk, lalu tampil isinya: 40 hadir, 3 terlambat, 2 izin, 1 sakit
// (tidak dihitung), beserta bobot dan cara membaginya. Tidak ada hitungan baru di sini: semua angka dari L.kehadiranHalaqah, L.kehadiranKelas, dan L.mutPersen.
//   bukaRincian({ j: "halaqah" | "kelas" | "mut" | ["halaqah", "kelas"], sid } | { j, list: [santri], pd? }, rg, mapel?)   mapel = id, larik id, { <santri>: larik id }, atau kosong (semua)
// Wali hanya ananda sendiri. Yayasan: jumlah saja, tanpa nama santri.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet } from "./ui.js";
import * as L from "./logic.js";

const JUDUL = { halaqah: "Kehadiran halaqah", kelas: "Kehadiran kelas", mut: "Mutaba'ah" }, SAT = { halaqah: "halaqah", kelas: "pertemuan" };
const NAMA = { H: "Hadir", T: "Terlambat", I: "Izin", S: "Sakit", A: "Alpa" }, WARNA = { H: "hijau", T: "ungu", I: "emas", S: "biru", A: "merah" };
const JML = ["H", "T", "I", "S", "A", "tot", "bagi", "dapat", "lama", "sesi", "kosong"];
const rata = xs => { const v = xs.filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
const jumlah = l => Object.fromEntries(JML.map(k => [k, l.reduce((n, x) => n + (x[k] || 0), 0)]));
const satu = (j, sid, rg, mapel) => { if (j === "halaqah") return L.kehadiranHalaqah(sid, rg); if (j === "mut") return L.mutPersen(sid, rg); if (mapel && typeof mapel === "object" && !Array.isArray(mapel)) mapel = mapel[sid] || [];
  if (!Array.isArray(mapel)) return L.kehadiranKelas(sid, mapel || null, rg);
  const l = mapel.map(m => L.kehadiranKelas(sid, m, rg)); return { ...jumlah(l), pct: L.pctGabung(l, rg) }; };
const mulai = () => L.fmtTgl(L.ABSEN_MULAI, false), ribu = n => (Math.round(n * 100) / 100).toLocaleString("id-ID");

// isi lembar: { nilai, baris: [[nama, jumlah, keterangan, warna]], cara: [kalimat] }
export function isiHadir(k, sat) {
  const lama = k.lama && k.lama === k.tot, campur = k.lama && !lama, B = s => (lama ? (s === "H" || s === "T" ? 1 : 0) : L.BOBOT_ABSEN[s]);
  const baris = ["H", "T", "I", "S", "A"].filter(s => s === "H" || k[s]).map(s => [NAMA[s], k[s], campur ? "" : B(s) == null ? "tidak dihitung" : `nilai ${Math.round(B(s) * 100)}`, WARNA[s]]);
  if (k.kosong) baris.push(["Belum diabsen", k.kosong, "tidak dihitung", "mut"]);
  const cara = !k.tot ? [`Belum ada ${sat} yang diabsen.`] : k.bagi === 0 ? [`Semua ${sat} yang diabsen tidak dihitung, jadi belum ada nilainya.`]
    : [campur ? `Jumlah nilainya ${ribu(k.dapat * 100)}, dibagi ${k.bagi} ${sat}, hasilnya ${k.pct}%.` : `${["H", "T", "I", "A"].filter(s => k[s] && B(s) != null).concat(lama && k.S ? ["S"] : []).map(s => `${k[s]} × ${Math.round(B(s) * 100)}`).join(" + ")}, dibagi ${k.bagi} ${sat}, hasilnya ${k.pct}%.`];
  if (campur) cara.push(`Mulai ${mulai()}: ${L.ketBobot()}. Sebelum itu hanya hadir yang dihitung 100.`);
  if (!L.dataCukup(k)) cara.push("Data belum cukup: lebih dari separuhnya sakit, jadi angka ini belum mewakili.");
  return { nilai: k.pct, baris, cara };
}
export function isiMut(sid, rg) {
  const m = L.mutPersen(sid, rg), b = L.mutPerButir(sid, rg), baru = L.hitunganBaru(rg), kurang = l => l.filter(([, v]) => v != null && v < 100).sort((x, y) => x[1] - y[1]);
  return { m, nilai: m.ibadah == null ? null : Math.round((m.ibadah + m.adab) / 2),
    baris: [["Ibadah", m.ibadah == null ? "–" : m.ibadah + "%", m.ibadah == null ? "" : `${ribu(m.nIbadah[0])} dari ${m.nIbadah[1]} dikerjakan`, "hijau"], ["Adab", m.adab == null ? "–" : m.adab + "%", m.adab == null ? "" : `${m.nAdab[0]} dari ${m.nAdab[1]} terpenuhi`, "hijau"],
      ["Hari yang diisi musyrif", m.isi, `dari ${m.hari} hari`, "mut"], ...(m.dikecualikan ? [["Hari izin, sakit, atau berhalangan", m.dikecualikan, "tidak dihitung", "mut"]] : [])],
    cara: [...(m.potong === 1 && L.mutKurang(m) ? ["Data belum lengkap: musyrif belum mengisi semua hari. Nilainya tidak dikurangi karena itu."] : []), ...(m.potong < 1 ? [`Hari yang diisi kurang dari 80%, jadi nilainya dikurangi ${Math.round((1 - m.potong) * 100)}%.`] : []), ...(baru ? ["Halaqah sudah dinilai di Kehadiran halaqah, jadi tidak dihitung lagi di Ibadah."] : [])],
    butir: [["Ibadah yang belum penuh", kurang(L.butirRapor(b.ibadah).filter(([n]) => !baru || !/^Halaqah/.test(n)))], ["Adab yang belum penuh", kurang(L.DATA_ADAB.map((n, i) => [n, b.adab[i]]))]] };
}

let _kirim = null;
export const bukaRincian = (x, rg, mapel) => { const u = nav.user; if (u && u.kind === "wali" && x.sid !== u.id) return; if (_kirim) _kirim({ ...x, rg, mapel }); };
const hanyaYayasan = () => { const st = nav.user && nav.user.kind === "staff" && L.staffById(nav.user.id), r = (st && st.roles) || []; return r.includes("yayasan") && r.every(x => x === "yayasan"); };
const Daftar = ({ l }) => html`<ul class="rcn-l">${l.map(([t, n, k, w]) => html`<li key=${t}><i class=${w}></i><span>${t}${k ? html`<small>${k}</small>` : null}</span><b>${n}</b></li>`)}</ul>`;
const Butir = ({ t, l }) => { const [s, setS] = useState(false); return l.length ? html`<h4 class="rcn-j">${t}</h4><ul class="rcn-b">${(s ? l : l.slice(0, 4)).map(([n, v]) => html`<li key=${n}><span>${n}</span><b>${v}%</b></li>`)}</ul>${l.length > 4 ? html`<button type="button" class="rcn-more" onClick=${() => setS(!s)}>${s ? "Ringkas" : `Lihat semua (${l.length})`}</button>` : null}` : null; };

function Satu({ x }) {
  const o = x.j === "mut" ? isiMut(x.sid, x.rg) : isiHadir(satu(x.j, x.sid, x.rg, x.mapel), SAT[x.j]);
  return html`<p class="rcn-n"><b>${o.nilai == null ? "Belum ada nilai" : o.nilai + "%"}</b><span>${x.rg.label}</span></p><${Daftar} l=${o.baris} />
    ${o.cara.map((c, i) => html`<p class="rcn-c" key=${i}>${c}</p>`)}${(o.butir || []).map(([t, l]) => html`<${Butir} t=${t} l=${l} key=${t} />`)}`;
}
function Banyak({ x, pilih }) {
  const l = x.list.map(s => ({ s, k: satu(x.j, s.id, x.rg, x.mapel) })), nilai = k => (x.j === "mut" ? (k.ibadah == null ? null : Math.round((k.ibadah + k.adab) / 2)) : k.pct), ada = l.filter(o => nilai(o.k) != null);
  const mut = x.j === "mut", tot = mut ? null : jumlah(l.map(o => o.k)), o = mut ? null : isiHadir({ ...tot, pct: x.hari ? (tot.bagi ? Math.round((tot.dapat / tot.bagi) * 100) : null) : null }, SAT[x.j]);
  const angka = mut ? [rata(ada.map(o => o.k.ibadah)), rata(ada.map(o => o.k.adab))] : x.hari ? o.nilai : rata(ada.map(o => o.k.pct));
  return html`<p class="rcn-n"><b>${mut ? (angka[0] == null ? "Belum ada nilai" : `Ibadah ${angka[0]}% · Adab ${angka[1]}%`) : angka == null ? "Belum ada nilai" : angka + "%"}</b><span>${x.rg.label}</span></p>${mut ? null : html`<${Daftar} l=${o.baris} />`}
    <p class="rcn-c">${x.hari ? o.cara[0] : `Rata-rata dari nilai ${ada.length} santri${ada.length < l.length ? `. ${l.length - ada.length} santri belum ada nilainya` : ""}.`}</p>
    ${mut || x.hari ? null : html`<p class="rcn-c">Nilai tiap santri: ${L.hitunganBaru(x.rg) ? L.ketBobot() : "hadir dibagi yang diabsen"}.</p>`}
    ${hanyaYayasan() || !pilih ? null : html`<h4 class="rcn-j">Per santri</h4><div class="rcn-s">${ada.sort((a, b) => nilai(a.k) - nilai(b.k) || a.s.nama.localeCompare(b.s.nama, "id")).map(({ s, k }) => html`<button type="button" key=${s.id} onClick=${() => pilih(s)}><span>${s.nama}<small>${mut ? `Ibadah ${k.ibadah}% · Adab ${k.adab}%` : L.teksAbsen(k, SAT[x.j])}</small></span><b>${nilai(k)}%</b><${Icon} n="right" s=${16} /></button>`)}</div>`}`;
}
export function RincianHost() {
  useApp(); const [x, setX] = useState(null), [s, setS] = useState(null);
  useEffect(() => { _kirim = v => { setS(null); setX(v); }; return () => { _kirim = null; }; }, []);
  if (!x || !nav.user) return null;
  const sid = x.sid || (s && s.id), nm = sid && nav.user.kind !== "wali" ? (L.santriById(sid) || {}).nama : "", mp = x.j === "kelas" && typeof x.mapel === "string" ? " " + (L.mapelById(x.mapel) || {}).nama : "";
  return html`<${Sheet} open=${true} onClose=${() => setX(null)} title=${(Array.isArray(x.j) ? "Kehadiran" : JUDUL[x.j]) + mp}><div class="rcn">${nm ? html`<p class="rcn-nm">${s ? html`<button type="button" onClick=${() => setS(null)}><${Icon} n="left" s=${16} /> Semua santri</button>` : null}<b>${nm}</b></p>` : null}
    ${sid ? [].concat(x.j).map(j => html`${Array.isArray(x.j) ? html`<h4 class="rcn-j">${JUDUL[j]}</h4>` : null}<${Satu} key=${j} x=${{ ...x, j, sid }} />`) : html`<${Banyak} x=${x} pilih=${setS} />`}
    <button type="button" class="rcn-more" onClick=${() => { setX(null); nav.go("caraNilai"); }}>Cara nilai dihitung<${Icon} n="right" s=${16} /></button></div></${Sheet}>`;
}
