// v8.97 Kotak saran & survei wali. Bukan obrolan: satu saran, satu tanggapan dari pondok.
// mk_saran/<id> {santri, oleh "w_<sid>", kat, teks ≤1000, ts, status baru|dibaca|selesai, balas? {oleh, teks ≤500, ts}}
// mk_survei/<id> {judul, ket, soal: [{t, j: bintang|pilih|isian, o?: [pilihan]}], pondok ""|29|21, sampai (tgl), tutup?, oleh, ts}
// mk_surveiJawab/<survei>__<sid> {survei, santri, oleh, j: [jawaban per soal], ts} — sekali per santri; hasil ditampilkan tanpa nama
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Btn, Field, Seg, Sheet, Empty, Confirm, Pill, Section, Stat } from "./ui.js";
import { S, all, get, put, del, toast, uid, dengarKhusus } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";
import { unduhExcel } from "./excel.js";

const KAT = ["Asrama & kebersihan", "Makan", "Pelajaran & hafalan", "Kesehatan", "Pelayanan & informasi", "Aplikasi", "Lainnya"];
const STATUS = { baru: ["Terkirim", "blue"], dibaca: ["Sudah dibaca", "gold"], selesai: ["Selesai", "green"] };
const tgl = ts => L.fmtTgl(L.ymd(new Date(ts)));
const mudirSaran = () => { const m = nav.user && nav.user.kind === "staff" ? me() : null; return m && (m.roles.includes("admin") || m.roles.includes("mudir")) ? m : null; };
export const bolehSaran = () => !!mudirSaran();
// Mudir satu pondok hanya melihat saran & jawaban dari pondoknya
const pondokKu = () => { const m = mudirSaran(); return (m && !m.roles.includes("admin") && L.mudirPondok(m)) || ["29", "21"]; };
const diPondokKu = sid => { const s = L.santriById(sid); return !s || pondokKu().includes(L.pondokOfSantri(s)); };

// ---------------- data ----------------
export function saranMasuk() { if (!mudirSaran()) return []; dengarKhusus("saran"); return all("saran").filter(x => diPondokKu(x.santri)).sort((a, b) => (b.ts || 0) - (a.ts || 0)); }
export const jumlahSaranBaru = () => saranMasuk().filter(x => x.status === "baru").length;
const saranKu = sid => { dengarKhusus("saran", ["santri", sid]); return all("saran").filter(x => x.santri === sid).sort((a, b) => (b.ts || 0) - (a.ts || 0)); };
const idJawab = (sv, sid) => `${sv}__${sid}`;
const aktif = v => !v.tutup && (!v.sampai || v.sampai >= L.today());
const surveiUntuk = s => { const p = L.pondokOfSantri(s); return all("survei").filter(v => !v.pondok || v.pondok === p).sort((a, b) => (b.ts || 0) - (a.ts || 0)); };
export function surveiBelum(s) { dengarKhusus("surveiJawab", ["santri", s.id]); return surveiUntuk(s).filter(v => aktif(v) && !get("surveiJawab", idJawab(v.id, s.id)) && !kirimLokal(v.id, s.id)); }
// tanda di HP: jawaban sudah dikirim (kartu tidak muncul lagi walau daftar jawaban belum terbaca)
const KL = (v, sid) => `mq:survei:${v}:${sid}`;
const kirimLokal = (v, sid) => { try { return !!localStorage.getItem(KL(v, sid)); } catch (e) { return false; } };

