// v9.31 Lapor isi & sembunyikan akun di Kabar (komentar, story). Syarat toko aplikasi untuk tulisan pengguna: saringan kata,
// tombol lapor yang ditanggapi pengurus, dan cara menyembunyikan pengirim.
// mk_laporIsi/<jenis>_<idIsi>__<pelaku> {jenis, target, kabar?, isi ≤300, dari (penulisnya), alasan, oleh, nama, ts}: dibaca & dihapus Admin/Mudir.
// Tamu boleh melapor (oleh "tamu", id berakhir uid HP). Isi yang dilaporkan dan akun yang disembunyikan hilang di HP ini saja.
import * as L from "./logic.js";
import { useEffect, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, SubHeader, Empty, Confirm, Kerangka } from "./ui.js";
import { S, del, get, toast, segarkanTampilan } from "./store.js";
import { me } from "./common.js";
import { tulisDoc, dengarTerbaru, hapusDoc, uidKu, hapusBerkas } from "./cloud.js";
import { infoPelaku, pelaku, waktuRelatif } from "./kabar.js";

// ---------- saringan kata ----------
// dicocokkan per kata utuh, supaya nama orang dan kata biasa yang mengandung potongannya tidak ikut tertolak
const KASAR = new Set(("anjing anjir anjrit asu babi bajingan bangsat bangsad brengsek keparat kampret goblok goblog tolol idiot bego dungu tai taik kontol kntl memek mmk pepek jembut ngentot entot ngewe ewe itil titit peler "
  + "lonte perek pelacur jablay sundal jancok jancuk cuk dancok cok pantek pukimak puki kimak bokep porno sange coli ngocok bacot sialan "
  + "fuck fucking shit bitch asshole bastard dick pussy porn sex slut nigger judol gacor togel").split(" "));
