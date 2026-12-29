// v8.97 Pemakaian Akun (saran 5 & 20): setiap HP yang masuk mencatat dirinya sekali sehari di mk_perangkat/<uid HP>
// = { pelaku (id staf | w_<santri>), hp, versi, ts }. Dibaca Admin saja: kapan akun terakhir dibuka, kapan ustadz terakhir
// mengisi, HP apa saja yang sedang masuk, dan mengeluarkan HP itu (sesinya dihapus di server).
import { useState, useEffect, useMemo } from "preact/hooks";
import { html, useApp, Icon, Card, SubHeader, Seg, Btn, Empty, Confirm, Kerangka, Sheet, SearchBox } from "./ui.js";
import { S, all, sebelumKeluar, toast } from "./store.js";
import { logUbah } from "./s_koreksi.js";
import { ymdWib } from "./waktu.js";
import * as L from "./logic.js";
import { VERSI } from "./s_system.js";
import { namaHP } from "./galat.js";
import { pelaku } from "./kabar.js";
import { tutupPakai } from "./pakai.js";
import { cabutHP } from "./sidik.js";
import { AturWajib } from "./google_akun.js";
import { dengarTerbaru, tulisDoc, hapusDoc, uidPerangkat } from "./cloud.js";

const KUNCI = "mq:perangkat-catat", LOKAL = "mq:perangkat-lokal", HARI = 864e5;
const bacaLokal = () => { try { return JSON.parse(localStorage.getItem(LOKAL) || "[]"); } catch (e) { return []; } };
export function catatPerangkat() {
  const p = pelaku(); if (!p) return;
  const tanda = `${p}|${L.today()}|${VERSI}`; try { if (localStorage.getItem(KUNCI) === tanda) return; } catch (e) { }
  const d = { pelaku: p, hp: namaHP(), versi: VERSI, ts: Date.now() }, beres = () => { try { localStorage.setItem(KUNCI, tanda); } catch (e) { } };
  if (!S.cloud) { try { localStorage.setItem(LOKAL, JSON.stringify([{ id: "hp-" + p, ...d }, ...bacaLokal().filter(x => x.pelaku !== p)].slice(0, 200))); } catch (e) { } beres(); return; }
  const uid = uidPerangkat(); if (uid) tulisDoc("perangkat", uid, d).then(beres).catch(() => { });
}
sebelumKeluar.add(async () => { tutupPakai(); try { localStorage.removeItem(KUNCI); } catch (e) { } const uid = uidPerangkat(); if (uid) await hapusDoc("perangkat", uid); });

const SUMBER = ["setoran", "absenHalaqah", "absenKelas", "motd", "mutabaah", "khidmah", "izin", "bap", "tahsin", "nilaiMapel", "nilaiTahfidz", "raporCatatan", "izinGuru", "log"];
function inputTerakhir() {
  const o = {};
  SUMBER.forEach(c => all(c).forEach(x => { const t = Number(x.diubah && x.diubah.ts) || 0, a = x.guru || x.oleh || x.staff; if (a && x.ts > (o[a] || 0)) o[a] = Number(x.ts); if (t && x.diubah.oleh && t > (o[x.diubah.oleh] || 0)) o[x.diubah.oleh] = t; }));
  return o;
}
const lalu = ts => { const n = Math.round((new Date(L.today() + "T00:00:00+07:00") - new Date(ymdWib(ts) + "T00:00:00+07:00")) / HARI); return n <= 0 ? "hari ini" : n === 1 ? "kemarin" : n < 30 ? `${n} hari lalu` : L.fmtShort(ymdWib(ts)); };