// ---------------- wali ----------------
export function KartuSurvei({ s }) {
  const v = S.ready ? surveiBelum(s)[0] : null; if (!v) return null;
  return html`<button type="button" class="sr-kartu" onClick=${() => nav.go("surveiIsi", { id: v.id })}><span class="sr-ic"><${Icon} n="clipboard" s=${22} /></span>
    <span class="sr-kt"><b>${v.judul}</b><small>${v.soal.length} pertanyaan singkat dari pondok${v.sampai ? `, sampai ${L.fmtShort(v.sampai)}` : ""}</small></span><${Icon} n="right" s=${18} /></button>`;
}
export function SaranWali() {
  useApp(); const s = L.santriById(nav.user.id), l = saranKu(s.id), sv = surveiBelum(s);
  const [kat, setKat] = useState(""), [teks, setTeks] = useState(""), [sibuk, setSibuk] = useState(false), [batal, setBatal] = useState(null);
  const kirim = async () => {
    if (!kat) return toast("Pilih dulu saran ini tentang apa.", "err");
    if (teks.trim().length < 5) return toast("Tulis sarannya dulu.", "err");
    setSibuk(true); const ok = await put("saran", uid("sr"), { santri: s.id, oleh: "w_" + s.id, kat, teks: teks.trim().slice(0, 1000), ts: Date.now(), status: "baru" });
    setSibuk(false); if (ok) { toast("Saran terkirim ke pimpinan pondok"); setTeks(""); setKat(""); }
  };
  return html`<${SubHeader} title="Saran untuk pondok" sub="Dibaca Mudir dan Admin" />
    <div class="wrap wl-wrap sr">
      ${sv.map(v => html`<${KartuSurvei} key=${v.id} s=${s} />`).slice(0, 1)}
      <${Card} title="Tulis saran"><p class="sr-lb">Tentang apa?</p>
        <div class="sr-kat" role="group" aria-label="Tentang apa">${KAT.map(k => html`<button type="button" class=${k === kat ? "on" : ""} aria-pressed=${k === kat} onClick=${() => setKat(k)}>${k}</button>`)}</div>
        <${Field} label="Saran Anda" hint="Untuk hal mendesak tentang ananda, hubungi wali asrama lewat WhatsApp."><textarea class="in" style="min-height:120px" maxlength="1000" value=${teks} placeholder="Tulis saran atau masukan dengan bahasa sehari-hari" onInput=${e => setTeks(e.target.value)}></textarea></${Field}>
        <${Btn} icon="send" disabled=${sibuk} onClick=${kirim}>Kirim saran</${Btn}></${Card}>
      <${Section} t="Saran saya" />
      ${l.length ? l.map(x => html`<${Card} key=${x.id} cls="sr-item"><div class="sr-h"><b>${x.kat}</b><${Pill} t=${(STATUS[x.status] || STATUS.baru)[0]} tone=${(STATUS[x.status] || STATUS.baru)[1]} /></div><p class="sr-teks" data-asli>${x.teks}</p><small class="sr-tgl">${tgl(x.ts)}</small>
          ${x.balas ? html`<div class="sr-balas"><b>Tanggapan pondok</b><p data-asli>${x.balas.teks}</p><small class="sr-tgl">${tgl(x.balas.ts)}</small></div>` : null}
          ${x.status === "baru" ? html`<button type="button" class="sr-tarik" onClick=${() => setBatal(x)}>Tarik saran ini</button>` : null}</${Card}>`)
        : html`<${Card}><${Empty} t="Belum ada saran. Saran yang Anda kirim dan tanggapan pondok tampil di sini." icon="chat" /></${Card}>`}
      <${Confirm} open=${!!batal} danger title="Tarik saran ini?" text="Saran dihapus dan tidak dibaca pimpinan." yes="Tarik" onYes=${() => { const x = batal; setBatal(null); del("saran", x.id); }} onNo=${() => setBatal(null)} /></div>`;
}
const Bintang = ({ v, set }) => html`<div class="sr-bin" role="group" aria-label="Nilai">${[1, 2, 3, 4, 5].map(n => html`<button type="button" class=${n <= v ? "on" : ""} aria-label=${`${n} dari 5`} aria-pressed=${n === v} onClick=${() => set(n)}><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z" /></svg></button>`)}<span>${["", "Sangat kurang", "Kurang", "Cukup", "Baik", "Sangat baik"][v || 0]}</span></div>`;
export function SurveiIsi({ id }) {
  useApp(); const s = L.santriById(nav.user.id), v = get("survei", id), [j, setJ] = useState({}), [sibuk, setSibuk] = useState(false);
  if (!v) return html`<${SubHeader} title="Survei" /><div class="wrap"><${Card}><${Empty} t="Survei ini sudah tidak ada." /></${Card}></div>`;
  const sudah = get("surveiJawab", idJawab(id, s.id)) || kirimLokal(id, s.id), set = (i, x) => setJ(o => ({ ...o, [i]: x }));
  const kirim = async () => {
    const kosong = v.soal.findIndex((q, i) => q.j !== "isian" && !j[i]); if (kosong >= 0) return toast(`Pertanyaan ${kosong + 1} belum dijawab.`, "err");
    setSibuk(true); const ok = await put("surveiJawab", idJawab(id, s.id), { survei: id, santri: s.id, oleh: "w_" + s.id, j: v.soal.map((q, i) => (q.j === "isian" ? String(j[i] || "").trim().slice(0, 500) : j[i])), ts: Date.now() });
    setSibuk(false); if (ok) { try { localStorage.setItem(KL(id, s.id), "1"); } catch (e) { } toast("Jawaban terkirim. Jazakumullahu khairan."); nav.back(); }
  };
  return html`<${SubHeader} title=${v.judul} sub="Survei wali santri" /><div class="wrap wl-wrap sr">
    ${sudah || !aktif(v) ? html`<${Card}><${Empty} t=${sudah ? "Anda sudah mengisi survei ini. Jazakumullahu khairan." : "Survei ini sudah ditutup."} icon="check" /></${Card}>`
      : html`${v.ket ? html`<p class="sr-ket" data-asli>${v.ket}</p>` : null}<p class="sr-ket kecil">Hasil survei ditampilkan ke pimpinan tanpa nama.</p>
        ${v.soal.map((q, i) => html`<${Card} key=${i}><p class="sr-soal" data-asli>${i + 1}. ${q.t}</p>
          ${q.j === "bintang" ? html`<${Bintang} v=${j[i]} set=${x => set(i, x)} />` : q.j === "pilih" ? html`<div class="sr-pilih">${(q.o || []).map(o => html`<button type="button" class=${j[i] === o ? "on" : ""} aria-pressed=${j[i] === o} onClick=${() => set(i, o)}><i></i><span data-asli>${o}</span></button>`)}</div>`
            : html`<textarea class="in" maxlength="500" aria-label=${q.t} placeholder="Boleh dikosongkan" value=${j[i] || ""} onInput=${e => set(i, e.target.value)}></textarea>`}</${Card}>`)}
        <${Btn} icon="send" disabled=${sibuk} onClick=${kirim}>Kirim jawaban</${Btn}>`}</div>`;
}

