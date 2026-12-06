// v5.90 Simak hafalan di rumah: wali menyimak murojaah ananda di rumah (libur/pulang) lalu mencatatnya; ustadz melihat & menandai "dilihat".
// mk_simakRumah/<id> {santri, oleh "w_<sid>", tanggal, juz, dari, sampai, hasil lancar|ragu|ulang, penyimak, catatan ≤300, ts, dilihat?{oleh, ts}}
import { useEffect, useState } from "preact/hooks";
import { html, nav, Icon, Sheet, Btn, Field, Seg, Stepper } from "./ui.js";
import { all, put, del, toast, uid, dengarSimak } from "./store.js";
import * as L from "./logic.js";
import { me } from "./common.js";

export const HASIL = { lancar: ["Lancar", "hijau"], ragu: ["Masih ragu", "emas"], ulang: ["Perlu diulang", "merah"] };
const PENYIMAK = ["Ayah", "Bunda", "Keluarga"];

const daftar = sid => all("simakRumah").filter(x => x.santri === sid).sort((a, b) => (b.ts || 0) - (a.ts || 0));
const juzHafal = s => { const h = L.hafalan(s); return [...new Set([...(h.selesai || []), ...(h.khatam ? [] : [h.aktif])].filter(Boolean))]; };

function FormSimak({ s, onClose }) {
  const jz = juzHafal(s), [juz, setJuz] = useState(jz[jz.length - 1] || 30), [dari, setDari] = useState(1), [sampai, setSampai] = useState(1);
  const [hasil, setHasil] = useState("lancar"), [penyimak, setPenyimak] = useState("Ayah"), [cat, setCat] = useState(""), [sibuk, setSibuk] = useState(false);
  const simpan = async () => {
    if (sibuk) return; setSibuk(true);
    const a = Math.min(dari || 1, sampai || 1), b = Math.max(dari || 1, sampai || 1);
    const ok = await put("simakRumah", uid("sr"), { santri: s.id, oleh: "w_" + s.id, tanggal: L.today(), juz: Number(juz), dari: a, sampai: b, hasil, penyimak, catatan: cat.trim().slice(0, 300), ts: Date.now() });
    setSibuk(false); if (ok) { toast("Catatan simak tersimpan · ustadz bisa melihatnya"); onClose(); }
  };
  return html`<div class="smk-form">
    <${Field} label="Juz yang disimak"><select value=${juz} onChange=${e => setJuz(+e.target.value)}>${(jz.length ? jz : [30]).map(j => html`<option value=${j}>Juz ${j}</option>`)}</select></${Field}>
    <div class="smk-hal"><${Field} label="Dari halaman"><${Stepper} value=${dari} min=${1} max=${20} label="dari halaman" onChange=${setDari} /></${Field}>
      <${Field} label="Sampai halaman"><${Stepper} value=${sampai} min=${1} max=${20} label="sampai halaman" onChange=${setSampai} /></${Field}></div>
    <${Field} label="Bagaimana bacaannya?"><${Seg} items=${Object.entries(HASIL).map(([k, [t]]) => [k, t])} value=${hasil} onChange=${setHasil} /></${Field}>
    <${Field} label="Yang menyimak"><${Seg} items=${PENYIMAK.map(p => [p, p])} value=${penyimak} onChange=${setPenyimak} /></${Field}>
    <${Field} label="Catatan untuk ustadz (boleh kosong)"><textarea rows="3" maxlength="300" placeholder="Mis. lancar, tapi sering lupa di awal halaman 5" value=${cat} onInput=${e => setCat(e.target.value)}></textarea></${Field}>
    <${Btn} icon="check" disabled=${sibuk} onClick=${simpan}>${sibuk ? "Menyimpan…" : "Simpan catatan simak"}</${Btn}>
  </div>`;
}

export function SimakRumah({ s }) {
  const wali = nav.user && nav.user.kind === "wali", m = me(), [form, setForm] = useState(false), [semua, setSemua] = useState(false);
  useEffect(() => { if (wali) dengarSimak(s.id); }, [s.id]);
  const l = daftar(s.id);
  // ustadz halaqah / wali asrama santri ini menandai "sudah dilihat" saat membuka
  const pengasuh = !!m && (((L.guruHalaqah(s) || {}).id === m.id) || ((L.asramaOf(m.id) || {}).id === s.asrama));
  useEffect(() => { if (!pengasuh) return; l.filter(x => !x.dilihat).slice(0, 5).forEach(x => put("simakRumah", x.id, { ...x, dilihat: { oleh: m.id, ts: Date.now() } })); }, [l.length, pengasuh]);
  if (!wali && !l.length) return null;
  const tampil = semua ? l : l.slice(0, 3), nm = s.panggilan || s.nama.split(" ")[0];
  return html`<section class="smk" aria-label="Simak hafalan di rumah">
    <div class="smk-h"><span class="smk-ic"><${Icon} n="home2" s=${20} /></span><span><b>Simak hafalan di rumah</b><small>${wali ? `Saat ${nm} di rumah, simak murojaahnya lalu catat di sini. Ustadz ikut membaca.` : `Catatan wali saat menyimak ${nm} di rumah`}</small></span></div>
    ${wali ? html`<button type="button" class="smk-tambah" onClick=${() => setForm(true)}><${Icon} n="plus" s=${18} w=${2.6} />Catat simakan hari ini</button>` : null}
    ${tampil.map(x => { const [lb, w] = HASIL[x.hasil] || HASIL.lancar, ust = x.dilihat && L.staffById(x.dilihat.oleh);
      return html`<div class="smk-row" key=${x.id}><i class=${"smk-dot " + w}></i><span class="smk-t"><b>Juz ${x.juz} · hal. ${x.dari}${x.sampai !== x.dari ? "–" + x.sampai : ""}</b>
        <small>${L.fmtTgl(x.tanggal, false)} · disimak ${x.penyimak || "wali"}${x.catatan ? " · “" + x.catatan + "”" : ""}</small>
        ${x.dilihat ? html`<small class="smk-lihat"><${Icon} n="check" s=${12} w=${3} /> Dilihat ${ust ? ust.pendek || ust.nama : "ustadz"}</small>` : wali ? html`<small class="smk-lihat belum">Belum dilihat ustadz</small>` : null}</span>
        <span class=${"smk-pil " + w}>${lb}</span>
        ${wali && !x.dilihat && x.tanggal === L.today() ? html`<button type="button" class="smk-hapus" aria-label="Hapus catatan" onClick=${() => del("simakRumah", x.id)}><${Icon} n="trash" s=${15} /></button>` : null}</div>`; })}
    ${l.length > 3 ? html`<button type="button" class="smk-lagi" onClick=${() => setSemua(!semua)}>${semua ? "Tampilkan lebih sedikit" : `Lihat semua (${l.length})`}</button>` : null}
    ${wali && !l.length ? html`<p class="smk-kosong">Belum ada catatan. Cocok dipakai saat libur atau perpulangan.</p>` : null}
    <${Sheet} open=${form} onClose=${() => setForm(false)} title="Catat simakan di rumah">${form ? html`<${FormSimak} s=${s} onClose=${() => setForm(false)} />` : null}</${Sheet}>
  </section>`;
}
