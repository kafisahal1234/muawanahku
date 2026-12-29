// Kabar terbaru infaq (permintaan pemilik 29 Des 2026, "rincian pemakaian biaya pengembangannya"): dibuka dari halaman pembuka Infaq, juga oleh tamu.
// - Laporan: yang sudah ditandai masuk Admin (mk_infaqTampil), dijumlahkan per bulan. Dibaca utuh untuk 12 bulan terakhir, bukan dari 50 terbaru di riwayat, supaya jumlahnya tepat.
//   Banyaknya pemberi tidak ditulis: nama yang disembunyikan semuanya "Hamba Allah", jadi tidak bisa dihitung dengan jujur.
// - Pemakaian Dana: mk_infaqPakai/<id> {judul ≤100, ket ≤300, tgl, butir [{n, jml}] ≤20, ts}, diisi Admin di layar infaqPakai (Data Infaq → Catat pemakaian dana). Totalnya dijumlahkan aplikasi.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Btn, Field, Seg, Sheet, Empty, Confirm, Kerangka } from "./ui.js";
import { S, all, put, del, toast, uid, segarkanTampilan } from "./store.js";
import { fmtTgl, today } from "./logic.js";
import { me } from "./common.js";
import { ymdWib } from "./waktu.js";
import { cariDoc, dengarTerbaru } from "./cloud.js";
import { rp, angkaInput, infaqTampil, LOKAL } from "./infaq.js";

const NB = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"], p2 = n => String(n).padStart(2, "0");
const namaBulan = b => `${NB[Number(b.slice(5)) - 1]} ${b.slice(0, 4)}`, hariTerakhir = b => new Date(Date.UTC(Number(b.slice(0, 4)), Number(b.slice(5)), 0)).getUTCDate();
const jumlah = l => (l || []).reduce((a, x) => a + (Number(x.jml) || 0), 0), tersambung = () => LOKAL || !!S.cloud;
const SINYAL = "Belum bisa dimuat. Periksa sinyal, lalu buka lagi halaman ini.";
// awal bulan 11 bulan lalu (WIB) sampai sekarang = 12 bulan
const mulai = () => { const [y, m] = ymdWib().split("-").map(Number), d = new Date(Date.UTC(y, m - 12, 1)); return Date.parse(`${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-01T00:00:00+07:00`); };
export function perBulan(l) {
  const o = {}; l.forEach(x => { const b = ymdWib(x.ts).slice(0, 7), y = o[b] || (o[b] = { b, jml: 0, kali: 0 }); y.jml += Number(x.jml) || 0; y.kali++; });
  return Object.values(o).sort((a, b) => (a.b < b.b ? 1 : -1));
}
// ---------- catatan pemakaian: satu pendengar untuk semua layar; ditolak server (aturan belum di-Publish) = dicoba lagi saat layarnya dibuka lagi ----------
let _dengar = null, _untuk = "", _siap = false, _galat = false;
function usePakai() {
  useApp(); const k = nav.user ? nav.user.kind + ":" + nav.user.id : "";
  useEffect(() => {
    if (!S.cloud || (_untuk === k && !_galat)) return; if (_dengar) _dengar(); _untuk = k; _siap = _galat = false; S.data.infaqPakai = {};
    _dengar = dengarTerbaru("infaqPakai", "tgl", 60, (d, e) => { _siap = true; _galat = !!e; if (d) S.data.infaqPakai = Object.fromEntries(d.map(x => [x.id, x])); segarkanTampilan(); });
  }, [k, S.cloud]);
  return { l: all("infaqPakai").sort((a, b) => (a.tgl === b.tgl ? (b.ts || 0) - (a.ts || 0) : a.tgl < b.tgl ? 1 : -1)), siap: !S.cloud || _siap, galat: _galat };
}
const Garis = ({ children }) => html`<ol class="ik">${children}</ol>`;
const kosong = t => html`<${Card}><${Empty} t=${tersambung() ? t : SINYAL} icon="koran" /></${Card}>`, memuat = () => html`<${Card}><${Kerangka} n=${3} /></${Card}>`;