// ---------------- pimpinan (Admin & Mudir) ----------------
function LembarSaran({ x, onClose }) {
  const [b, setB] = useState((x.balas && x.balas.teks) || ""), [hapus, setHapus] = useState(false), s = L.santriById(x.santri);
  const { id, ...data } = x, tulis = async (d, t) => { if (await put("saran", id, { ...data, ...d })) { toast(t); onClose(); } };
  return html`<${Sheet} open=${true} title=${x.kat} onClose=${onClose}><p class="sr-dari">${s ? `Wali ${s.nama}, Kelas ${s.kelas}` : "Wali santri"} <span>${tgl(x.ts)}</span></p><p class="sr-teks" data-asli>${x.teks}</p>
    <${Field} label="Tanggapan untuk wali (boleh kosong)"><textarea class="in" maxlength="500" value=${b} placeholder="Satu tanggapan singkat" onInput=${e => setB(e.target.value)}></textarea></${Field}>
    <${Btn} icon="send" disabled=${!b.trim()} onClick=${() => tulis({ status: "selesai", balas: { oleh: me().id, teks: b.trim().slice(0, 500), ts: Date.now() } }, "Tanggapan terkirim ke wali")}>${x.balas ? "Perbarui tanggapan" : "Kirim tanggapan"}</${Btn}>
    <div class="btn-row mt8">${x.status !== "selesai" ? html`<${Btn} kind="ghost" icon="check" onClick=${() => tulis({ status: "selesai" }, "Ditandai selesai")}>Tandai selesai</${Btn}>` : html`<${Btn} kind="ghost" onClick=${() => tulis({ status: "dibaca" }, "Dibuka lagi")}>Buka lagi</${Btn}>`}<${Btn} kind="ghost" icon="trash" onClick=${() => setHapus(true)}>Hapus</${Btn}></div>
    <${Confirm} open=${hapus} danger title="Hapus saran ini?" text="Saran dan tanggapannya hilang untuk semua, termasuk wali." yes="Hapus" onYes=${async () => { setHapus(false); await del("saran", id); onClose(); }} onNo=${() => setHapus(false)} /></${Sheet}>`;
}
export function SaranPimpinan({ tab: t0 }) {
  useApp(); const [tab, setTab] = useState(t0 || "saran"), [f, setF] = useState("buka"), [buka, setBuka] = useState(null), [form, setForm] = useState(false);
  if (!mudirSaran()) return html`<${SubHeader} title="Saran & survei wali" /><div class="wrap"><${Card}><${Empty} t="Hanya untuk Mudir dan Admin." icon="lock" /></${Card}></div>`;
  const l = saranMasuk(), tampil = l.filter(x => (f === "buka" ? x.status !== "selesai" : x.status === "selesai")), sv = all("survei").filter(v => !v.pondok || pondokKu().includes(v.pondok)).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const lihat = x => { setBuka(x.id); if (x.status === "baru") { const { id, ...d } = x; put("saran", id, { ...d, status: "dibaca" }); } };
  const x = buka && l.find(y => y.id === buka);
  return html`<${SubHeader} title="Saran & survei wali"><${Seg} items=${[["saran", `Saran${jumlahSaranBaru() ? ` (${jumlahSaranBaru()} baru)` : ""}`], ["survei", "Survei"]]} value=${tab} onChange=${setTab} /></${SubHeader}>
    <div class="wrap sr">${tab === "saran" ? html`<${Seg} small items=${[["buka", "Perlu dibaca"], ["selesai", "Selesai"]]} value=${f} onChange=${setF} />
        ${tampil.length ? html`<${Card}><div class="sr-daftar">${tampil.map(y => { const s = L.santriById(y.santri); return html`<button type="button" key=${y.id} class=${"sr-baris" + (y.status === "baru" ? " baru" : "")} onClick=${() => lihat(y)}><span><b>${y.kat}</b><em data-asli>${y.teks}</em><small>${s ? `Wali ${s.nama}` : "Wali santri"}, ${tgl(y.ts)}</small></span><${Icon} n="right" s=${18} /></button>`; })}</div></${Card}>`
          : html`<${Card}><${Empty} t=${f === "buka" ? "Tidak ada saran yang menunggu." : "Belum ada saran yang selesai."} icon="chat" /></${Card}>`}`
      : html`<${Btn} icon="plus" onClick=${() => setForm(true)}>Buat survei</${Btn}>
        ${sv.length ? html`<${Card} cls="mt12"><div class="sr-daftar">${sv.map(v => html`<button type="button" key=${v.id} class="sr-baris" onClick=${() => nav.go("surveiHasil", { id: v.id })}><span><b data-asli>${v.judul}</b><small>${v.soal.length} pertanyaan, ${v.pondok ? "Pondok " + v.pondok : "semua wali"}</small></span><${Pill} t=${aktif(v) ? "Berjalan" : "Ditutup"} tone=${aktif(v) ? "green" : "muted"} /></button>`)}</div></${Card}>`
          : html`<${Card} cls="mt12"><${Empty} t="Belum ada survei. Buat pertanyaan singkat, wali mengisinya dari Beranda." icon="clipboard" /></${Card}>`}`}</div>
    ${x ? html`<${LembarSaran} key=${x.id} x=${x} onClose=${() => setBuka(null)} />` : null}${form ? html`<${FormSurvei} onClose=${() => setForm(false)} />` : null}`;
}
const CONTOH = [{ t: "Bagaimana pelayanan pondok menurut Ayah/Bunda?", j: "bintang" }, { t: "Apa yang perlu kami perbaiki?", j: "isian" }];
function FormSurvei({ onClose }) {
  const pk = pondokKu(), [f, setF] = useState({ judul: "", ket: "", pondok: pk.length === 1 ? pk[0] : "", sampai: L.addDays(L.today(), 14) }), [soal, setSoal] = useState(CONTOH.map(x => ({ ...x }))), [sibuk, setSibuk] = useState(false);
  const ub = (i, d) => setSoal(l => l.map((x, k) => (k === i ? { ...x, ...d } : x)));
  const simpan = async () => {
    const q = soal.map(x => ({ t: x.t.trim(), j: x.j, ...(x.j === "pilih" ? { o: String(x.ot || "").split("\n").map(o => o.trim()).filter(Boolean).slice(0, 8) } : {}) })).filter(x => x.t);
    if (!f.judul.trim()) return toast("Judul survei belum diisi.", "err"); if (!q.length) return toast("Tulis minimal satu pertanyaan.", "err");
    if (q.some(x => x.j === "pilih" && x.o.length < 2)) return toast("Pertanyaan pilihan perlu minimal 2 pilihan.", "err");
    setSibuk(true); const ok = await put("survei", uid("sv"), { judul: f.judul.trim(), ket: f.ket.trim(), pondok: f.pondok, sampai: f.sampai || "", soal: q, oleh: me().id, ts: Date.now() });
    setSibuk(false); if (ok) { toast("Survei tampil di Beranda wali"); onClose(); }
  };
  return html`<${Sheet} open=${true} title="Buat survei" onClose=${onClose}>
    <${Field} label="Judul"><input class="in" maxlength="80" value=${f.judul} placeholder="Misal: Kepuasan wali semester ganjil" onInput=${e => setF({ ...f, judul: e.target.value })} /></${Field}>
    <${Field} label="Pengantar (boleh kosong)"><textarea class="in" maxlength="300" value=${f.ket} onInput=${e => setF({ ...f, ket: e.target.value })}></textarea></${Field}>
    ${pk.length > 1 ? html`<${Field} label="Untuk wali"><${Seg} small items=${[["", "Semua"], ["29", "Pondok 29"], ["21", "Pondok 21"]]} value=${f.pondok} onChange=${v => setF({ ...f, pondok: v })} /></${Field}>` : null}
    <${Field} label="Dibuka sampai"><input class="in" type="date" min=${L.today()} value=${f.sampai} onInput=${e => setF({ ...f, sampai: e.target.value })} /></${Field}>
    ${soal.map((x, i) => html`<div class="sr-buat" key=${i}><div class="sr-h"><b>Pertanyaan ${i + 1}</b>${soal.length > 1 ? html`<button type="button" class="icon-btn" aria-label=${`Hapus pertanyaan ${i + 1}`} onClick=${() => setSoal(l => l.filter((_, k) => k !== i))}><${Icon} n="x" s=${16} /></button>` : null}</div>
      <input class="in" maxlength="200" aria-label=${`Pertanyaan ${i + 1}`} value=${x.t} onInput=${e => ub(i, { t: e.target.value })} /><${Seg} small items=${[["bintang", "Bintang"], ["pilih", "Pilihan"], ["isian", "Isian"]]} value=${x.j} onChange=${v => ub(i, { j: v })} />
      ${x.j === "pilih" ? html`<textarea class="in" aria-label="Pilihan jawaban" placeholder=${"Satu pilihan per baris\nSudah baik\nPerlu diperbaiki"} value=${x.ot || ""} onInput=${e => ub(i, { ot: e.target.value })}></textarea>` : null}</div>`)}
    ${soal.length < 10 ? html`<${Btn} kind="ghost" icon="plus" onClick=${() => setSoal(l => [...l, { t: "", j: "bintang" }])}>Tambah pertanyaan</${Btn}>` : null}
    <div class="mt8"><${Btn} icon="check" disabled=${sibuk} onClick=${simpan}>Kirim ke wali</${Btn}></div></${Sheet}>`;
}
export function SurveiHasil({ id }) {
  useApp(); const v = get("survei", id), [hapus, setHapus] = useState(false);
  if (!mudirSaran() || !v) return html`<${SubHeader} title="Hasil survei" /><div class="wrap"><${Card}><${Empty} t="Survei tidak ditemukan." /></${Card}></div>`;
  dengarKhusus("surveiJawab", ["survei", id]);
  const jw = all("surveiJawab").filter(x => x.survei === id && diPondokKu(x.santri)), sasaran = L.santriList().filter(s => (!v.pondok || L.pondokOfSantri(s) === v.pondok) && pondokKu().includes(L.pondokOfSantri(s))).length, { id: _, ...data } = v;
  const nilai = i => jw.map(x => x.j[i]).filter(x => x !== "" && x != null);
  const excel = () => unduhExcel(`Survei ${v.judul}`, [{ nama: "Jawaban", kol: ["No", "Tanggal", ...v.soal.map(q => q.t)], rows: jw.map((x, n) => [n + 1, L.ymd(new Date(x.ts)), ...v.soal.map((_, i) => x.j[i] ?? "")]) }]);
  const berjalan = aktif(v);
  return html`<${SubHeader} title="Hasil survei" sub=${v.judul} /><div class="wrap sr">
    <${Card}><div class="stats"><${Stat} label="Sudah mengisi" value=${jw.length} sub=${`dari ${sasaran} wali`} /><${Stat} label=${berjalan ? "Dibuka sampai" : "Status"} value=${berjalan ? (v.sampai ? L.fmtShort(v.sampai) : "Tanpa batas") : "Ditutup"} /></div></${Card}>
    ${v.soal.map((q, i) => { const n = nilai(i); return html`<${Card} key=${i}><p class="sr-soal" data-asli>${i + 1}. ${q.t}</p>
      ${!n.length ? html`<p class="small">Belum ada jawaban.</p>` : q.j === "isian" ? html`<div class="sr-isian" data-asli>${n.slice(0, 60).map(t => html`<p>${t}</p>`)}</div>`
        : html`${q.j === "bintang" ? html`<p class="sr-rata"><b>${(n.reduce((a, b) => a + Number(b), 0) / n.length).toLocaleString("id-ID", { maximumFractionDigits: 1 })}</b> dari 5</p>` : null}
          ${(q.j === "bintang" ? [5, 4, 3, 2, 1] : q.o || []).map(o => { const c = n.filter(x => x === o).length, p = Math.round((c / n.length) * 100); return html`<div class="sr-bar"><span data-asli>${q.j === "bintang" ? `${o} bintang` : o}</span><i><b style=${`transform:scaleX(${p / 100})`}></b></i><em>${c}</em></div>`; })}`}</${Card}>`; })}
    <${Btn} kind="ghost" icon="download" disabled=${!jw.length} onClick=${excel}>Unduh jawaban ke Excel</${Btn}>
    <div class="btn-row mt8"><${Btn} kind="ghost" onClick=${async () => { if (await put("survei", id, { ...data, tutup: berjalan, ...(berjalan ? {} : { sampai: L.addDays(L.today(), 7) }) })) toast(berjalan ? "Survei ditutup" : "Survei dibuka lagi 7 hari"); }}>${berjalan ? "Tutup survei" : "Buka lagi 7 hari"}</${Btn}><${Btn} kind="ghost" icon="trash" onClick=${() => setHapus(true)}>Hapus</${Btn}></div>
    <${Confirm} open=${hapus} danger title="Hapus survei?" text="Pertanyaan dan semua jawabannya dihapus." yes="Hapus" onYes=${async () => { setHapus(false); for (const x of all("surveiJawab").filter(y => y.survei === id)) await del("surveiJawab", x.id); await del("survei", id); nav.back(); }} onNo=${() => setHapus(false)} /></div>`;
}
