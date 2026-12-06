// Pesan (DM) gaya Instagram — hanya tulisan (tanpa foto/video). Ustadz/staf ke semua akun; wali hanya ke ustadz/staf, tidak ke sesama wali (keputusan pengguna); pesan > 60 hari dihapus server;
// isi pesan PRIBADI: hanya pengirim & penerima yang bisa membaca (rules: pelaku ada di `anggota`).
// Data: mk_dm/<id> {anggota:[a,b], obrolan:"a__b" (urut), dari, ke, teks ≤ 1000, ts, dibaca?, story?, storyFoto?}
// "Balas cerita": pesan dengan `story` + `storyFoto` (gambar kecil ≤ 25 KB) seperti Instagram.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Confirm, Empty } from "./ui.js";
import { S, all, get, put, del, toast, uid, dengarPesan } from "./store.js";
import * as L from "./logic.js";
import { FotoAv } from "./common.js";
import { pelaku, infoPelaku, waktuRelatif } from "./kabar.js";
import { ymdWib } from "./waktu.js";

export const MAKS_PESAN = 1000;
export const kunciObrolan = (a, b) => [a, b].sort().join("__");
const lawan = (m, saya) => (m.dari === saya ? m.ke : m.dari);
// semua pesan milik akun ini (pesan akun lain yang mungkin tersisa di memori HP diabaikan)
export function pesanSaya() { const p = pelaku(); return p ? all("dm").filter(m => Array.isArray(m.anggota) && m.anggota.includes(p)) : []; }
export const belumDibaca = () => { const p = pelaku(); return pesanSaya().filter(m => m.ke === p && !m.dibaca).length; };
export function daftarObrolan() {
  const p = pelaku(), per = new Map();
  pesanSaya().forEach(m => { const k = lawan(m, p), o = per.get(k) || { dengan: k, akhir: null, baru: 0 }; if (!o.akhir || (m.ts || 0) > (o.akhir.ts || 0)) o.akhir = m; if (m.ke === p && !m.dibaca) o.baru++; per.set(k, o); });
  return [...per.values()].sort((a, b) => (b.akhir.ts || 0) - (a.akhir.ts || 0));
}
export const isiObrolan = dengan => { const p = pelaku(), k = kunciObrolan(p, dengan); return pesanSaya().filter(m => m.obrolan === k).sort((a, b) => (a.ts || 0) - (b.ts || 0)); };
// v5.87: ustadz boleh menyembunyikan akunnya dari wali di Kabar (profil.privatKabar) — wali tidak melihat & tidak bisa mengirim pesan
export const privatKabar = id => !!id && !String(id).startsWith("w_") && !!(get("profil", id) || {}).privatKabar;
export const bolehKirim = (p, ke) => !(String(p).startsWith("w_") && (String(ke).startsWith("w_") || privatKabar(ke)));
export async function kirimPesan(ke, teks, extra) {
  const p = pelaku(), t = String(teks || "").replace(/[ \t]+/g, " ").trim();
  if (!p || !ke || ke === p || !t) return false;
  if (!bolehKirim(p, ke)) { toast(privatKabar(ke) ? "Ustadz ini tidak menerima pesan dari wali di Kabar." : "Wali santri hanya bisa mengirim pesan ke ustadz/staf.", "err"); return false; }
  if (t.length > MAKS_PESAN) { toast(`Pesan maksimal ${MAKS_PESAN} huruf.`, "err"); return false; }
  return put("dm", uid("dm"), { anggota: [p, ke].sort(), obrolan: kunciObrolan(p, ke), dari: p, ke, teks: t, ts: Date.now(), ...(L.blazeAktif() ? { hapusPada: Date.now() + 60 * 864e5 } : {}), ...(extra || {}) }); // hapusPada: dihapus otomatis (TTL) setelah 60 hari
}
// Pendengar pesan khusus akun yang masuk (kueri tersaring `anggota` — rules menolak kueri tanpa saringan)
export function usePendengarPesan() {
  const p = pelaku();
  useEffect(() => { dengarPesan(p); }, [p, S.mode, S.ready]);
}
// semua akun untuk "Pesan baru": ustadz/staf aktif + wali santri yang terbaca di HP ini
function semuaKontak() {
  // wali hanya bisa mengirim ke ustadz/staf (keputusan pengguna); ustadz/staf bisa ke semua akun
  const p = pelaku(), staf = L.STAFF.filter(g => !g.hapus && !g.nonaktif && !(p.startsWith("w_") && privatKabar(g.id))).map(g => g.id), wali = p.startsWith("w_") ? [] : L.santriList().map(s => "w_" + s.id);
  return [...staf, ...wali].filter(x => x !== p).map(x => ({ id: x, ...infoPelaku(x) }));
}
const ringkas = (m, saya) => (m.story ? (m.dari === saya ? "Anda membalas story" : "Membalas story Anda") + " · " : (m.dari === saya ? "Anda: " : "")) + String(m.teks || "").replace(/\s+/g, " ");