function Laporan() {
  useApp(); const [d, setD] = useState(null), [galat, setGalat] = useState(false), awan = !!S.cloud;
  useEffect(() => { if (!awan) return; let hidup = true; setGalat(false); cariDoc("infaqTampil", [["ts", ">=", mulai()]]).then(x => { if (hidup) setD(x); }).catch(() => { if (hidup) setGalat(true); }); return () => { hidup = false; }; }, [awan]);
  if (galat) return html`<${Card}><${Empty} t=${SINYAL} icon="koran" /></${Card}>`; if (awan && !d) return memuat();
  const l = perBulan(awan ? d : all("infaqTampil").filter(x => x.ts >= mulai())), kini = ymdWib(); if (!l.length) return kosong("Belum ada infaq yang tercatat. Laporan tiap bulan muncul di sini.");
  return html`<${Garis}>${l.map(x => { const jalan = x.b === kini.slice(0, 7); return html`<li key=${x.b}><section class="card"><h3>Laporan Infaq ${namaBulan(x.b)}</h3><small>${jalan ? `Sampai ${fmtTgl(kini, false)}` : `1 sampai ${hariTerakhir(x.b)} ${namaBulan(x.b)}`}</small>
    <dl><div><dt>Total infaq</dt><dd>${rp(x.jml)}</dd></div><div><dt>Total transaksi</dt><dd>${x.kali.toLocaleString("id-ID")}</dd></div></dl></section></li>`; })}</${Garis}>`;
}
function Pemakaian() {
  const { l, siap } = usePakai(); if (!siap) return memuat(); if (!l.length) return kosong("Rincian pemakaian belum ada. Admin akan menuliskannya di sini.");
  return html`<${Garis}>${l.map(x => html`<li key=${x.id}><section class="card"><h3 data-asli>${x.judul}</h3><small>${fmtTgl(x.tgl, false)}</small>${x.ket ? html`<p data-asli>${x.ket}</p>` : null}
    <dl class="ik-rinci">${(x.butir || []).map((y, i) => html`<div key=${i}><dt data-asli>${y.n}</dt><dd>${rp(y.jml)}</dd></div>`)}<div class="ik-total"><dt>Total</dt><dd>${rp(jumlah(x.butir))}</dd></div></dl></section></li>`)}</${Garis}>`;
}
export function InfaqKabar() {
  useApp(); const [k, setK] = useState("laporan"); if (!infaqTampil()) return html`<${SubHeader} title="Kabar Terbaru" /><div class="wrap"><${Card}><${Empty} t="Menu infaq tidak tersedia di sini." icon="heart" /></${Card}></div>`;
  return html`<${SubHeader} title="Kabar Terbaru" sub="Infaq Pengembangan MuawanahQu"><${Seg} small items=${[["laporan", "Laporan"], ["pakai", "Pemakaian Dana"]]} value=${k} onChange=${setK} /></${SubHeader}><div class="wrap">${k === "laporan" ? html`<${Laporan} />` : html`<${Pemakaian} />`}</div>`;
}

