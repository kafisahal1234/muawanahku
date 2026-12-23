// v8.93 Penilaian aplikasi (keputusan pengguna 22 Des 2026): bintang 1–5 + ulasan, untuk siapa saja (tamu, wali, ustadz), satu per HP dan bisa diubah.
// mk_ulasan/<uid anonim> {bintang, teks ≤500, nama ≤60, jenis tamu|wali|staff, versi, status tunggu|tampil|sembunyi, balas?, ts, ubah (jam server)}.
// Rata-rata & ulasan yang tampil dibaca dari mk_ulasanRingkas/ringkas, dihitung server tiap 5 menit (tools/notif/ulasan.mjs). Tulisan tampil setelah disetujui Admin.
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Btn, Seg, Kerangka } from "./ui.js";
import { S, toast, segarkanTampilan } from "./store.js";
import { me } from "./common.js";
import { dengarDoc, dengarTerbaru, tulisUlasan, aturUlasan, uidSaya } from "./cloud.js";
import { waktuRelatif } from "./kabar.js";
import { identitasTamu } from "./tamu_id.js";
import { VERSI } from "./s_system.js";
import { ringkasUlasan } from "../tools/notif/ulasan.mjs";

const KU = "mq:ulasan-ku", KL = "mq:ulasan-lokal", SEBUT = ["", "Kurang", "Cukup", "Lumayan", "Bagus", "Bagus sekali"];
const baca = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const jenisKu = () => { const u = nav.user; return !u || u.kind === "tamu" ? "tamu" : u.kind === "wali" ? "wali" : "staff"; };
const JENIS = { staff: "Ustadz", wali: "Wali santri", tamu: "Pengunjung" };
export const sudahMenilai = () => !!baca(KU);
function useRingkas() {
  const [r, setR] = useState(undefined);
  useEffect(() => { if (!S.cloud) { setR(ringkasUlasan(baca(KL))); return; } return dengarDoc("ulasanRingkas", "ringkas", (d, e) => setR(e ? null : d || ringkasUlasan({}))); }, [S.cloud ? 1 : 0, S.cloud ? 0 : S.ver]);
  return r;
}
export function Bintang5({ v, s = 18, onPilih }) {
  return onPilih ? html`<div class="ul-pilih" role="radiogroup" aria-label="Pilih bintang">${[1, 2, 3, 4, 5].map(i => html`<button type="button" key=${i} role="radio" aria-checked=${v === i} aria-label=${`${i} bintang, ${SEBUT[i]}`} class=${i <= v ? "on" : ""} onClick=${() => onPilih(i)}><${Icon} n="star" s=${s} w=${1.7} /></button>`)}</div>`
    : html`<span class="ul-bt" role="img" aria-label=${`${v} dari 5 bintang`}>${[1, 2, 3, 4, 5].map(i => html`<i class=${i <= Math.round(v) ? "on" : ""}><${Icon} n="star" s=${s} w=${1.8} /></i>`)}</span>`;
}
// ajakan di Beranda tamu: bintangnya langsung bisa diketuk
export function AjakNilai() {
  useApp(); if (sudahMenilai()) return null;
  return html`<section class="ul-ajak"><h2>Bagaimana aplikasi ini menurut Anda?</h2><${Bintang5} v=${0} s=${34} onPilih=${b => nav.go("ulasan", { b })} /></section>`;
}
export function Ulasan({ b }) {
  useApp(); const r = useRingkas(), ku = baca(KU), j = jenisKu(), m = j === "staff" ? me() : null;
  const [v, setV] = useState(b || 0), [teks, setTeks] = useState(ku ? ku.teks : ""), [nama, setNama] = useState(j === "tamu" ? (ku ? ku.nama : (identitasTamu() || {}).nama || "") : ""), [sibuk, setSibuk] = useState(false), [ubah, setUbah] = useState(!ku || !!b);
  const kirim = async () => {
    setSibuk(true); const d = { bintang: v, teks: teks.trim().slice(0, 500), nama: (j === "staff" ? (m && m.nama) || "Ustadz" : j === "wali" ? "Wali santri" : nama.trim() || "Tamu").slice(0, 60), jenis: j, versi: VERSI.slice(0, 12), status: "tunggu", ts: Date.now() };
    try { if (S.cloud) await tulisUlasan(d); else tulis(KL, { ...(baca(KL) || {}), saya: { ...d, ubah: d.ts } }); tulis(KU, d); setUbah(false); toast("Terima kasih, penilaian Anda tersimpan"); segarkanTampilan(); }
    catch (e) { toast(e && e.code === "permission-denied" ? "Penilaian belum bisa disimpan. Coba lagi nanti." : (e && e.message) || "Penilaian belum bisa disimpan.", "err"); }
    setSibuk(false);
  };
  const total = r ? r.n : 0;
  return html`<${SubHeader} title="Penilaian aplikasi" /><div class="wrap ul">
    ${r === undefined ? html`<div class="ul-ring"><${Kerangka} n=${2} /></div>` : total ? html`<section class="ul-ring"><div class="ul-angka"><b>${r.rata.toLocaleString("id-ID", { minimumFractionDigits: 1 })}</b><${Bintang5} v=${r.rata} /><small>${total.toLocaleString("id-ID")} penilaian</small></div>
      <div class="ul-bar">${[5, 4, 3, 2, 1].map(i => html`<div key=${i} aria-label=${`${i} bintang: ${r.b[i - 1]}`}><span>${i}</span><i><em style=${`transform:scaleX(${r.b[i - 1] / total})`}></em></i></div>`)}</div></section>` : null}
    <section class="ul-form">${!ubah && ku ? html`<h2>Penilaian Anda</h2><${Bintang5} v=${ku.bintang} s=${28} />${ku.teks ? html`<p class="ul-teks">${ku.teks}</p><small>Ulasan tampil untuk semua orang setelah disetujui Admin.</small>` : null}<button type="button" class="ul-ubah" onClick=${() => { setV(ku.bintang); setUbah(true); }}>Ubah penilaian</button>`
      : html`<h2>Bagaimana aplikasi ini menurut Anda?</h2><${Bintang5} v=${v} s=${40} onPilih=${setV} /><p class="ul-sebut" aria-live="polite">${v ? SEBUT[v] : "Ketuk bintangnya"}</p>
        ${v ? html`<label class="ul-l">Ulasan (boleh kosong)<textarea class="in" rows="4" maxlength="500" value=${teks} placeholder=${v >= 4 ? "Apa yang paling Anda suka?" : "Apa yang perlu kami perbaiki?"} onInput=${e => setTeks(e.target.value)}></textarea></label>
          ${j === "tamu" ? html`<label class="ul-l">Nama (boleh kosong)<input class="in" maxlength="40" value=${nama} autocomplete="name" onInput=${e => setNama(e.target.value)} /></label>` : null}
          <${Btn} disabled=${sibuk} onClick=${kirim}>${sibuk ? "Menyimpan…" : "Kirim penilaian"}</${Btn}><small>${teks.trim() ? "Ulasan tampil untuk semua orang setelah disetujui Admin." : "Hanya bintangnya yang dihitung."}</small>` : null}`}</section>
    ${r && r.item && r.item.length ? html`<h2 class="ul-j">Ulasan</h2><div class="ul-d">${r.item.map((x, i) => html`<article key=${i}><header><b>${x.n}</b><small>${JENIS[x.j] && JENIS[x.j] !== x.n ? JENIS[x.j] + " · " : ""}${waktuRelatif(x.ts)}</small></header><${Bintang5} v=${x.b} s=${15} /><p>${x.t}</p>${x.r ? html`<p class="ul-balas"><b>Tim IT Pondok</b>${x.r}</p>` : null}</article>`)}</div>` : r && !total ? html`<p class="ul-kosong">Belum ada penilaian. Jadilah yang pertama.</p>` : null}
  </div>`;
}