// ======== Daftar pesan (dibuka dari ikon pesan di kepala Kabar) ========
export function DaftarPesan() {
  useApp(); usePendengarPesan();
  const [cari, setCari] = useState(""), saya = pelaku(), ob = daftarObrolan(), q = cari.trim().toLowerCase();
  const kontak = q ? semuaKontak().filter(k => k.nama.toLowerCase().includes(q) || (k.peran || "").toLowerCase().includes(q)).slice(0, 40) : [];
  const obF = q ? ob.filter(o => infoPelaku(o.dengan).nama.toLowerCase().includes(q)) : ob;
  return html`<div class="ig dm">
    <header class="ig-top"><button type="button" class="ig-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${26} w=${2.2} /></button><b>Pesan</b>
      <span class="ig-top-r"><button type="button" class="ig-ib" aria-label="Pesan baru" onClick=${() => nav.go("pesanBaru")}><${Icon} n="edit" s=${24} w=${2} /></button></span></header>
    <label class="dm-cari"><${Icon} n="search" s=${18} /><input type="search" placeholder="Cari" value=${cari} onInput=${e => setCari(e.target.value)} /></label>
    ${q && kontak.length ? html`<h4 class="dm-sub">Akun</h4>${kontak.map(k => html`<button type="button" key=${k.id} class="dm-row" onClick=${() => nav.go("pesanObrolan", { dengan: k.id })}><${FotoAv} src=${k.foto} nama=${k.nama} size=${52} /><span class="dm-t"><b>${k.nama}</b><small>${k.peran}</small></span></button>`)}` : null}
    ${q && !kontak.length && !obF.length ? html`<p class="dm-kosong-k">Tidak ada akun bernama "${cari}".</p>` : null}
    ${q && obF.length ? html`<h4 class="dm-sub">Obrolan</h4>` : null}
    ${obF.length ? obF.map(o => { const i = infoPelaku(o.dengan), m = o.akhir;
        return html`<button type="button" key=${o.dengan} class=${"dm-row" + (o.baru ? " baru" : "")} onClick=${() => nav.go("pesanObrolan", { dengan: o.dengan })}><${FotoAv} src=${i.foto} nama=${i.nama} size=${56} />
          <span class="dm-t"><b>${i.nama}</b><small><span class="dm-cuplik">${ringkas(m, saya)}</span><span class="dm-wkt">· ${waktuRelatif(m.ts)}</span></small></span>${o.baru ? html`<i class="dm-titik" aria-label=${o.baru + " pesan baru"}></i>` : null}</button>`; })
      : !q ? html`<div class="igp-kosong"><span><${Icon} n="send" s=${32} /></span><b>Pesan Anda</b><small>${nav.user && nav.user.kind === "wali" ? "Kirim pesan tulisan ke ustadz atau staf pondok." : "Kirim pesan tulisan ke ustadz, staf, atau wali santri."} Pesan hanya bisa dibaca Anda dan penerima.</small>
          <button type="button" class="dm-mulai" onClick=${() => nav.go("pesanBaru")}>Kirim pesan</button></div>` : null}
  </div>`;
}

// ======== Pesan baru: pilih akun ========
export function PesanBaru() {
  useApp();
  const [cari, setCari] = useState(""), q = cari.trim().toLowerCase(), l = semuaKontak().filter(k => !q || k.nama.toLowerCase().includes(q) || (k.peran || "").toLowerCase().includes(q));
  const staf = l.filter(k => !k.wali), wali = l.filter(k => k.wali);
  const baris = k => html`<button type="button" key=${k.id} class="dm-row" onClick=${() => nav.replace("pesanObrolan", { dengan: k.id })}><${FotoAv} src=${k.foto} nama=${k.nama} size=${48} /><span class="dm-t"><b>${k.nama}</b><small>${k.peran}</small></span></button>`;
  return html`<div class="ig dm">
    <header class="ig-top"><button type="button" class="ig-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${26} w=${2.2} /></button><b>Pesan baru</b><span class="ig-top-r"></span></header>
    <label class="dm-cari dm-ke"><span>Ke:</span><input type="search" placeholder="Cari nama…" value=${cari} onInput=${e => setCari(e.target.value)} autoFocus /></label>
    ${staf.length ? html`<h4 class="dm-sub">Ustadz & staf</h4>${staf.slice(0, 120).map(baris)}` : null}
    ${wali.length ? html`<h4 class="dm-sub">Wali santri</h4>${wali.slice(0, q ? 120 : 60).map(baris)}${!q && wali.length > 60 ? html`<p class="dm-kosong-k">Ketik nama untuk mencari wali lainnya.</p>` : null}` : null}
    ${!l.length ? html`<p class="dm-kosong-k">Tidak ada akun bernama "${cari}".</p>` : null}
  </div>`;
}