const ANGKA = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s" };
export function kataKasar(teks) {
  const t = String(teks || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  return t.split(/[^a-z0-9@$]+/).some(k => { if (!k || /^\d+$/.test(k)) return false; const h = k.replace(/[013457@$]/g, c => ANGKA[c]); return KASAR.has(h) || KASAR.has(h.replace(/(.)\1+/g, "$1")); });
}
export function tolakKasar(teks) { if (!kataKasar(teks)) return false; toast("Ada kata yang tidak pantas. Ubah dulu kalimatnya.", "err"); return true; }

// ---------- disembunyikan di HP ini ----------
const kunci = j => `mq:kabar-${j}:${pelaku() || "tamu"}`;
let _simpan = {};
const baca = j => { const k = kunci(j); if (!_simpan[k]) try { _simpan[k] = JSON.parse(localStorage.getItem(k) || "[]"); } catch (e) { _simpan[k] = []; } return _simpan[k]; };
const tulis = (j, l) => { const k = kunci(j); _simpan[k] = l; try { localStorage.setItem(k, JSON.stringify(l)); } catch (e) { } segarkanTampilan(); };
export const pengurusKabar = () => { const m = nav.user && nav.user.kind === "staff" && me(); return !!m && !L.adminAkunSaja(m) && m.roles.some(r => r === "server" || r === "admin" || r === "mudir"); };
export const akunSembunyi = () => (pengurusKabar() ? [] : baca("sembunyi"));
// pengurus selalu melihat semuanya, karena mereka yang menindaklanjuti laporan
export const tampilIsi = (id, oleh) => pengurusKabar() || !(baca("lapor").includes(id) || (oleh && baca("sembunyi").includes(oleh)));
export function sembunyikanAkun(o, ya) { const l = baca("sembunyi").filter(x => x !== o); tulis("sembunyi", ya ? [o, ...l].slice(0, 200) : l); toast(ya ? "Komentar dan story akun ini tidak tampil lagi di HP ini" : "Akun ini tampil lagi"); }

// ---------- lapor ----------
const ALASAN = ["Kata kasar atau menghina", "Tidak pantas dilihat santri", "Fitnah atau berita bohong", "Memuat data pribadi", "Iklan atau penipuan", "Lainnya"];
const SEBUT = { story: "Story", komentar: "Komentar", nama: "Nama di peringkat kuis" }, sebut = j => SEBUT[j] || SEBUT.komentar;
// nama di papan juara kuis: target = "<umum|pondok>.<id baris>"
async function hapusNama(t) { const [p, ...i] = t.split("."); if (S.cloud) await hapusDoc(p === "pondok" ? "papanPondok" : "papanUmum", i.join(".")).catch(() => { }); }
// x = {jenis: "komentar"|"story"|"nama", target, kabar?, isi, dari}
export function LaporSheet({ x, onClose }) {
  const [alasan, setAlasan] = useState(""), [sibuk, setSibuk] = useState(false), p = pelaku(), akun = p && x.dari && !x.tamu;
  const kirim = async () => {
    if (!alasan || sibuk) return; setSibuk(true);
    const oleh = p || "tamu", ekor = p || uidKu() || "hp", id = `${x.jenis}_${x.target}__${ekor}`;
    const d = { jenis: x.jenis, target: x.target, kabar: x.kabar || "", isi: String(x.isi || "").slice(0, 300), dari: x.dari || "", alasan, oleh, nama: p ? infoPelaku(p).nama.slice(0, 80) : "Tamu", ts: Date.now() };
    try {
      if (S.cloud) await tulisDoc("laporIsi", id, d);
      else { const l = JSON.parse(localStorage.getItem("mq:lapor-lokal") || "[]"); localStorage.setItem("mq:lapor-lokal", JSON.stringify([{ id, ...d }, ...l.filter(y => y.id !== id)].slice(0, 50))); }
      tulis("lapor", [x.target, ...baca("lapor").filter(y => y !== x.target)].slice(0, 300)); toast("Laporan terkirim ke Admin dan Mudir"); onClose();
    } catch (e) { setSibuk(false); toast("Laporan belum terkirim. Periksa sinyal, lalu coba lagi.", "err"); }
  };
  return html`<${Sheet} open=${true} title=${x.jenis === "nama" ? "Laporkan nama ini" : x.jenis === "story" ? "Laporkan story" : "Laporkan komentar"} onClose=${onClose}><div class="lpi">
    ${x.isi ? html`<p class="lpi-isi">${x.isi}</p>` : null}
    <div class="lpi-al" role="radiogroup" aria-label="Alasan">${ALASAN.map(a => html`<button type="button" role="radio" aria-checked=${alasan === a} class=${alasan === a ? "on" : ""} onClick=${() => setAlasan(a)}><i></i>${a}</button>`)}</div>
    <button type="button" class="btn primary full" disabled=${!alasan || sibuk} onClick=${kirim}>${sibuk ? "Mengirim…" : "Kirim laporan"}</button>
    ${akun ? html`<button type="button" class="btn full ghost" onClick=${() => { sembunyikanAkun(x.dari, true); onClose(); }}>Sembunyikan akun ini</button>` : null}
    <p class="lpi-cat">Dibaca Admin dan Mudir, paling lambat 24 jam. ${x.jenis === "nama" ? "Nama" : sebut(x.jenis)} ini langsung tidak tampil lagi di HP Anda.</p></div></${Sheet}>`;
}

// ---------- Akun → Akun yang disembunyikan ----------
export function AkunSembunyi() {
  useApp(); const l = akunSembunyi();
  return html`<${SubHeader} title="Akun yang disembunyikan" /><div class="wrap">${l.length ? html`<div class="card lpi-l">${l.map(o => html`<div key=${o}><b>${infoPelaku(o).nama}</b><button type="button" class="btn-s" onClick=${() => sembunyikanAkun(o, false)}>Tampilkan lagi</button></div>`)}</div>`
    : html`<${Empty} icon="users" t="Tidak ada akun yang disembunyikan." />`}</div>`;
}

// ---------- Admin & Mudir: laporan masuk ----------
export function LaporanIsi() {
  useApp(); const boleh = pengurusKabar(); const [l, setL] = useState(null), [galat, setGalat] = useState(false), [tanya, setTanya] = useState(null);
  useEffect(() => {
    if (!boleh) return;
    if (!S.cloud) { try { setL(JSON.parse(localStorage.getItem("mq:lapor-lokal") || "[]")); } catch (e) { setL([]); } return; }
    return dengarTerbaru("laporIsi", "ts", 200, (d, e) => { setGalat(!!e); setL(e ? [] : d || []); });
  }, [boleh]);
  if (!boleh) return html`<${SubHeader} title="Laporan konten" /><div class="wrap"><${Empty} icon="lock" t="Halaman ini khusus Admin dan Mudir." /></div>`;
  const grup = {}; (l || []).forEach(d => { const k = d.jenis + "_" + d.target; (grup[k] ||= { k, d, l: [] }).l.push(d); });
  const daftar = Object.values(grup).sort((a, b) => b.d.ts - a.d.ts);
  const selesai = async (g, hapusIsi) => { setTanya(null);
    try {
      if (hapusIsi && g.d.jenis === "nama") await hapusNama(g.d.target); else if (hapusIsi) { const kol = g.d.jenis === "story" ? "story" : "kabarKomen", x = get(kol, g.d.target); if (x) { if (!await del(kol, g.d.target)) return; if (kol === "story") hapusBerkas(x.foto); } }
      if (S.cloud) for (const d of g.l) await hapusDoc("laporIsi", d.id); else localStorage.setItem("mq:lapor-lokal", JSON.stringify((l || []).filter(x => !g.l.includes(x))));
      setL(v => (v || []).filter(x => !g.l.includes(x))); toast(hapusIsi ? "Isi dihapus dan laporan selesai" : "Laporan ditutup, isinya tetap tampil");
    } catch (e) { toast("Belum tersimpan. Periksa sinyal, lalu coba lagi.", "err"); } };
  return html`<${SubHeader} title="Laporan konten" sub=${l ? (daftar.length ? `${daftar.length} perlu diputuskan` : "Tidak ada laporan") : "Memuat…"} /><div class="wrap">
    ${!l ? html`<${Kerangka} n=${3} />` : galat ? html`<${Empty} icon="alert" t="Laporan belum bisa dibaca. Publish aturan database terbaru di Firebase Console dulu." />` : !daftar.length ? html`<${Empty} icon="check" t="Belum ada komentar, story, atau nama yang dilaporkan." />`
      : daftar.map(g => { const ada = g.d.jenis === "nama" || !!get(g.d.jenis === "story" ? "story" : "kabarKomen", g.d.target), st = g.d.jenis === "story" ? get("story", g.d.target) : null;
        return html`<div class="card lpi-k" key=${g.k}><p class="lpi-a"><b>${g.d.jenis === "nama" ? "Papan kuis" : g.d.dari ? infoPelaku(g.d.dari).nama : "Tidak diketahui"}</b><span>${sebut(g.d.jenis)}, dilaporkan ${waktuRelatif(g.d.ts)}</span></p>
          ${st && st.tipe !== "video" ? html`<img class="lpi-foto" src=${st.foto} alt="Story yang dilaporkan" loading="lazy" />` : null}${g.d.isi ? html`<p class="lpi-isi">${g.d.isi}</p>` : null}
          <ul class="lpi-dari">${g.l.map(d => html`<li><b>${d.alasan}</b> dari ${d.nama}</li>`)}</ul>
          ${ada ? html`<div class="btn-row"><button type="button" class="btn ghost" onClick=${() => selesai(g, false)}>Biarkan</button><button type="button" class="btn danger" onClick=${() => setTanya(g)}>Hapus</button></div>`
            : html`<p class="lpi-cat">Isinya sudah tidak ada.</p><button type="button" class="btn full ghost" onClick=${() => selesai(g, false)}>Tutup laporan</button>`}</div>`; })}
    <${Confirm} open=${!!tanya} danger title=${tanya && tanya.d.jenis === "nama" ? "Hapus nama ini dari papan?" : tanya && tanya.d.jenis === "story" ? "Hapus story ini?" : "Hapus komentar ini?"} text=${tanya && tanya.d.jenis === "nama" ? "Nama dan poinnya hilang dari papan. Bila ia main lagi, namanya bisa muncul kembali." : "Hilang untuk semua akun dan tidak bisa dikembalikan."} yes="Hapus" onYes=${() => selesai(tanya, true)} onNo=${() => setTanya(null)} /></div>`;
}
