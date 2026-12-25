// Data infaq pengembangan aplikasi (Admin): daftar pemberi dan pendapatan. Permintaan pengguna 25 Des 2026.
// mk_infaq/<id> {nama ≤60, hp ≤20, ket ≤200, jml, ts, peran wali|staff|tamu|admin, status baru|masuk|tidak}
// QRIS-nya statis, jadi aplikasi tidak tahu uangnya sudah masuk: pemberi mengirim konfirmasi (status "baru"), Admin mencocokkan dengan GoPay Merchant.
// Pendapatan = yang berstatus "masuk" saja. Identitas akun pengirim sengaja tidak disimpan, supaya nama yang dikosongkan memang tanpa nama.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Btn, Field, Seg, Sheet, Empty, Confirm, Pill, Section } from "./ui.js";
import { all, put, del, toast, uid, dengarKhusus, khususGalat } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { unduhExcel } from "./excel.js";
import { rp, angkaInput } from "./infaq.js";

export const TANPA_NAMA = "Hamba Allah";
const STATUS = { baru: ["Perlu dicek", "gold"], masuk: ["Masuk", "green"], tidak: ["Tidak masuk", "red"] };
const DARI = { wali: "Wali santri", staff: "Ustadz", tamu: "Tamu", admin: "Dicatat Admin" };
const tgl = ts => L.ymd(new Date(ts)), bulan = ts => tgl(ts).slice(0, 7), stt = x => STATUS[x.status] || STATUS.baru;
const jumlah = l => l.filter(x => x.status === "masuk").reduce((a, x) => a + (Number(x.jml) || 0), 0);
const NB = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"], namaBulan = b => `${NB[Number(b.slice(5)) - 1]} ${b.slice(0, 4)}`;
const admin = () => { const m = nav.user && nav.user.kind === "staff" ? me() : null; return !!m && m.roles.includes("admin"); };

