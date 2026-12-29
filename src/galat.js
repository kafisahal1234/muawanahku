// v6.18 Pemantauan galat otomatis (keputusan pengguna): kesalahan aplikasi di HP pengguna dicatat diam-diam ke
// mk_galat/<sidik galat>_<perangkat> = { pesan, lokasi, layar, versi, jenis (staff|wali|tamu), akun, hp, n, pertama, ts }
// — satu dokumen per jenis galat per HP (dihitung n kali), dibaca & dihapus hanya oleh Admin (layar laporanGalat),
// dibersihkan server setelah 30 hari. Tanpa isi data santri; batas per HP: 30 kiriman/hari, galat yang sama paling sering 10 menit sekali.
import { useEffect, useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Confirm, Empty, Kerangka } from "./ui.js";
import { S, toast } from "./store.js";
import * as L from "./logic.js";
import { VERSI } from "./s_system.js";
import { dengarTerbaru, tulisDoc, hapusDoc } from "./cloud.js";

const KUNCI_HP = "mq:perangkat", KUNCI_JATAH = "mq:galat-jatah", KUNCI_LOKAL = "mq:galat-lokal", JATAH = 30, JEDA = 10 * 60e3;
const _baru = new Map();
const perangkat = () => { try { let id = localStorage.getItem(KUNCI_HP); if (!id) { id = Math.random().toString(36).slice(2, 10); localStorage.setItem(KUNCI_HP, id); } return id; } catch (e) { return "x"; } };
// galat yang bukan kesalahan aplikasi (jaringan putus, ekstensi browser, pembatalan) tidak dicatat
const ABAI = /ResizeObserver loop|^Script error\.?$|AbortError|The user aborted|Failed to fetch|Load failed|NetworkError|network error|NotAllowedError|play\(\) request was interrupted|The play\(\) request|Quota exceeded|QuotaExceededError|offline|unavailable|permission-denied|Missing or insufficient permissions|timeout/i;
export const namaHP = () => hp();
const hp = () => { const u = navigator.userAgent || ""; const os = /iPhone|iPad/.test(u) ? "iOS " + ((u.match(/OS (\d+)_(\d+)/) || []).slice(1, 3).join(".") || "") : /Android/.test(u) ? "Android " + ((u.match(/Android ([\d.]+)/) || [])[1] || "") : /Windows/.test(u) ? "Windows" : /Mac OS/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "Lainnya";
  const br = /CriOS|Chrome\//.test(u) && !/Edg/.test(u) ? "Chrome" : /Edg/.test(u) ? "Edge" : /Firefox|FxiOS/.test(u) ? "Firefox" : /Safari/.test(u) ? "Safari" : "Browser";
  const pwa = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone ? " · Layar Utama" : "";
  return (os + " · " + br + pwa).slice(0, 80); };
