// Data infaq pengembangan aplikasi (Admin): daftar pemberi dan pendapatan. Permintaan pengguna 25 Des 2026.
// mk_infaq/<id> {nama ≤60, sembunyi, hp ≤20, email ≤120, ket ≤200, jml, ts, peran wali|staff|tamu|admin, status baru|masuk|tidak}
// QRIS-nya statis, jadi aplikasi tidak tahu uangnya sudah masuk: pemberi mengirim konfirmasi (status "baru"), Admin mencocokkan dengan GoPay Merchant.
// Pendapatan = yang berstatus "masuk" saja. Identitas akun pengirim sengaja tidak disimpan, supaya nama yang ditulis hanya nama yang diisi sendiri.
// Yang ditandai masuk disalin ke mk_infaqTampil {nama, jml, ts} (tanpa HP dan email; nama tersembunyi = "Hamba Allah") untuk Beranda ustadz, wali, dan tamu.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Btn, Field, Seg, Sheet, Empty, Confirm, Pill, Section } from "./ui.js";
import { all, put, del, toast, uid, dengarKhusus, khususGalat } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { unduhExcel } from "./excel.js";
import { rp, angkaInput, TANPA_NAMA } from "./infaq.js";
import { ambilBukti, bacaBukti, cocokkan, bacaAntrean } from "./infaq_bukti.js";
import { aiAda } from "./ai.js";

const STATUS = { baru: ["Perlu dicek", "gold"], masuk: ["Masuk", "green"], tidak: ["Tidak masuk", "red"] };
const DARI = { wali: "Wali santri", staff: "Ustadz", tamu: "Tamu", admin: "Dicatat Admin" };
const tgl = ts => L.ymd(new Date(ts)), bulan = ts => tgl(ts).slice(0, 7), stt = x => STATUS[x.status] || STATUS.baru;
const jumlah = l => l.filter(x => x.status === "masuk").reduce((a, x) => a + (Number(x.jml) || 0), 0);
const NB = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"], namaBulan = b => `${NB[Number(b.slice(5)) - 1]} ${b.slice(0, 4)}`;
const admin = () => { const m = nav.user && nav.user.kind === "staff" ? me() : null; return !!m && m.roles.includes("admin"); };

