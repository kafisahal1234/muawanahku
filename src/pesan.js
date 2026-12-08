// Pesan (DM) gaya Instagram — hanya tulisan (tanpa foto/video). Ustadz/staf ke semua akun; wali hanya ke ustadz/staf, tidak ke sesama wali (keputusan pengguna); pesan > 60 hari dihapus server;
// isi pesan PRIBADI: hanya pengirim & penerima yang bisa membaca (rules: pelaku ada di `anggota`).
// Data: mk_dm/<id> {anggota:[a,b], obrolan:"a__b" (urut), dari, ke, teks ≤ 1000, ts, dibaca?, story?, storyFoto?, balas?{id,dari,teks≤120}, suka?{<pelaku>: emoji}}
// "Balas cerita": pesan dengan `story` + `storyFoto` (gambar kecil ≤ 25 KB) seperti Instagram.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Confirm, Empty, TahanKembali } from "./ui.js";
import { S, all, get, put, del, toast, uid, dengarPesan } from "./store.js";
import * as L from "./logic.js";
import { FotoAv } from "./common.js";
import { pelaku, infoPelaku, waktuRelatif } from "./kabar.js";
import * as KB from "./kabar.js";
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

// ======== Ruang obrolan (v6.2 gaya Instagram) ========
// ketuk dua kali = ❤ · tekan lama = reaksi + Balas/Salin/Batalkan kirim · geser kanan = balas · emoji saja = besar tanpa gelembung
export const REAKSI = ["❤️", "😂", "😮", "😢", "🙏", "👍"];
const EMOJI_CEPAT = ["😊", "🤲", "🙏", "❤️", "👍", "😂", "🥰", "MasyaAllah", "Barakallah", "Aamiin", "Alhamdulillah", "Jazakallah khairan"];
const tglPisah = ms => { const t = ymdWib(ms), T = L.today(); return t === T ? "Hari ini" : t === L.addDays(T, -1) ? "Kemarin" : L.fmtTgl ? L.fmtTgl(t) : t; };
const jam = ms => new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(":", ".");
const emojiSaja = t => { const s = String(t || "").trim(); if (!s || s.length > 16) return false; try { return /^(\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|\s)+$/u.test(s) && /\p{Extended_Pictographic}/u.test(s); } catch (e) { return false; } };
export async function reaksiPesan(m, emo) {
  const p = pelaku(); if (!p || !m || !m.anggota || !m.anggota.includes(p)) return;
  const suka = { ...(m.suka || {}) }; if (suka[p] === emo || !emo) delete suka[p]; else suka[p] = emo;
  const { id, ...isi } = m; await put("dm", id, { ...isi, suka });
}
function MsgBaris({ m, k, l, saya, i, onAksi, onBalas, onSuka }) {
  const milik = m.dari === saya, sblm = l[k - 1], ssdh = l[k + 1], dekat = (a, b) => a && b && a.dari === b.dari && Math.abs((b.ts || 0) - (a.ts || 0)) < 60 * 60e3 && ymdWib(a.ts) === ymdWib(b.ts);
  const awal = !dekat(sblm, m), akhir = !dekat(m, ssdh), besar = !m.story && !m.balas && emojiSaja(m.teks), reaksi = Object.entries(m.suka || {});
  const ref = useRef(null), g = useRef(null), [dx, setDx] = useState(0), [hati, setHati] = useState(0);
  const turun = e => { g.current = { x: e.clientX, y: e.clientY, t: Date.now(), lama: setTimeout(() => { if (g.current && !g.current.geser) { g.current.batal = true; if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) { } onAksi(m, ref.current); } }, 430) }; };
  const gerak = e => { const s = g.current; if (!s) return; const x = e.clientX - s.x, y = e.clientY - s.y; if (!s.geser && Math.abs(x) > 10 && Math.abs(x) > Math.abs(y) * 1.5 && x > 0) { s.geser = true; clearTimeout(s.lama); }
    if (Math.abs(y) > 12 && !s.geser) clearTimeout(s.lama); if (s.geser) setDx(Math.min(72, Math.max(0, x))); };
  const naik = () => { const s = g.current; g.current = null; if (!s) return; clearTimeout(s.lama); if (s.geser) { if (dx > 48) { onBalas(m); if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) { } } setDx(0); return; }
    if (s.batal) return; const kini = Date.now(); if (ref.current && kini - (ref.current._ketuk || 0) < 300) { ref.current._ketuk = 0; onSuka(m); setHati(kini); } else if (ref.current) ref.current._ketuk = kini; };
  const kls = "dm-msg" + (milik ? " saya" : "") + (awal ? " awal" : "") + (akhir ? " akhir" : "") + (reaksi.length ? " berreaksi" : "");
  return html`<div class=${kls}>
    ${!milik ? html`<span class="dm-av">${akhir ? html`<${FotoAv} src=${i.foto} nama=${i.nama} size=${28} />` : null}</span>` : null}
    <div class="dm-gel-w" style=${dx ? `transform:translateX(${dx}px)` : ""}>
      ${dx ? html`<span class="dm-balas-ic" style=${`opacity:${Math.min(1, dx / 48)}`}><${Icon} n="reply" s=${18} w=${2.2} /></span>` : null}
      ${m.balas ? html`<div class="dm-kutip"><small>${milik ? (m.balas.dari === saya ? "Anda membalas diri sendiri" : `Anda membalas ${i.nama}`) : (m.balas.dari === saya ? "Membalas Anda" : `${i.nama} membalas`)}</small><span>${m.balas.teks}</span></div>` : null}
      ${m.story ? html`<div class="dm-story"><small>${milik ? `Anda membalas story ${i.nama}` : "Membalas story Anda"}</small>${m.storyFoto ? html`<img src=${m.storyFoto} alt="Story" />` : html`<span class="dm-story-hilang">Story tidak tersedia lagi</span>`}</div>` : null}
      <p ref=${ref} class=${"dm-gel" + (besar ? " besar" : "")} title=${jam(m.ts)} onPointerDown=${turun} onPointerMove=${gerak} onPointerUp=${naik} onPointerCancel=${() => { if (g.current) clearTimeout(g.current.lama); g.current = null; setDx(0); }}
        onContextMenu=${e => { e.preventDefault(); onAksi(m, ref.current); }}>${m.teks}${hati ? html`<i key=${hati} class="dm-hati-anim" aria-hidden="true">❤️</i>` : null}</p>
      ${reaksi.length ? html`<button type="button" class="dm-reaksi" aria-label="Reaksi" onClick=${() => onAksi(m, ref.current)}>${[...new Set(reaksi.map(r => r[1]))].join("")}${reaksi.length > 1 ? html`<b>${reaksi.length}</b>` : null}</button>` : null}
    </div></div>`;
}
export function PesanObrolan({ dengan }) {
  useApp(); usePendengarPesan();
  const saya = pelaku(), i = infoPelaku(dengan), l = isiObrolan(dengan), [teks, setTeks] = useState(""), [kirim, setKirim] = useState(false), [batal, setBatal] = useState(null);
  const [aksi, setAksi] = useState(null), [balas, setBalas] = useState(null), [emo, setEmo] = useState(false), bawah = useRef(null), isiRef = useRef(null), inRef = useRef(null), ruang = useRef(null);
  // tandai dibaca (pesan masuk yang belum dibaca)
  const belum = l.filter(m => m.ke === saya && !m.dibaca).map(m => m.id).join(",");
  useEffect(() => { if (!belum) return; l.filter(m => m.ke === saya && !m.dibaca).forEach(m => put("dm", m.id, { ...m, dibaca: Date.now(), id: undefined })); }, [belum]);
  useEffect(() => { const el = bawah.current; el && el.scrollIntoView({ block: "end" }); }, [l.length]);
  // papan ketik HP: tinggi ruang obrolan mengikuti layar yang terlihat → kotak ketik selalu tepat di atas papan ketik
  useEffect(() => { const vv = window.visualViewport; if (!vv) return; const f = () => { const r = ruang.current; if (!r) return; r.style.height = vv.height + "px"; r.style.transform = `translateY(${vv.offsetTop}px)`; const el = bawah.current; el && el.scrollIntoView({ block: "end" }); };
    vv.addEventListener("resize", f); vv.addEventListener("scroll", f); f(); return () => { vv.removeEventListener("resize", f); vv.removeEventListener("scroll", f); }; }, []);
  useEffect(() => () => { const a = document.activeElement; if (a && a.blur && a.closest && a.closest(".dm-in")) a.blur(); window.dispatchEvent(new Event("mq-rapikan")); }, []);
  const tinggi = el => { if (!el) return; el.style.height = "auto"; el.style.height = Math.min(120, el.scrollHeight) + "px"; };
  const kirimKu = async t => { const isi = t != null ? t : teks; if (kirim || !String(isi).trim()) return; setKirim(true);
    const ex = balas ? { balas: { id: balas.id, dari: balas.dari, teks: String(balas.teks || "").slice(0, 120) } } : null;
    if (await kirimPesan(dengan, isi, ex)) { if (t == null) { setTeks(""); setTimeout(() => tinggi(inRef.current), 0); } setBalas(null); }
    setKirim(false); };
  const akhirSaya = [...l].reverse().find(m => m.dari === saya), boleh = bolehKirim(saya, dengan);
  const keBalas = m => { setBalas(m); setAksi(null); setTimeout(() => inRef.current && inRef.current.focus(), 30); };
  let hariLalu = "", tsLalu = 0;
  return html`<div class="ig dm dm-ruang" ref=${ruang}>
    <header class="ig-top dm-kepala"><button type="button" class="ig-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${26} w=${2.2} /></button>
      <button type="button" class="dm-siapa" onClick=${e => KB.bukaProfil(dengan, e)}><${FotoAv} src=${i.foto} nama=${i.nama} size=${36} /><span><b>${i.nama}</b><small>${i.peran}</small></span></button></header>
    <div class="dm-isi" ref=${isiRef}>
      <div class="dm-profil"><${FotoAv} src=${i.foto} nama=${i.nama} size=${88} /><b>${i.nama}</b><small>${i.peran} · MuawanahQu</small>
        <button type="button" class="dm-lihat-profil" onClick=${e => KB.bukaProfil(dengan, e)}>Lihat profil</button>
        <span class="dm-privat"><${Icon} n="lock" s=${13} /> Pesan hanya bisa dibaca Anda dan ${i.nama}</span></div>
      ${l.map((m, k) => { const h = ymdWib(m.ts), pisah = h !== hariLalu || (m.ts || 0) - tsLalu > 60 * 60e3; hariLalu = h; tsLalu = m.ts || 0;
        return html`${pisah ? html`<p class="dm-hari">${tglPisah(m.ts)} ${jam(m.ts)}</p>` : null}
          <${MsgBaris} key=${m.id} m=${m} k=${k} l=${l} saya=${saya} i=${i} onAksi=${(x, el) => setAksi({ m: x, el })} onBalas=${keBalas} onSuka=${x => { if ((x.suka || {})[saya] !== "❤️") reaksiPesan(x, "❤️"); }} />
          ${m.dari === saya && akhirSaya && akhirSaya.id === m.id ? html`<small class="dm-status">${m.dibaca ? "Dilihat" : "Terkirim"}</small>` : null}`; })}
      <i ref=${bawah}></i>
    </div>
    ${!boleh ? html`<p class="dm-tutup">${privatKabar(dengan) ? "Ustadz ini tidak menerima pesan dari wali di Kabar. Hubungi lewat Akun → Hubungi ustadz." : "Pesan antar wali santri tidak tersedia. Silakan hubungi ustadz/staf."}</p>`
      : html`<div class="dm-bawah">
        ${balas ? html`<div class="dm-balas-pra"><span><b>Membalas ${balas.dari === saya ? "diri sendiri" : i.nama}</b><small>${balas.teks}</small></span><button type="button" class="ig-ib" aria-label="Batal membalas" onClick=${() => setBalas(null)}><${Icon} n="x" s=${18} w=${2.2} /></button></div>` : null}
        ${emo ? html`<div class="dm-emo">${EMOJI_CEPAT.map(x => html`<button type="button" class=${x.length > 3 ? "kata" : ""} onMouseDown=${e => e.preventDefault()} onClick=${() => { const t = (teks ? teks + (x.length > 3 ? " " : "") : "") + x; setTeks(t); setTimeout(() => { tinggi(inRef.current); inRef.current && inRef.current.focus(); }, 0); }}>${x}</button>`)}</div>` : null}
        <div class="dm-in"><button type="button" class=${"dm-in-emo" + (emo ? " on" : "")} aria-label="Emoji & ucapan cepat" onMouseDown=${e => e.preventDefault()} onClick=${() => setEmo(v => !v)}><${Icon} n="smile" s=${22} w=${2} /></button>
          <textarea ref=${inRef} rows="1" maxlength=${MAKS_PESAN} placeholder="Kirim pesan…" value=${teks} onInput=${e => { setTeks(e.target.value); tinggi(e.target); }}
            onKeyDown=${e => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); kirimKu(); } }}></textarea>
          ${teks.trim() ? html`<button type="button" class="dm-kirim" aria-label="Kirim" disabled=${kirim} onMouseDown=${e => e.preventDefault()} onClick=${() => kirimKu()}><${Icon} n="send" s=${19} w=${2.3} /></button>`
            : html`<button type="button" class="dm-in-hati" aria-label="Kirim ❤️" disabled=${kirim} onClick=${() => kirimKu("❤️")}><${Icon} n="heart" s=${24} w=${2} /></button>`}</div></div>`}
    ${aksi ? html`<div class="dm-aksi-bg" onClick=${e => { if (e.target === e.currentTarget) setAksi(null); }}>
      <div class="dm-aksi" role="dialog" aria-label="Pilihan pesan"><${TahanKembali} onBack=${() => setAksi(null)} />
        <div class="dm-aksi-reaksi">${REAKSI.map(x => html`<button type="button" class=${(aksi.m.suka || {})[saya] === x ? "on" : ""} onClick=${() => { reaksiPesan(aksi.m, x); setAksi(null); }}>${x}</button>`)}</div>
        <p class="dm-aksi-isi">${aksi.m.teks}</p>
        ${Object.keys(aksi.m.suka || {}).length ? html`<div class="dm-aksi-siapa">${Object.entries(aksi.m.suka).map(([p, e]) => html`<span>${e} ${p === saya ? "Anda" : infoPelaku(p).nama}</span>`)}</div>` : null}
        <div class="dm-aksi-menu">
          ${boleh ? html`<button type="button" onClick=${() => keBalas(aksi.m)}><${Icon} n="reply" s=${19} />Balas</button>` : null}
          <button type="button" onClick=${() => { try { navigator.clipboard.writeText(aksi.m.teks); toast("Pesan disalin"); } catch (e) { } setAksi(null); }}><${Icon} n="copy" s=${19} />Salin</button>
          ${aksi.m.dari === saya ? html`<button type="button" class="merah" onClick=${() => { setBatal(aksi.m); setAksi(null); }}><${Icon} n="trash" s=${19} />Batalkan kirim</button>` : null}
        </div></div></div>` : null}
    <${Confirm} open=${!!batal} danger title="Batalkan kirim?" text="Pesan ini akan dihapus untuk Anda dan penerima." yes="Batalkan kirim" onYes=${async () => { const m = batal; setBatal(null); await del("dm", m.id); toast("Pesan dibatalkan"); }} onNo=${() => setBatal(null)} />
  </div>`;
}