// ======== Ruang obrolan ========
const tglPisah = ms => { const t = ymdWib(ms), T = L.today(); return t === T ? "Hari ini" : t === L.addDays(T, -1) ? "Kemarin" : L.fmtTgl ? L.fmtTgl(t) : t; };
const jam = ms => new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(":", ".");
export function PesanObrolan({ dengan }) {
  useApp(); usePendengarPesan();
  const saya = pelaku(), i = infoPelaku(dengan), l = isiObrolan(dengan), [teks, setTeks] = useState(""), [kirim, setKirim] = useState(false), [batal, setBatal] = useState(null), bawah = useRef(null), inRef = useRef(null), tekan = useRef(0);
  // tandai dibaca (pesan masuk yang belum dibaca)
  const belum = l.filter(m => m.ke === saya && !m.dibaca).map(m => m.id).join(",");
  useEffect(() => { if (!belum) return; l.filter(m => m.ke === saya && !m.dibaca).forEach(m => put("dm", m.id, { ...m, dibaca: Date.now(), id: undefined })); }, [belum]);
  useEffect(() => { const el = bawah.current; el && el.scrollIntoView({ block: "end" }); }, [l.length]);
  useEffect(() => () => { const a = document.activeElement; if (a && a.blur && a.closest && a.closest(".dm-in")) a.blur(); window.dispatchEvent(new Event("mq-rapikan")); }, []);
  const kirimKu = async () => { if (kirim || !teks.trim()) return; setKirim(true); if (await kirimPesan(dengan, teks)) setTeks(""); setKirim(false); };
  const akhirSaya = [...l].reverse().find(m => m.dari === saya);
  let hariLalu = "";
  return html`<div class="ig dm dm-ruang">
    <header class="ig-top dm-kepala"><button type="button" class="ig-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${26} w=${2.2} /></button>
      <span class="dm-siapa"><${FotoAv} src=${i.foto} nama=${i.nama} size=${34} /><span><b>${i.nama}</b><small>${i.peran}</small></span></span></header>
    <div class="dm-isi">
      <div class="dm-profil"><${FotoAv} src=${i.foto} nama=${i.nama} size=${84} /><b>${i.nama}</b><small>${i.peran} · MuawanahQu</small><span class="dm-privat"><${Icon} n="lock" s=${13} /> Pesan hanya bisa dibaca Anda dan ${i.nama}</span></div>
      ${l.map((m, k) => { const milik = m.dari === saya, h = ymdWib(m.ts), pisah = h !== hariLalu; hariLalu = h; const lanjut = l[k + 1] && l[k + 1].dari === m.dari && ymdWib(l[k + 1].ts) === h;
        return html`${pisah ? html`<p class="dm-hari">${tglPisah(m.ts)}</p>` : null}
          <div key=${m.id} class=${"dm-msg" + (milik ? " saya" : "") + (lanjut ? " lanjut" : "")}>
            ${!milik ? html`<span class="dm-av">${lanjut ? null : html`<${FotoAv} src=${i.foto} nama=${i.nama} size=${26} />`}</span>` : null}
            <div class="dm-gel-w">
              ${m.story ? html`<div class="dm-story"><small>${milik ? `Anda membalas story ${i.nama}` : "Membalas story Anda"}</small>${m.storyFoto ? html`<img src=${m.storyFoto} alt="Story" />` : html`<span class="dm-story-hilang">Story tidak tersedia lagi</span>`}</div>` : null}
              <p class="dm-gel" title=${jam(m.ts)} onPointerDown=${() => { tekan.current = Date.now(); }} onPointerUp=${() => { if (milik && Date.now() - tekan.current > 450) setBatal(m); }} onContextMenu=${e => { if (milik) { e.preventDefault(); setBatal(m); } }}>${m.teks}<time>${jam(m.ts)}</time></p>
              ${milik && akhirSaya && akhirSaya.id === m.id ? html`<small class="dm-status">${m.dibaca ? "Dilihat" : "Terkirim"}</small>` : null}
            </div></div>`; })}
      <i ref=${bawah}></i>
    </div>
    ${!bolehKirim(saya, dengan) ? html`<p class="dm-tutup">${privatKabar(dengan) ? "Ustadz ini tidak menerima pesan dari wali di Kabar. Hubungi lewat Akun → Hubungi ustadz." : "Pesan antar wali santri tidak tersedia. Silakan hubungi ustadz/staf."}</p>` : html`<div class="dm-in"><textarea ref=${inRef} rows="1" maxlength=${MAKS_PESAN} placeholder="Kirim pesan…" value=${teks}
        onInput=${e => { setTeks(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(120, e.target.scrollHeight) + "px"; }}
        onKeyDown=${e => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); kirimKu(); } }}></textarea>
      ${teks.trim() ? html`<button type="button" class="dm-kirim" disabled=${kirim} onMouseDown=${e => e.preventDefault()} onClick=${kirimKu}>Kirim</button>` : null}</div>`}
    <${Confirm} open=${!!batal} danger title="Batalkan kirim?" text="Pesan ini akan dihapus untuk Anda dan penerima." yes="Batalkan kirim" onYes=${async () => { const m = batal; setBatal(null); await del("dm", m.id); toast("Pesan dibatalkan"); }} onNo=${() => setBatal(null)} />
  </div>`;
}