const lokasiDari = st => { const b = String(st || "").split("\n").map(s => s.trim()).find(s => /app\.|\.js/.test(s)) || ""; return b.replace(/https?:\/\/[^/]+\//, "").slice(0, 160); };
export function catatGalat(e, ekstra = {}) {
  try {
    const pesan = String((e && (e.message || e.reason && e.reason.message)) || e || "").replace(/\s+/g, " ").trim().slice(0, 300);
    const stack = String((e && (e.stack || e.reason && e.reason.stack)) || "").slice(0, 2000);
    if (!pesan || (!ekstra.paksa && ABAI.test(pesan)) || /chrome-extension:|moz-extension:|safari-extension:/.test(stack)) return;
    const lokasi = lokasiDari(stack), sig = L.hashTeks(pesan + "|" + lokasi.replace(/:\d+:\d+/g, "")), t = Date.now();
    if (t - (_baru.get(sig) || 0) < JEDA) return; _baru.set(sig, t);
    const hari = new Date().toISOString().slice(0, 10); let j = { h: hari, n: 0 }; try { j = JSON.parse(localStorage.getItem(KUNCI_JATAH) || "null") || j; } catch (x) { }
    if (j.h !== hari) j = { h: hari, n: 0 }; if (j.n >= JATAH) return; j.n++; try { localStorage.setItem(KUNCI_JATAH, JSON.stringify(j)); } catch (x) { }
    const u = nav.user, id = sig + "_" + perangkat(), lama = _hitung.get(id) || 0; _hitung.set(id, lama + 1);
    const d = { pesan, lokasi, stack, layar: String(ekstra.layar || (nav.top ? nav.top.screen : "tab:" + nav.tab) || "").slice(0, 60), versi: VERSI,
      jenis: u ? u.kind : "masuk", akun: u && u.kind !== "tamu" ? String(u.kind === "wali" ? "w_" + u.id : u.id).slice(0, 60) : "", hp: hp(), n: lama + 1, ts: t };
    if (!lama) d.pertama = t;
    if (S.cloud) tulisDoc("galat", id, d).catch(() => { });
    else { try { const l = JSON.parse(localStorage.getItem(KUNCI_LOKAL) || "[]"); l.unshift({ id, ...d }); localStorage.setItem(KUNCI_LOKAL, JSON.stringify(l.slice(0, 50))); } catch (x) { } }
  } catch (x) { }
}
const _hitung = new Map();
let _pasang = false;
export function pasangPemantau() {
  if (_pasang || typeof window === "undefined") return; _pasang = true;
  window.addEventListener("error", ev => { if (ev && ev.error) catatGalat(ev.error); else if (ev && ev.message) catatGalat({ message: ev.message, stack: (ev.filename || "") + ":" + (ev.lineno || 0) }); });
  window.addEventListener("unhandledrejection", ev => { const r = ev && ev.reason; catatGalat(r instanceof Error ? r : { message: "Promise ditolak: " + String((r && (r.message || r.code)) || r).slice(0, 200), stack: (r && r.stack) || "" }); });
  // v9.48 simpanan yang ditolak server (mis. aturan database terbaru belum dipasang) ikut dilaporkan
  window.addEventListener("mq-gagal-tulis", ev => catatGalat({ message: `Data ditolak server saat menyimpan (${ev.koleksi || "?"}: ${ev.detail || "tanpa keterangan"})` }, { paksa: true }));
  pasangUkur();
}
// v9.8 layar yang lambat di HP pengguna (> 1,5 detik sejak diketuk sampai tergambar) ikut dicatat, supaya bisa diperbaiki dari keadaan sebenarnya.
const LAMBAT = 1500;
function pasangUkur() {
  ["go", "replace", "setTab"].forEach(f => { const asli = nav[f]; if (typeof asli !== "function") return;
    nav[f] = (...a) => { const t = performance.now(), layar = f === "setTab" ? "tab:" + a[0] : String(a[0]); let sembunyi = document.hidden; const cek = () => { sembunyi = true; }; document.addEventListener("visibilitychange", cek);
      const h = asli.apply(nav, a);
      requestAnimationFrame(() => requestAnimationFrame(() => { document.removeEventListener("visibilitychange", cek); const d = performance.now() - t; if (!sembunyi && d > LAMBAT && d < 60000) catatGalat({ message: "Layar lambat dibuka: " + layar, stack: `Waktu tampil ${(d / 1000).toFixed(1).replace(".", ",")} detik` }, { layar }); }));
      return h; }; });
}

// ---------------- layar Admin: Laporan Galat ----------------
function useGalat() {
  const [l, setL] = useState(null);
  useEffect(() => {
    if (!S.cloud) { try { setL(JSON.parse(localStorage.getItem(KUNCI_LOKAL) || "[]")); } catch (e) { setL([]); } return; }
    return dengarTerbaru("galat", "ts", 400, (d, e) => setL(e ? [] : d || []));
  }, []);
  return [l, setL];
}
const waktu = ms => { const m = (Date.now() - ms) / 60e3; return m < 1 ? "baru saja" : m < 60 ? Math.floor(m) + " menit lalu" : m < 1440 ? Math.floor(m / 60) + " jam lalu" : L.fmtTgl(L.ymd(new Date(ms))); };
export function LaporanGalat({ tanam }) {
  useApp(); const [l, setL] = useGalat(), [buka, setBuka] = useState(null), [tanya, setTanya] = useState(null);
  const grup = []; (l || []).forEach(d => { const sig = String(d.id).split("_")[0]; let g = grup.find(x => x.sig === sig);
    if (!g) { g = { sig, pesan: d.pesan, lokasi: d.lokasi, stack: d.stack, n: 0, hp: new Set(), akun: new Set(), jenis: new Set(), layar: new Set(), versi: new Set(), ts: 0, docs: [] }; grup.push(g); }
    g.n += d.n || 1; g.hp.add(String(d.id).split("_")[1]); if (d.akun) g.akun.add(d.akun); g.jenis.add(d.jenis); if (d.layar) g.layar.add(d.layar); g.versi.add(d.versi); g.ts = Math.max(g.ts, d.ts || 0); g.docs.push(d); });
  grup.sort((a, b) => b.ts - a.ts);
  const hapusGrup = async g => { for (const d of g.docs) { if (S.cloud) await hapusDoc("galat", d.id).catch(() => { }); }
    if (!S.cloud) { const sisa = (l || []).filter(d => !g.docs.includes(d)); try { localStorage.setItem(KUNCI_LOKAL, JSON.stringify(sisa)); } catch (e) { } setL(sisa); }
    toast("Ditandai selesai"); setBuka(null); };
  const hari = grup.filter(g => Date.now() - g.ts < 864e5).length;
  const JENIS = { staff: "Ustadz", wali: "Wali", tamu: "Tamu", masuk: "Layar masuk" };
  return html`${tanam ? null : html`<${SubHeader} title="Laporan Galat" sub=${l ? `${grup.length} jenis galat, ${hari} dalam 24 jam terakhir` : "Memuat…"} />`}
    <div class=${tanam ? "gl tanam" : "wrap gl"}>
      <p class="gl-info"><${Icon} n="shield" s=${16} /><span>Kesalahan aplikasi di HP pengguna tercatat otomatis (tanpa data santri), dan yang baru dikirim sebagai notifikasi ke akun Admin. Galat yang sudah diperbaiki: ketuk lalu <b>Tandai selesai</b>. Catatan lebih dari 30 hari dihapus sendiri.</span></p>
      ${l === null ? html`<${Kerangka} n=${4} />` : !grup.length ? html`<div class="gl-kosong"><span><${Icon} n="check" s=${26} w=${2.6} /></span><b>Tidak ada galat</b><small>Aplikasi berjalan normal di semua HP.</small></div>`
        : grup.map(g => html`<button type="button" key=${g.sig} class=${"gl-item" + (Date.now() - g.ts < 864e5 ? " baru" : "")} onClick=${() => setBuka(buka === g.sig ? null : g.sig)}>
          <span class="gl-n">${g.n > 999 ? "999+" : g.n}<small>kali</small></span>
          <span class="gl-t"><b>${g.pesan}</b><small>${g.hp.size} HP · ${[...g.jenis].map(j => JENIS[j] || j).join(", ")} · ${waktu(g.ts)}</small>
            ${buka === g.sig ? html`<span class="gl-rinci" onClick=${e => e.stopPropagation()}>
              <span><i>Layar</i>${[...g.layar].slice(0, 6).join(", ") || "—"}</span>
              <span><i>Versi</i>${[...g.versi].join(", ")}</span>
              <span><i>HP</i>${[...new Set(g.docs.map(d => d.hp))].slice(0, 4).join(" | ")}</span>
              ${g.akun.size ? html`<span><i>Akun</i>${[...g.akun].slice(0, 8).join(", ")}${g.akun.size > 8 ? ` +${g.akun.size - 8}` : ""}</span>` : null}
              ${g.lokasi ? html`<span><i>Letak</i><code>${g.lokasi}</code></span>` : null}
              ${g.stack ? html`<details><summary>Rincian teknis (untuk Tim IT)</summary><pre>${g.stack}</pre></details>` : null}
              <span class="gl-aksi"><button type="button" class="btn sm ghost" onClick=${() => { try { navigator.clipboard.writeText(`${g.pesan}\n${g.lokasi}\nVersi ${[...g.versi].join(", ")} · ${g.n} kali · ${g.hp.size} HP\n${g.stack}`); toast("Disalin, kirim ke Tim IT"); } catch (e) { } }}><${Icon} n="copy" s=${16} /> Salin untuk Tim IT</button>
                <button type="button" class="btn sm primary" onClick=${() => setTanya(g)}><${Icon} n="check" s=${16} /> Tandai selesai</button></span></span>` : null}</span></button>`)}
    </div>
    <${Confirm} open=${!!tanya} title="Tandai galat ini selesai?" text="Catatannya dihapus. Bila galat muncul lagi, akan tercatat ulang." yes="Tandai selesai" onYes=${() => { const g = tanya; setTanya(null); hapusGrup(g); }} onNo=${() => setTanya(null)} />`;
}