const tampilkan = (id, d) => d && d.status === "masuk" ? put("infaqTampil", id, { nama: d.sembunyi || !d.nama ? TANPA_NAMA : d.nama, jml: d.jml, ts: d.ts }) : del("infaqTampil", id);
const tandaBukti = x => { if (x.status !== "baru" || !x.bukti) return null; const c = cocokkan(x); return !c ? html`<${Pill} t="Ada bukti" tone="blue" />` : c.every(y => y[0]) ? html`<${Pill} t="Bukti cocok" />` : html`<${Pill} t="Bukti berbeda" tone="red" />`; };
function Bukti({ x }) {
  const [foto, setFoto] = useState(null), [sibuk, setSibuk] = useState(false), c = cocokkan(x);
  useEffect(() => { let hidup = true; ambilBukti(x.id).then(f => { if (hidup) setFoto(f); }).catch(() => { if (hidup) setFoto(""); }); return () => { hidup = false; }; }, [x.id]);
  const baca = async () => { setSibuk(true); try { await bacaBukti(x.id); } catch (e) { toast(e.message || "Bukti belum terbaca. Coba lagi.", "err"); } setSibuk(false); };
  return html`<div class="ia-bukti">${foto === null ? html`<p class="ia-ket">Memuat bukti…</p>` : foto ? html`<details><summary><img src=${foto} alt="" /><span>Lihat gambar bukti</span></summary><img src=${foto} alt="Bukti pembayaran" /></details>` : html`<p class="ia-ket">Gambar bukti belum bisa dimuat.</p>`}
    ${c ? html`<ul>${c.map(([ok, t]) => html`<li key=${t} class=${ok ? "ok" : "beda"}><${Icon} n=${ok ? "check" : "x"} s=${17} w=${2.6} /><span>${t}</span></li>`)}</ul><p class="ia-ket">Dibaca AI dari gambar. Pastikan juga uangnya ada di GoPay Merchant.</p>` : null}
    ${foto && aiAda() ? html`<button type="button" class="link" disabled=${sibuk} onClick=${baca}>${sibuk ? "Membaca…" : c ? "Baca ulang" : "Baca bukti dengan AI"}</button>` : null}</div>`;
}
function LembarUbah({ x, onClose }) {
  const baru = !x.id, [f, setF] = useState({ nama: x.nama || "", sembunyi: !!x.sembunyi, hp: x.hp || "", email: x.email || "", ket: x.ket || "", jml: x.jml ? Number(x.jml).toLocaleString("id-ID") : "", tgl: tgl(x.ts || Date.now()) }), [hapus, setHapus] = useState(false), [sibuk, setSibuk] = useState(false);
  const n = Number(f.jml.replace(/\D/g, "")), isi = k => e => setF({ ...f, [k]: e.target.value }), wa = L.waNomor(f.hp);
  const simpan = async (status, pesan) => {
    if (!n) return toast("Isi jumlahnya dulu.", "err"); if (f.hp.trim() && !wa) return toast("Nomor HP belum benar. Contoh: 0812 3456 7890", "err"); if (!f.tgl) return toast("Isi tanggalnya dulu.", "err");
    const ts = x.ts && tgl(x.ts) === f.tgl ? x.ts : new Date(f.tgl + "T12:00:00+07:00").getTime();
    setSibuk(true); const id = x.id || uid("inf"), d = { nama: f.nama.trim().slice(0, 60), sembunyi: f.sembunyi, email: f.email.trim().slice(0, 120), hp: f.hp.trim().slice(0, 20), ket: f.ket.trim().slice(0, 200), jml: n, ts, peran: x.peran || "admin", status, ...(x.bukti ? { bukti: true } : {}), ...(x.baca ? { baca: x.baca } : {}) }, ok = await put("infaq", id, d); if (ok && (status === "masuk" || x.status === "masuk")) await tampilkan(id, d); setSibuk(false);
    if (ok) { toast(pesan); onClose(); }
  };
  return html`<${Sheet} open=${true} title=${baru ? "Catat infaq" : x.nama || TANPA_NAMA} onClose=${onClose}>
    ${baru ? html`<p class="ia-ket">Untuk infaq yang uangnya sudah masuk tetapi pemberinya tidak mengirim konfirmasi.</p>` : html`<p class="ia-ket"><${Pill} t=${stt(x)[0]} tone=${stt(x)[1]} /> ${L.fmtDT(new Date(x.ts).toISOString())}</p>`}
    ${x.bukti ? html`<${Bukti} x=${x} />` : null}
    <${Field} label="Jumlah (Rp)"><input class="in" inputmode="numeric" value=${f.jml} onInput=${e => setF({ ...f, jml: angkaInput(e) })} /></${Field}>
    <${Field} label="Nama"><input class="in" maxlength="60" placeholder=${TANPA_NAMA} value=${f.nama} onInput=${isi("nama")} /></${Field}>
    <label class="inf-cek"><input type="checkbox" checked=${f.sembunyi} onChange=${e => setF({ ...f, sembunyi: e.target.checked })} /><span>Sembunyikan nama di Beranda</span></label>
    <${Field} label="Nomor HP"><input class="in" type="tel" inputmode="tel" maxlength="20" placeholder="Boleh kosong" value=${f.hp} onInput=${isi("hp")} /></${Field}>
    <${Field} label="Email"><input class="in" type="email" maxlength="120" placeholder="Boleh kosong" value=${f.email} onInput=${isi("email")} /></${Field}>
    <${Field} label="Tanggal"><input class="in" type="date" value=${f.tgl} max=${L.today()} onInput=${isi("tgl")} /></${Field}>
    <${Field} label="Doa atau pesan"><textarea class="in" maxlength="200" placeholder="Boleh kosong" value=${f.ket} onInput=${isi("ket")}></textarea></${Field}>
    ${x.status === "masuk" || baru ? html`<${Btn} icon="check" disabled=${sibuk} onClick=${() => simpan("masuk", "Tersimpan")}>Simpan</${Btn}>`
      : html`<${Btn} icon="check" disabled=${sibuk} onClick=${() => simpan("masuk", "Ditandai masuk")}>Uang sudah masuk</${Btn}>`}
    ${baru ? null : html`<div class="btn-row mt8">${x.status === "tidak" ? html`<${Btn} kind="ghost" onClick=${() => simpan("baru", "Dikembalikan ke Perlu dicek")}>Cek lagi</${Btn}>` : html`<${Btn} kind="ghost" onClick=${() => simpan("tidak", "Ditandai tidak masuk")}>Tidak masuk</${Btn}>`}<${Btn} kind="ghost" icon="trash" onClick=${() => setHapus(true)}>Hapus</${Btn}></div>
      ${wa ? html`<a class="btn outline full mt8 ia-wa" href=${L.waLink(f.hp, `Assalamu'alaikum${x.nama ? " " + x.nama : ""}. Jazakumullahu khairan atas infaq Anda untuk pengembangan MuawanahQu. Semoga Allah menerimanya.`)} target="_blank" rel="noopener"><${Icon} n="chat" s=${19} />Kirim terima kasih</a>` : null}`}
    <${Confirm} open=${hapus} danger title="Hapus catatan ini?" text="Catatan infaq hilang dari daftar dan tidak bisa dikembalikan." yes="Hapus" onYes=${async () => { setHapus(false); if (await del("infaq", x.id)) { if (x.status === "masuk") await tampilkan(x.id, null); if (x.bukti) await del("infaqBukti", x.id); onClose(); } }} onNo=${() => setHapus(false)} /></${Sheet}>`;
}

export function InfaqAdmin() {
  useApp(); const [k, setK] = useState("semua"), [ed, setEd] = useState(null), [n, setN] = useState(60);
  if (!admin()) return html`<${SubHeader} title="Infaq" /><div class="wrap"><${Card}><${Empty} t="Halaman ini hanya untuk Admin." /></${Card}></div>`;
  dengarKhusus("infaq"); const semua = all("infaq").sort((a, b) => (b.ts || 0) - (a.ts || 0)), cek = semua.filter(x => x.status === "baru").length, antre = k === "masuk" ? [] : semua.filter(x => x.status === "baru"), l = k === "semua" ? semua.filter(x => x.status !== "baru") : k === "baru" ? [] : semua.filter(x => x.status === k), tampil = l.slice(0, n), ini = L.today().slice(0, 7); bacaAntrean(semua);
  const baris = x => html`<button type="button" class="ia-baris" key=${x.id} onClick=${() => setEd(x)}><span class="ia-t"><b data-asli>${x.nama || TANPA_NAMA}</b><small>${L.fmtShort(tgl(x.ts))}${DARI[x.peran] ? " · " + DARI[x.peran] : ""}${x.hp ? " · " + x.hp : ""}</small>${x.sembunyi ? html`<small>Nama disembunyikan</small>` : null}${x.ket ? html`<small data-asli class="ia-psn">${x.ket}</small>` : null}</span><span class="ia-r"><b>${rp(x.jml)}</b>${tandaBukti(x) || html`<${Pill} t=${stt(x)[0]} tone=${stt(x)[1]} />`}</span></button>`;
  const bln = [...new Set(tampil.map(x => bulan(x.ts)))];
  return html`<${SubHeader} title="Data Infaq" sub="Pemberi, konfirmasi, dan pendapatan"><${Seg} small items=${[["semua", "Semua"], ["baru", `Perlu dicek${cek ? ` (${cek})` : ""}`], ["masuk", "Masuk"]]} value=${k} onChange=${v => { setK(v); setN(60); }} /></${SubHeader}><div class="wrap ia">
    <${Card} title="Pendapatan"><div class="ia-uang"><div><small>Bulan ini</small><b>${rp(jumlah(semua.filter(x => bulan(x.ts) === ini)))}</b></div><div><small>Seluruhnya</small><b>${rp(jumlah(semua))}</b></div></div>
      <p class="ia-ket">Yang dihitung hanya yang sudah ditandai masuk. Cocokkan dulu dengan riwayat di aplikasi GoPay Merchant. Sesudah ditandai masuk, namanya muncul sebentar di layar ustadz, wali, dan tamu.</p>
      <div class="mt12"><${Btn} kind="outline" icon="koran" onClick=${() => nav.go("infaqPakai")}>Catat pemakaian dana</${Btn}></div></${Card}>
    ${khususGalat("infaq") ? html`<${Card}><${Empty} t="Daftar belum bisa dibuka. Pastikan aturan database terbaru sudah di-Publish." /></${Card}>`
      : !l.length && !antre.length ? html`<${Card}><${Empty} t=${k === "semua" ? "Belum ada konfirmasi. Nama pemberi muncul di sini setelah mereka menekan Kirim bukti atau Saya sudah berinfaq." : "Tidak ada di bagian ini."} icon="heart" /></${Card}>`
      : html`${antre.length ? html`<${Section} t=${`Menunggu konfirmasi (${antre.length})`} /><${Card}><div class="ia-daftar">${antre.map(baris)}</div></${Card}>` : null}
        ${bln.map(b => html`<div key=${b}><${Section} t=${`${namaBulan(b)} · ${rp(jumlah(l.filter(x => bulan(x.ts) === b)))}`} /><${Card}><div class="ia-daftar">${tampil.filter(x => bulan(x.ts) === b).map(baris)}</div></${Card}></div>`)}`}
    ${l.length > n ? html`<${Btn} kind="ghost" onClick=${() => setN(n + 100)}>Tampilkan lagi</${Btn}>` : null}
    <div class="btn-row mt12">${semua.length ? html`<${Btn} kind="ghost" icon="download" onClick=${() => unduhExcel("Infaq MuawanahQu", [{ nama: "Infaq", kol: ["Tanggal", "Nama", "Nama disembunyikan", "Nomor HP", "Email", "Dari", "Jumlah", "Status", "Pesan"], rows: semua.map(x => [tgl(x.ts), x.nama || TANPA_NAMA, x.sembunyi ? "Ya" : "", x.hp || "", x.email || "", DARI[x.peran] || "", Number(x.jml) || 0, stt(x)[0], x.ket || ""]) }])}>Excel</${Btn}>` : null}<${Btn} kind="ghost" icon="plus" onClick=${() => setEd({})}>Catat sendiri</${Btn}></div>
    ${ed ? html`<${LembarUbah} key=${ed.id || "baru"} x=${semua.find(y => y.id === ed.id) || ed} onClose=${() => setEd(null)} />` : null}</div>`;
}