// ---------- isian Admin ----------
const admin = () => { const m = nav.user && nav.user.kind === "staff" ? me() : null; return !!m && m.roles.includes("admin"); };
const angka = t => Number(String(t || "").replace(/\D/g, "")) || 0, ribuan = n => (n ? Number(n).toLocaleString("id-ID") : ""), MAKS = 20;
function LembarPakai({ x, onClose }) {
  const [f, setF] = useState({ judul: x.judul || "", ket: x.ket || "", tgl: x.tgl || today() }), [b, setB] = useState(() => (x.butir && x.butir.length ? x.butir : [{}]).map(y => ({ id: uid("b"), n: y.n || "", jml: ribuan(y.jml) }))), [hapus, setHapus] = useState(false), [sibuk, setSibuk] = useState(false);
  const isi = k => e => setF({ ...f, [k]: e.target.value }), ubah = (id, k, v) => setB(b.map(y => (y.id === id ? { ...y, [k]: v } : y)));
  const simpan = async () => {
    const butir = b.map(y => ({ n: y.n.trim().slice(0, 80), jml: angka(y.jml) })).filter(y => y.n || y.jml);
    if (f.judul.trim().length < 3) return toast("Tulis judulnya dulu.", "err"); if (!f.tgl) return toast("Isi tanggalnya dulu.", "err"); if (!butir.length) return toast("Isi minimal satu rincian.", "err"); if (butir.some(y => !y.n || !y.jml)) return toast("Tiap rincian perlu keterangan dan jumlahnya.", "err");
    setSibuk(true); const ok = await put("infaqPakai", x.id || uid("pk"), { judul: f.judul.trim().slice(0, 100), ket: f.ket.trim().slice(0, 300), tgl: f.tgl, butir, ts: x.ts || Date.now() }); setSibuk(false);
    if (ok) { toast("Tersimpan"); onClose(); }
  };
  return html`<${Sheet} open=${true} title=${x.id ? "Ubah pemakaian dana" : "Catat pemakaian dana"} onClose=${onClose}>
    <${Field} label="Judul"><input class="in" maxlength="100" placeholder="Contoh: Pemakaian dana Januari 2027" value=${f.judul} onInput=${isi("judul")} /></${Field}>
    <${Field} label="Tanggal"><input class="in" type="date" value=${f.tgl} max=${today()} onInput=${isi("tgl")} /></${Field}>
    <${Field} label="Penjelasan"><textarea class="in" maxlength="300" placeholder="Boleh kosong" value=${f.ket} onInput=${isi("ket")}></textarea></${Field}>
    <div class="ik-isi" role="group" aria-label="Rincian">${b.map((y, i) => html`<div key=${y.id}><input class="in" maxlength="80" placeholder="Untuk apa" aria-label=${`Rincian ${i + 1}`} value=${y.n} onInput=${e => ubah(y.id, "n", e.target.value)} /><input class="in" inputmode="numeric" placeholder="Jumlah (Rp)" aria-label=${`Jumlah rincian ${i + 1}`} value=${y.jml} onInput=${e => ubah(y.id, "jml", angkaInput(e))} />
      ${b.length > 1 ? html`<button type="button" aria-label=${`Hapus rincian ${i + 1}`} onClick=${() => setB(b.filter(z => z.id !== y.id))}><${Icon} n="x" s=${18} /></button>` : null}</div>`)}</div>
    ${b.length < MAKS ? html`<${Btn} kind="ghost" icon="plus" onClick=${() => setB([...b, { id: uid("b"), n: "", jml: "" }])}>Tambah rincian</${Btn}>` : null}
    <p class="ik-jml"><span>Total</span><b>${rp(b.reduce((a, y) => a + angka(y.jml), 0))}</b></p>
    <${Btn} icon="check" disabled=${sibuk} onClick=${simpan}>Simpan</${Btn}>${x.id ? html`<div class="mt8"><${Btn} kind="ghost" icon="trash" onClick=${() => setHapus(true)}>Hapus</${Btn}></div>` : null}
    <${Confirm} open=${hapus} danger title="Hapus catatan ini?" text="Catatan pemakaian hilang dari Kabar Terbaru dan tidak bisa dikembalikan." yes="Hapus" onYes=${async () => { setHapus(false); if (await del("infaqPakai", x.id)) onClose(); }} onNo=${() => setHapus(false)} /></${Sheet}>`;
}
export function InfaqPakai() {
  const { l, siap, galat } = usePakai(), [ed, setEd] = useState(null), kepala = html`<${SubHeader} title="Pemakaian Dana" sub="Tampil di Infaq, Kabar Terbaru" />`;
  if (!admin()) return html`${kepala}<div class="wrap"><${Card}><${Empty} t="Halaman ini hanya untuk Admin." /></${Card}></div>`;
  if (galat) return html`${kepala}<div class="wrap"><${Card}><${Empty} t="Daftar belum bisa dibuka. Pastikan aturan database terbaru sudah di-Publish." icon="koran" /></${Card}></div>`;
  return html`${kepala}<div class="wrap ia">${!siap ? memuat() : l.length ? html`<${Card}><div class="ia-daftar">${l.map(x => html`<button type="button" class="ia-baris" key=${x.id} onClick=${() => setEd(x)}><span class="ia-t"><b data-asli>${x.judul}</b><small>${fmtTgl(x.tgl, false)}</small></span><span class="ia-r"><b>${rp(jumlah(x.butir))}</b></span></button>`)}</div></${Card}>` : kosong("Belum ada catatan. Tulis untuk apa saja dana infaq dipakai.")}
    ${siap ? html`<${Btn} icon="plus" onClick=${() => setEd({})}>Catat pemakaian</${Btn}>` : null}${ed ? html`<${LembarPakai} key=${ed.id || "baru"} x=${ed} onClose=${() => setEd(null)} />` : null}</div>`;
}