export function PemakaianAkun() {
  useApp(); const [l, setL] = useState(null), [gagal, setGagal] = useState(false), [tab, setTab] = useState("staf"), [q, setQ] = useState(""), [pilih, setPilih] = useState(null), [tanya, setTanya] = useState(null), [batas, setBatas] = useState(40);
  useEffect(() => { if (!S.cloud) { setL(bacaLokal()); return; } return dengarTerbaru("perangkat", "ts", 1500, (d, e) => { setGagal(!!e); setL(e ? [] : d || []); }); }, []);
  // akun Google yang ditautkan pemilik akun (google_akun.js)
  const [gl, setGl] = useState({}), [lepas, setLepas] = useState(null);
  useEffect(() => (S.cloud ? dengarTerbaru("google", "ts", 2000, d => setGl(Object.fromEntries((d || []).map(x => [x.id, x])))) : undefined), []);
  const lepasGoogle = async a => { setLepas(null); try { await hapusDoc("google", a.id); logUbah("ubah", "akun", a.id, `Akun Google dilepas dari akun ${a.nama}`); toast("Akun Google dilepas"); } catch (e) { toast("Belum bisa dilepas. Periksa internet, lalu coba lagi.", "err"); } };
  const isi = useMemo(() => inputTerakhir(), [S.ver]);
  // v9.30: akun yang kata sandinya masih bawaan (nama panggilan + 123) ditandai, supaya Admin bisa mengingatkan
  const [bawaan, setBawaan] = useState({});
  useEffect(() => { let hidup = true; Promise.all(L.staffAktif().map(async s => { const o = s.username && L.akunOv(s.username), h = (o && o.hash) || s.sandiHash; return [s.id, !!h && h === await L.sha(s.username + ":" + L.sandiReset(s))]; }))
    .then(x => { if (hidup) setBawaan(Object.fromEntries(x)); }); return () => { hidup = false; }; }, [S.data.akun, S.data.staffEdit]);
  const nBawaan = tab === "staf" ? Object.values(bawaan).filter(Boolean).length : 0;
  const per = {}; (l || []).forEach(d => (per[d.pelaku] = per[d.pelaku] || []).push(d));
  const semua = tab === "staf" ? L.staffAktif().map(s => ({ id: s.id, nama: s.nama, ket: (s.roles || []).map(r => L.ROLE_LABEL[r]).join(", "), isi: isi[s.id] || 0 }))
    : L.santriList().map(s => ({ id: "w_" + s.id, nama: "Wali " + s.nama, ket: `Kelas ${s.kelas}`, isi: null }));
  const baris = semua.map(a => { const hp = per[a.id] || [], buka = Math.max(0, ...hp.map(x => x.ts)); return { ...a, hp, buka, google: (gl[a.id] || {}).email || "", akhir: Math.max(buka, a.isi || 0) }; }).sort((a, b) => a.akhir - b.akhir || (a.nama < b.nama ? -1 : 1));
  const lama = baris.filter(a => Date.now() - a.akhir > 7 * HARI), t = q.trim().toLowerCase(), cari = t ? baris.filter(a => `${a.nama} ${a.google}`.toLowerCase().includes(t)) : baris;
  const kini = pilih && baris.find(a => a.id === pilih);
  const keluarkan = async (a, hp) => {
    try { for (const d of hp) { if (S.cloud) { await hapusDoc("sesi", d.id); await hapusDoc("perangkat", d.id); } }
      if (S.cloud) await cabutHP(a.id, hp.map(d => d.id)); // v9.45 kunci Face ID / sidik jari HP itu ikut dihapus
      setL((l || []).filter(x => !hp.some(d => d.id === x.id))); logUbah("ubah", "akun", a.id, `${hp.length} HP dikeluarkan dari akun ${a.nama}`); toast(hp.length > 1 ? "Semua HP dikeluarkan" : "HP dikeluarkan");
    } catch (e) { toast("Belum bisa dikeluarkan. Periksa internet, lalu coba lagi.", "err"); }
  };
  return html`<${SubHeader} title="Pemakaian Akun" sub="Kapan akun terakhir dibuka" /><div class="wrap ph">
    <${Seg} small items=${[["staf", "Ustadz"], ["wali", "Wali santri"]]} value=${tab} onChange=${v => { setTab(v); setBatas(40); }} />
    ${l === null ? html`<${Card}><${Kerangka} n=${6} /></${Card}>` : html`
      <p class="ph-info">${gagal ? html`<b>Catatan HP belum bisa dibaca.</b> Aturan database terbaru belum dipasang.` : html`<b>${lama.length} dari ${baris.length} akun</b> tidak dipakai lebih dari 7 hari. Pembukaan aplikasi dicatat sejak 22 Desember 2026.`}</p>
      ${S.cloud ? html`<p class="ph-info"><b>${baris.filter(a => a.google).length} dari ${baris.length} akun</b> sudah menautkan akun Google.</p><${AturWajib} sisa=${[...L.staffAktif().map(x => x.id), ...L.santriList().map(x => "w_" + x.id)].filter(x => !gl[x]).length} />` : null}
      ${nBawaan ? html`<p class="ph-info"><b>${nBawaan} akun masih memakai sandi awal</b> (nama panggilan + 123) yang mudah ditebak. Minta pemiliknya mengganti di menu Akun.</p>` : null}
      <${SearchBox} value=${q} onInput=${v => { setQ(v); setBatas(40); }} ph="Cari nama atau email" />
      ${cari.length ? html`<${Card} cls="ph-daftar">${cari.slice(0, batas).map(a => html`<div class="ph-br pa-br" key=${a.id}><button type="button" class="ph-nm" onClick=${() => setPilih(a.id)}>
        <span><b>${a.nama}</b><small>${a.ket}</small></span><${Icon} n="right" s=${17} /></button>
        <p class="ph-seb pa-t">${a.buka ? `Dibuka ${lalu(a.buka)}` : "Belum tercatat membuka"}${a.isi === null ? "" : a.isi ? `, mengisi ${lalu(a.isi)}` : ", belum pernah mengisi"}</p>${a.google ? html`<p class="ph-seb pa-t pa-gg" data-asli>${a.google}</p>` : null}${tab === "staf" && bawaan[a.id] ? html`<p class="ph-seb pa-t pa-sandi">Sandi masih awal</p>` : null}</div>`)}</${Card}>` : html`<${Empty} t="Nama tidak ditemukan" />`}
      ${cari.length > batas ? html`<${Btn} kind="ghost" onClick=${() => setBatas(batas + 60)}>Tampilkan lagi</${Btn}>` : null}`}
    ${kini ? html`<${Sheet} open title=${kini.nama} onClose=${() => setPilih(null)}>
      ${kini.hp.length ? html`<p class="ph-info">HP yang sedang masuk ke akun ini. HP yang dikeluarkan harus memasukkan kata sandi lagi. Bila sandinya diketahui orang lain, ganti juga sandinya.</p>
        ${kini.hp.map(d => html`<div class="pa-hp" key=${d.id}><span><b>${d.hp.split(" · ").slice(0, 2).join(", ")}</b><small>Terakhir dibuka ${lalu(d.ts)}, aplikasi ${d.versi}${d.id === (uidPerangkat() || "hp-" + pelaku()) ? ", HP ini" : ""}</small></span>
          <${Btn} kind="ghost" full=${false} onClick=${() => setTanya({ a: kini, hp: [d] })}>Keluarkan</${Btn}></div>`)}
        ${kini.hp.length > 1 ? html`<div class="mt12"><${Btn} kind="danger" onClick=${() => setTanya({ a: kini, hp: kini.hp })}>Keluarkan semua HP</${Btn}></div>` : null}`
        : html`<p class="ph-info">Belum ada HP yang tercatat masuk ke akun ini sejak 22 Desember 2026.</p>`}
      ${kini.google ? html`<div class="pa-hp"><span><b>Akun Google</b><small data-asli>${kini.google}</small></span><${Btn} kind="ghost" full=${false} onClick=${() => setLepas(kini)}>Lepas</${Btn}></div>` : null}</${Sheet}>` : null}
    <${Confirm} open=${!!lepas} danger title="Lepas akun Google?" text=${lepas ? `Akun ${lepas.nama} tidak bisa lagi masuk dengan ${lepas.google} sampai ditautkan kembali. Kata sandinya tetap berlaku.` : ""} yes="Lepas" onYes=${() => lepasGoogle(lepas)} onNo=${() => setLepas(null)} />
    <${Confirm} open=${!!tanya} danger title=${tanya && tanya.hp.length > 1 ? "Keluarkan semua HP?" : "Keluarkan HP ini?"} text=${tanya ? `Akun ${tanya.a.nama} akan diminta masuk lagi di ${tanya.hp.length > 1 ? "semua HP itu" : "HP itu"}. Data tidak ada yang hilang.` : ""} yes="Keluarkan" onYes=${() => { const x = tanya; setTanya(null); keluarkan(x.a, x.hp); }} onNo=${() => setTanya(null)} />
  </div>`;
}