// ---------- Admin: menyetujui, menyembunyikan, membalas ----------
export function UlasanAdmin() {
  useApp(); const [l, setL] = useState(null), [tab, setTab] = useState("tunggu"), [balas, setBalas] = useState(null);
  const lokal = () => setL(Object.entries(baca(KL) || {}).map(([id, x]) => ({ id, ...x })));
  useEffect(() => { if (!S.cloud) { lokal(); return; } return dengarTerbaru("ulasan", "ubah", 300, (d, e) => setL(e ? [] : d || [])); }, []);
  const atur = async (x, d) => { try { if (S.cloud) await aturUlasan(x.id, d); else { const p = baca(KL) || {}; p[x.id] = { ...p[x.id], ...d, ubah: Date.now() }; tulis(KL, p); lokal(); } toast("Tersimpan. Tampil di aplikasi dalam beberapa menit."); setBalas(null); } catch (e) { toast("Belum bisa disimpan.", "err"); } };
  const ada = (l || []).filter(x => String(x.teks || "").trim()), k = s => ada.filter(x => x.status === s), kini = k(tab), kosong = (l || []).length - ada.length;
  return html`<${SubHeader} title="Ulasan Pengguna" sub=${l ? `${l.length} penilaian, ${kosong} hanya bintang` : "Memuat…"} /><div class="wrap ul">
    <${Seg} items=${[["tunggu", `Menunggu${k("tunggu").length ? ` (${k("tunggu").length})` : ""}`], ["tampil", "Tampil"], ["sembunyi", "Disembunyikan"]]} value=${tab} onChange=${setTab} />
    ${l === null ? html`<${Kerangka} n=${3} />` : !kini.length ? html`<p class="ul-kosong">${tab === "tunggu" ? "Tidak ada ulasan yang menunggu." : tab === "tampil" ? "Belum ada ulasan yang ditampilkan." : "Tidak ada ulasan yang disembunyikan."}</p>`
      : html`<div class="ul-d">${kini.map(x => html`<article key=${x.id}><header><b>${x.nama}</b><small>${JENIS[x.jenis] || ""} · ${waktuRelatif(x.ts)} · ${x.versi}</small></header><${Bintang5} v=${x.bintang} s=${15} /><p>${x.teks}</p>${x.balas && (!balas || balas.id !== x.id) ? html`<p class="ul-balas"><b>Tim IT Pondok</b>${x.balas}</p>` : null}
        ${balas && balas.id === x.id ? html`<label class="ul-l">Balasan<textarea class="in" rows="3" maxlength="500" value=${balas.t} onInput=${e => setBalas({ id: x.id, t: e.target.value })}></textarea></label><div class="ul-aksi"><button type="button" class="utama" onClick=${() => atur(x, { status: "tampil", balas: balas.t.trim() })}>Simpan & tampilkan</button><button type="button" onClick=${() => setBalas(null)}>Batal</button></div>`
          : html`<div class="ul-aksi">${x.status !== "tampil" ? html`<button type="button" class="utama" onClick=${() => atur(x, { status: "tampil" })}>Tampilkan</button>` : null}${x.status !== "sembunyi" ? html`<button type="button" onClick=${() => atur(x, { status: "sembunyi" })}>Sembunyikan</button>` : null}<button type="button" onClick=${() => setBalas({ id: x.id, t: x.balas || "" })}>${x.balas ? "Ubah balasan" : "Balas"}</button></div>`}</article>`)}</div>`}
  </div>`;
}