function LembarUbah({ x, onClose }) {
  const baru = !x.id, [f, setF] = useState({ nama: x.nama || "", hp: x.hp || "", ket: x.ket || "", jml: x.jml ? Number(x.jml).toLocaleString("id-ID") : "", tgl: tgl(x.ts || Date.now()) }), [hapus, setHapus] = useState(false), [sibuk, setSibuk] = useState(false);
  const n = Number(f.jml.replace(/\D/g, "")), isi = k => e => setF({ ...f, [k]: e.target.value }), wa = L.waNomor(f.hp);
  const simpan = async (status, pesan) => {
    if (!n) return toast("Isi jumlahnya dulu.", "err"); if (f.hp.trim() && !wa) return toast("Nomor HP belum benar. Contoh: 0812 3456 7890", "err"); if (!f.tgl) return toast("Isi tanggalnya dulu.", "err");
    const ts = x.ts && tgl(x.ts) === f.tgl ? x.ts : new Date(f.tgl + "T12:00:00+07:00").getTime();
    setSibuk(true); const ok = await put("infaq", x.id || uid("inf"), { nama: f.nama.trim().slice(0, 60), hp: f.hp.trim().slice(0, 20), ket: f.ket.trim().slice(0, 200), jml: n, ts, peran: x.peran || "admin", status }); setSibuk(false);
    if (ok) { toast(pesan); onClose(); }
  };
  return html`<${Sheet} open=${true} title=${baru ? "Catat infaq" : x.nama || TANPA_NAMA} onClose=${onClose}>
    ${baru ? html`<p class="ia-ket">Untuk infaq yang uangnya sudah masuk tetapi pemberinya tidak mengirim konfirmasi.</p>` : html`<p class="ia-ket"><${Pill} t=${stt(x)[0]} tone=${stt(x)[1]} /> ${L.fmtDT(new Date(x.ts).toISOString())}</p>`}
    <${Field} label="Jumlah (Rp)"><input class="in" inputmode="numeric" value=${f.jml} onInput=${e => setF({ ...f, jml: angkaInput(e) })} /></${Field}>
    <${Field} label="Nama"><input class="in" maxlength="60" placeholder=${TANPA_NAMA} value=${f.nama} onInput=${isi("nama")} /></${Field}>
    <${Field} label="Nomor HP"><input class="in" type="tel" inputmode="tel" maxlength="20" placeholder="Boleh kosong" value=${f.hp} onInput=${isi("hp")} /></${Field}>
    <${Field} label="Tanggal"><input class="in" type="date" value=${f.tgl} max=${L.today()} onInput=${isi("tgl")} /></${Field}>
    <${Field} label="Doa atau pesan"><textarea class="in" maxlength="200" placeholder="Boleh kosong" value=${f.ket} onInput=${isi("ket")}></textarea></${Field}>
    ${x.status === "masuk" || baru ? html`<${Btn} icon="check" disabled=${sibuk} onClick=${() => simpan("masuk", "Tersimpan")}>Simpan</${Btn}>`
      : html`<${Btn} icon="check" disabled=${sibuk} onClick=${() => simpan("masuk", "Ditandai masuk")}>Uang sudah masuk</${Btn}>`}
    ${baru ? null : html`<div class="btn-row mt8">${x.status === "tidak" ? html`<${Btn} kind="ghost" onClick=${() => simpan("baru", "Dikembalikan ke Perlu dicek")}>Cek lagi</${Btn}>` : html`<${Btn} kind="ghost" onClick=${() => simpan("tidak", "Ditandai tidak masuk")}>Tidak masuk</${Btn}>`}<${Btn} kind="ghost" icon="trash" onClick=${() => setHapus(true)}>Hapus</${Btn}></div>
      ${wa ? html`<a class="btn outline full mt8 ia-wa" href=${L.waLink(f.hp, `Assalamu'alaikum${x.nama ? " " + x.nama : ""}. Jazakumullahu khairan atas infaq Anda untuk pengembangan MuawanahQu. Semoga Allah menerimanya.`)} target="_blank" rel="noopener"><${Icon} n="chat" s=${19} />Kirim terima kasih</a>` : null}`}
    <${Confirm} open=${hapus} danger title="Hapus catatan ini?" text="Catatan infaq hilang dari daftar dan tidak bisa dikembalikan." yes="Hapus" onYes=${async () => { setHapus(false); if (await del("infaq", x.id)) onClose(); }} onNo=${() => setHapus(false)} /></${Sheet}>`;
}

export function InfaqAdmin() {
  useApp(); const [k, setK] = useState("semua"), [ed, setEd] = useState(null), [n, setN] = useState(60);
  if (!admin()) return html`<${SubHeader} title="Infaq" /><div class="wrap"><${Card}><${Empty} t="Halaman ini hanya untuk Admin." /></${Card}></div>`;
  dengarKhusus("infaq"); const semua = all("infaq").sort((a, b) => (b.ts || 0) - (a.ts || 0)), cek = semua.filter(x => x.status === "baru").length, l = k === "semua" ? semua : semua.filter(x => x.status === k), tampil = l.slice(0, n), ini = L.today().slice(0, 7);
  const bln = [...new Set(tampil.map(x => bulan(x.ts)))];
  return html`<${SubHeader} title="Infaq" sub="Pengembangan MuawanahQu"><${Seg} small items=${[["semua", "Semua"], ["baru", `Perlu dicek${cek ? ` (${cek})` : ""}`], ["masuk", "Masuk"]]} value=${k} onChange=${v => { setK(v); setN(60); }} /></${SubHeader}><div class="wrap ia">
    <${Card} title="Pendapatan"><div class="ia-uang"><div><small>Bulan ini</small><b>${rp(jumlah(semua.filter(x => bulan(x.ts) === ini)))}</b></div><div><small>Seluruhnya</small><b>${rp(jumlah(semua))}</b></div></div>
      <p class="ia-ket">Yang dihitung hanya yang sudah ditandai masuk. Cocokkan dulu dengan riwayat di aplikasi GoPay Merchant.</p></${Card}>
    <div class="btn-row mb8"><${Btn} kind="ghost" icon="plus" onClick=${() => setEd({})}>Catat infaq</${Btn}>${semua.length ? html`<${Btn} kind="ghost" icon="download" onClick=${() => unduhExcel("Infaq MuawanahQu", [{ nama: "Infaq", kol: ["Tanggal", "Nama", "Nomor HP", "Dari", "Jumlah", "Status", "Pesan"], rows: semua.map(x => [tgl(x.ts), x.nama || TANPA_NAMA, x.hp || "", DARI[x.peran] || "", Number(x.jml) || 0, stt(x)[0], x.ket || ""]) }])}>Excel</${Btn}>` : null}</div>
    ${khususGalat("infaq") ? html`<${Card}><${Empty} t="Daftar belum bisa dibuka. Pastikan aturan database terbaru sudah di-Publish." /></${Card}>`
      : !l.length ? html`<${Card}><${Empty} t=${k === "semua" ? "Belum ada infaq yang tercatat." : "Tidak ada di bagian ini."} icon="heart" /></${Card}>`
      : bln.map(b => html`<div key=${b}><${Section} t=${`${namaBulan(b)} · ${rp(jumlah(l.filter(x => bulan(x.ts) === b)))}`} /><${Card}><div class="ia-daftar">${tampil.filter(x => bulan(x.ts) === b).map(x => html`<button type="button" class="ia-baris" key=${x.id} onClick=${() => setEd(x)}><span class="ia-t"><b data-asli>${x.nama || TANPA_NAMA}</b><small>${L.fmtShort(tgl(x.ts))}${DARI[x.peran] ? " · " + DARI[x.peran] : ""}${x.hp ? " · " + x.hp : ""}</small>${x.ket ? html`<small data-asli class="ia-psn">${x.ket}</small>` : null}</span><span class="ia-r"><b>${rp(x.jml)}</b><${Pill} t=${stt(x)[0]} tone=${stt(x)[1]} /></span></button>`)}</div></${Card}></div>`)}
    ${l.length > n ? html`<${Btn} kind="ghost" onClick=${() => setN(n + 100)}>Tampilkan lagi</${Btn}>` : null}
    ${ed ? html`<${LembarUbah} key=${ed.id || "baru"} x=${ed} onClose=${() => setEd(null)} />` : null}</div>`;
}
