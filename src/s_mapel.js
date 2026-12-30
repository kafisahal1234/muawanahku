import { useState, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, Tile, LiburTutup, Card, SubHeader, Stat, Row, Pill, Btn, Empty, Field, Seg, StatusPick, Section, Sheet, Bar, AbsenItem, Counts, Hint, AbsenPetunjuk, labelSimpanAbsen } from "./ui.js";
import { S, all, get, put, toast, bedaTambal, HAPUS } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { AbsenSelesai } from "./common.js";
import { logUbah } from "./s_koreksi.js";
import { me } from "./common.js";
import { ImporNilai } from "./s_ai.js";
import { usePeriode } from "./s_rekap.js";
import { Panel } from "./s_rekapmodul.js";
import { Evaluasi, SekatRinci } from "./s_laporan.js";
import { evMapel, denganLalu } from "./evaluasi.js";
import { silabusDari, ProgresMini, PilihButir, labelCapai, susunMateri, ringkasCapai, bolehUbahSilabus, jumlahRevisi } from "./silabus.js";
import { samaMateri } from "./silabus_hitung.js";
import { temaDari } from "./tema_pekan.js";

const kelasAjar = (st, mapel) => st.ajar.filter(([m]) => m === mapel).map(([, k]) => k);

export function Mapel({ mapel }) {
  useApp();
  const st = me(), m = L.mapelById(mapel), kelas = kelasAjar(st, mapel), tgl = L.today(), hari = L.hariIni();
  const slots = L.jadwalHari(tgl).filter(j => j.guru === st.id && j.mapel === mapel).sort((a, b) => a.jam.localeCompare(b.jam)), lk = L.liburKbm(tgl); // v6.74: libur = tanpa jadwal
  const done = slots.filter(j => get("absenKelas", L.absenKelasKey(j.id, tgl))).length;
  const jurnal = slots.filter(j => { const d = get("absenKelas", L.absenKelasKey(j.id, tgl)); return d && d.materi; }).length;
  return html`<${SubHeader} title=${"Mapel " + m.nama} sub=${`${st.pendek} · Kelas ${kelas.join(", ")}`} />
    <div class="wrap">
      <${Card}><div class="stats"><${Stat} label="Jadwal hari ini" value=${slots.length} sub=${hari} /><${Stat} label="Absen kelas" value=${`${done}/${slots.length}`} tone=${done < slots.length ? "gold" : ""} /><${Stat} label="Jurnal" value=${`${jurnal}/${slots.length}`} tone=${jurnal < slots.length ? "gold" : ""} /></div></${Card}>
      <${Card} title="Jadwal mengajar hari ini" right=${html`<small>${hari}</small>`}>
        ${slots.length ? slots.map(j => { const d = get("absenKelas", L.absenKelasKey(j.id, tgl)), jm = L.jamById(j.jam);
          return html`<button class="sched" onClick=${() => nav.go(d && !d.materi ? "jurnalKelas" : "absenKelas", { jid: j.id, kelas: j.kelas, mapel })}><span class="tm">${jm.nama}<small>${jm.mulai}–${jm.selesai}</small></span>
            <span style="flex:1"><b>${m.nama} · ${j.kelas}</b><div class="small">${L.santriKelas(j.kelas).length} santri · Pondok ${j.kelas.startsWith("9") ? "21" : "29"}</div></span>
            ${d ? html`<${Pill} t=${d.materi ? "Selesai" : "Isi jurnal"} tone=${d.materi ? "green" : "gold"} />` : html`<${Pill} t="Isi absen" tone="blue" />`}</button>`; })
        : html`<${Empty} t=${lk ? `${lk.nama || "Libur"} · tidak ada KBM hari ini.` : `Tidak ada jadwal ${m.nama} hari ${hari}.`} icon="calendar" />`}
        ${lk ? null : html`<div class="mt8"><${Btn} kind="ghost" icon="plus" onClick=${() => nav.go("absenKelasPilih", { mapel })}>Absen di luar jadwal</${Btn}></div>`}</${Card}>
      <${Card} title="Menu"><div class="tiles">
        <${Tile} icon="checksq" label="Absen Kelas" color="blue" onClick=${() => nav.go("absenKelasPilih", { mapel })} />
        <${Tile} icon="bookopen" label="Jurnal Mengajar" color="green" badge=${jurnalKosong(st, mapel).length || null} onClick=${() => nav.go("jurnalPilih", { mapel })} />
        <${Tile} icon="file" label="Silabus" color="indigo" badge=${jumlahRevisi(st, mapel) || null} onClick=${() => nav.go("silabus", { mapel })} />
        <${Tile} icon="edit" label="Input Nilai" color="orange" onClick=${() => nav.go("nilaiPilih", { mapel })} />
        <${Tile} icon="chart" label="Rekap Kelas" color="teal" onClick=${() => nav.go("rekapMapel", { modul: "mapel" })} />
        <${Tile} icon="briefcase" label="Izin Guru" color="slate" onClick=${() => nav.go("izinGuru")} />
</div></${Card}>
      ${kelas.length ? html`<${Card} title="Silabus kelas Anda"><div class="slb-list">${kelas.map(k => html`<${ProgresMini} mapel=${mapel} kelas=${k} onClick=${() => nav.go("silabusEdit", { mapel, kelas: k })} />`)}</div></${Card}>` : null}
      </div>`;
}

export function AbsenKelasPilih({ mapel }) {
  const st = me(), m = L.mapelById(mapel);
  return html`<${SubHeader} title="Pilih kelas" sub=${"Absen kelas " + m.nama} /><div class="wrap"><${Card}><div class="list">
    ${kelasAjar(st, mapel).map(k => html`<${Row} name=${"Kelas " + k} sub=${L.santriKelas(k).length + " santri"} icon=${html`<${Icon} n="users" s=${18} />`} onClick=${() => nav.go("absenKelas", { jid: `luar-${mapel}-${k}`, kelas: k, mapel })} />`)}</div></${Card}></div>`;
}

export function AbsenKelas({ jid, kelas, mapel, tgl: t0, ubah }) {
  useApp();
  const tgl = t0 || L.today(), key = L.absenKelasKey(jid, tgl), ex = get("absenKelas", key), list = L.santriKelas(kelas), m = L.mapelById(mapel), jam = L.jamJadwal(jid, tgl), surat = s => L.suratPada(s.id, tgl, jam);
  const [st, setSt] = useState(() => { const o = {}; list.forEach(s => (o[s.id] = (!ex && L.statusSurat(surat(s))) || L.statusAbsen(ex, s.id) || L.absenAwal(s.id, tgl, jam))); return o; });
  const tampil = { ...st }; list.forEach(s => { const i = surat(s); if (i) tampil[s.id] = L.statusSurat(i); });
  const save = async () => {
    const cur = get("absenKelas", key) || ex; // dibaca ulang tepat sebelum simpan: isian jurnal (materi, silabus, capai, dll.) tidak ikut terhapus
    const sr = Object.fromEntries(list.map(s => [s.id, L.tandaSurat(cur, s.id, st[s.id], tgl, jam)]).filter(([, i]) => i));
    const rec = { ...(cur || {}), jadwal: jid, kelas, mapel, surat: sr, guru: (cur && cur.guru) || me().id, tanggal: tgl, ...L.statusSimpan(st), materi: cur ? cur.materi || "" : "", target: cur ? cur.target || "" : "", ts: cur ? cur.ts : Date.now(), ...(cur ? { diubah: { oleh: me().id, ts: Date.now() } } : {}) };
    if (await put("absenKelas", key, rec)) {
      if (ex) { await logUbah("ubah", "absenKelas", key, `Absen kelas ${kelas} ${m.nama} ${L.fmtTgl(tgl)}`, ex); toast("Absen kelas diperbarui"); nav.back(); return; }
      toast("Absen kelas tersimpan. Jurnal bisa diisi di menu Jurnal Mengajar.");
    }
  };
  // v6.74: hari tanpa KBM (Semua libur / libur nasional / KBM libur) → absen kelas baru ditutup; yang sudah ada tetap bisa dilihat
  const lk = !ex && L.liburKbm(tgl, L.pondokKelas(kelas)); if (lk) return html`<${LiburTutup} title=${"Absen Kelas " + kelas} sub=${`${m.nama} · ${L.fmtTgl(tgl)}`} lb=${lk} />`;
  if (ex && !ubah) return html`<${SubHeader} title=${"Absen Kelas " + kelas} sub=${`${m.nama} · ${L.fmtTgl(tgl)}`} />
    <${AbsenSelesai} judul=${`Absen kelas ${kelas} sudah diisi`} oleh=${ex.guru} ts=${ex.ts} st=${L.statusTampil(ex, list, tgl, jam)} ket=${s => L.ketSurat(surat(s))} opts=${L.opsiAbsen(tgl)} grup=${[{ nama: "Kelas " + kelas, list }]} modul="mapel"
      extra=${html`<${Card} title="Jurnal mengajar" cls="kv-card" right=${html`<button class="link" onClick=${() => nav.go("jurnalKelas", { jid, kelas, mapel, tgl })}>${ex.materi ? "Ubah" : "Isi jurnal"}</button>`}><div class="kv"><span>Materi</span><b class=${ex.materi ? "" : "kosong"}>${ex.materi || "Belum diisi"}</b></div><div class="kv"><span>Target</span><b class=${ex.target ? "" : "kosong"}>${ex.target || "Belum diisi"}</b></div>${ex.capai && (ex.silabus || []).length ? html`<div class="kv"><span>Ketercapaian</span><b>${labelCapai(ex.capai)}</b></div>` : null}</${Card}>`} />`;
  return html`<${SubHeader} title=${(ex ? "Koreksi Absen Kelas " : "Absen Kelas ") + kelas} sub=${`${m.nama} · ${L.fmtTgl(tgl)}`} />
    <div class="wrap">${ex ? null : html`<${AbsenPetunjuk} telat=${L.opsiAbsen(tgl).includes("T")} />`}<div class="mb8"><${Counts} st=${tampil} opts=${L.opsiAbsen(tgl)} /></div>
    <${Card} title=${`${list.length} santri`}>${list.map(s => html`<${AbsenItem} s=${s} opts=${L.opsiAbsen(tgl)} sub=${L.absenKet(s.id, tgl, jam)} kunci=${L.ketSurat(surat(s))} value=${tampil[s.id]} onChange=${v => setSt({ ...st, [s.id]: v })} />`)}</${Card}>
    <div class="sticky-act"><${Btn} onClick=${save} icon="check">${ex ? "Simpan perubahan" : labelSimpanAbsen(tampil)}</${Btn}></div></div>`;
}

// ---------- Jurnal Mengajar (menu terpisah dari absen; disimpan pada pertemuan yang sama) ----------
const HARI_JURNAL = 14;
const pertemuanSaya = (st, mapel) => { const batas = L.ymd(new Date(Date.now() - HARI_JURNAL * 864e5)); return all("absenKelas").filter(d => d.guru === st.id && d.mapel === mapel && d.tanggal >= batas).sort((a, b) => (b.tanggal + b.jadwal).localeCompare(a.tanggal + a.jadwal)); };
export const jurnalKosong = (st, mapel) => pertemuanSaya(st, mapel).filter(d => !d.materi);
const labelPertemuan = d => { const j = L.jadwalAll().find(x => x.id === d.jadwal), jm = j ? L.jamById(j.jam) : null; return `${L.fmtTgl(d.tanggal)}${jm ? " · " + jm.nama : " · di luar jadwal"}`; };

export function JurnalPilih({ mapel }) {
  useApp();
  const st = me(), m = L.mapelById(mapel), tgl = L.today(), hari = L.hariIni(), semua = pertemuanSaya(st, mapel), kosong = semua.filter(d => !d.materi), isi = semua.filter(d => d.materi);
  const belumAbsen = L.jadwalHari(tgl).filter(j => j.guru === st.id && j.mapel === mapel && !get("absenKelas", L.absenKelasKey(j.id, tgl)));
  const baris = d => html`<${Row} name=${`Kelas ${d.kelas}`} sub=${d.materi ? `${labelPertemuan(d)} · ${d.materi}` : labelPertemuan(d)} icon=${html`<${Icon} n="bookopen" s=${18} />`}
    right=${html`<${Pill} t=${d.materi ? "Terisi" : "Isi jurnal"} tone=${d.materi ? "green" : "gold"} />`} onClick=${() => nav.go("jurnalKelas", { jid: d.jadwal, kelas: d.kelas, mapel, tgl: d.tanggal })} />`;
  const kls = kelasAjar(st, mapel);
  return html`<${SubHeader} title="Jurnal Mengajar" sub=${`${m.nama} · ${HARI_JURNAL} hari terakhir`} /><div class="wrap">
    ${kls.length ? html`<${Card} title="Silabus kelas Anda"><div class="slb-list">${kls.map(k => html`<${ProgresMini} mapel=${mapel} kelas=${k} onClick=${() => nav.go("silabusEdit", { mapel, kelas: k })} />`)}</div></${Card}>` : null}
    <${Card} title=${`Belum diisi (${kosong.length})`}>${kosong.length ? html`<div class="list">${kosong.map(baris)}</div>` : html`<${Empty} t="Semua jurnal sudah diisi." icon="check" />`}</${Card}>
    ${belumAbsen.length ? html`<${Card} title="Jadwal hari ini — absen dulu"><p class="small" style="margin:-4px 0 6px">Jurnal diisi setelah absen kelas pada pertemuan tersebut.</p><div class="list">${belumAbsen.map(j => { const jm = L.jamById(j.jam); return html`<${Row} name=${`Kelas ${j.kelas}`} sub=${`${hari} · ${jm.nama} ${jm.mulai}–${jm.selesai}`} icon=${html`<${Icon} n="checksq" s=${18} />`} right=${html`<${Pill} t="Isi absen" tone="blue" />`} onClick=${() => nav.go("absenKelas", { jid: j.id, kelas: j.kelas, mapel })} />`; })}</div></${Card}>` : null}
    ${isi.length ? html`<${Card} title=${`Sudah diisi (${isi.length})`}><div class="list">${isi.map(baris)}</div></${Card}>` : null}
  </div>`;
}

export function JurnalKelas({ jid, kelas, mapel, tgl: t0 }) {
  useApp();
  const tgl = t0 || L.today(), key = L.absenKelasKey(jid, tgl), ex = get("absenKelas", key), m = L.mapelById(mapel), sil = silabusDari(mapel, kelas, tgl), butir = (sil && sil.butir) || [], smtJ = L.semesterKini(tgl).nama.toLowerCase();
  // v-silabus: materi dipilih dari silabus (bila ada); teks bebas tetap ada sebagai tambahan/cadangan. Field "materi" tetap ditulis untuk rekap lama.
  const adaPilih = !!(ex && Array.isArray(ex.silabus) && ex.silabus.length);
  const [per, setPer] = useState(() => (adaPilih ? Object.fromEntries(ex.silabus.map(id => [id, (ex.capaiPer || {})[id] || ex.capai || "tuntas"])) : {})), pilih = Object.keys(per); // ketercapaian ditulis per materi
  // materi yang dulu dipilih tetapi sudah tidak ada di silabus (silabusnya diganti) pindah ke tulisan sendiri, tidak hilang dari jurnal
  const [materi, setMateri] = useState(() => { if (!ex) return ""; if (!adaPilih || !butir.length) return ex.materi || ""; if (ex.silabus.every(id => butir.some(b => b.id === id))) return ex.materiLain || "";
    let t = ex.materi || ""; butir.filter(b => ex.silabus.includes(b.id)).forEach(b => { t = t.replace(b.materi, ""); }); return t.split(";").map(x => x.trim()).filter(Boolean).join("; "); });
  const [target, setTarget] = useState(ex ? ex.target || "" : "");
  const [metode, setMetode] = useState((ex && ex.metode) || ""), [catatan, setCatatan] = useState((ex && ex.catatanKelas) || "");
  if (!ex) return html`<${SubHeader} title=${"Jurnal Kelas " + kelas} sub=${`${m.nama} · ${L.fmtTgl(tgl)}`} /><div class="wrap"><${Card}><${Empty} t="Absen kelas untuk pertemuan ini belum diisi. Isi absen dulu, lalu jurnal." icon="checksq" />
    <${Btn} onClick=${() => nav.go("absenKelas", { jid, kelas, mapel, tgl })} icon="checksq">Isi absen kelas</${Btn}></${Card}></div>`;
  const pilihOk = butir.length ? pilih.filter(id => butir.some(b => b.id === id)) : pilih, tulis = materi.replace(/\s*\n+\s*/g, "; ").trim(), gabung = susunMateri(butir, pilihOk, tulis), capaiPer = Object.fromEntries(pilihOk.map(id => [id, per[id]]));
  // yang ditulis sendiri ternyata ada di silabus: diberi tahu, supaya kemajuan silabus tidak berubah diam-diam
  const kembar = butir.find(b => !pilihOk.includes(b.id) && tulis.split(";").some(t => samaMateri(t, b.materi)));
  const save = async () => {
    if (!gabung) { toast(butir.length ? "Pilih dari silabus atau tulis sendiri materinya" : "Materi wajib diisi", "err"); return; }
    const cur = get("absenKelas", key) || ex; // dibaca ulang tepat sebelum simpan: status absen yang baru diubah orang lain tidak tertimpa
    const rec = { ...cur, materi: gabung, target: target.trim(), materiLain: tulis, silabus: pilihOk, tema: temaDari(butir, pilihOk), capaiPer, capai: ringkasCapai(capaiPer), metode: metode.trim(), catatanKelas: catatan.trim(), ...(cur.materi ? { diubah: { oleh: me().id, ts: Date.now() } } : {}) };
    if (await put("absenKelas", key, rec)) {
      if (cur.materi) await logUbah("ubah", "absenKelas", key, `Jurnal kelas ${kelas} ${m.nama} ${L.fmtTgl(tgl)}`, cur);
      toast(cur.materi ? "Jurnal diperbarui" : "Jurnal tersimpan"); nav.back();
    }
  };
  return html`<${SubHeader} title=${(ex.materi ? "Ubah Jurnal Kelas " : "Jurnal Kelas ") + kelas} sub=${`${m.nama} · ${L.fmtTgl(tgl)}`} />
    <div class="wrap"><div class="mb8"><${ProgresMini} mapel=${mapel} kelas=${kelas} smt=${smtJ} judul=${"Silabus kelas " + kelas} onClick=${() => nav.go("silabusEdit", { mapel, kelas, smt: smtJ })} /></div>
    ${butir.length ? html`<${Card} title="Materi yang diajarkan" cls="jr-materi"><p class="slb-kaki atas">Pilih dari silabus, tulis sendiri, atau keduanya.</p>
        <div class="jr-dua"><div><h4>Dari silabus${pilihOk.length ? html`<small>${pilihOk.length} dipilih</small>` : null}</h4>
        <${PilihButir} sil=${sil} mapel=${mapel} kelas=${kelas} tgl=${tgl} pilih=${per} onPilih=${setPer} /></div>
        <div><h4><label for="jr-tulis">Tulis sendiri</label></h4><textarea id="jr-tulis" class="in" rows="2" maxlength="300" value=${materi} placeholder="Misal: latihan soal, variasi, atau materi tambahan" onInput=${e => setMateri(e.target.value)}></textarea>
          ${kembar ? html`<p class="slb-kaki">“${kembar.materi}” ada di silabus${pilihOk.length ? ". Pilih dari silabus supaya ikut dihitung." : ", jadi ikut dihitung tuntas."} <button type="button" class="link" onClick=${() => { setPer({ ...per, [kembar.id]: "tuntas" }); setMateri(tulis.split(";").filter(t => !samaMateri(t, kembar.materi)).map(t => t.trim()).join("; ")); }}>Pindahkan ke pilihan silabus</button></p>` : html`<p class="slb-kaki">Tercatat di jurnal, tetapi tidak menambah kemajuan silabus.</p>`}</div></div>
        ${gabung && pilihOk.length && tulis ? html`<p class="slb-kaki">Tercatat: <b>${gabung}</b></p>` : null}</${Card}>`
      : html`<p class="slb-kaki atas">${sil ? "Silabus kelas ini belum berisi materi." : "Silabus semester ini belum dibuat."}${bolehUbahSilabus(me(), mapel, kelas) ? html` <button type="button" class="link" onClick=${() => nav.go("silabusEdit", { mapel, kelas, smt: smtJ })}>Buat silabus</button>` : null}</p>`}
    <${Card} title="Jurnal mengajar">${butir.length ? null : html`<${Field} label="Materi yang diajarkan"><input class="in" value=${materi} placeholder="Misal: Descriptive text" onInput=${e => setMateri(e.target.value)} /></${Field}>`}
      <${Field} label="Target untuk siswa"><textarea class="in" value=${target} placeholder="Misal: siswa mampu menyusun 1 paragraf" onInput=${e => setTarget(e.target.value)}></textarea></${Field}>
      <${Field} label="Metode" hint="Boleh kosong"><input class="in" value=${metode} maxlength="80" placeholder="Misal: ceramah, praktik, diskusi kelompok" onInput=${e => setMetode(e.target.value)} /></${Field}>
      <${Field} label="Catatan kelas" hint="Boleh kosong · keadaan kelas secara umum, tanpa menulis nama santri"><input class="in" value=${catatan} maxlength="160" placeholder="Misal: 3 santri belum hafal doa wudhu" onInput=${e => setCatatan(e.target.value)} /></${Field}></${Card}>
    <div class="sticky-act"><${Btn} onClick=${save} icon="check">${ex.materi ? "Simpan perubahan" : "Simpan jurnal"}</${Btn}></div></div>`;
}

export function NilaiPilih({ mapel }) {
  useApp();
  const st = me(), m = L.mapelById(mapel);
  return html`<${SubHeader} title="Input Nilai" sub=${m.nama} /><div class="wrap"><${Card}><div class="list">
    ${kelasAjar(st, mapel).map(k => { const ss = L.santriKelas(k), kr = ss.filter(x => L.kurangNilai(x.id, mapel).length).length, kosong = ss.length && ss.every(x => L.nilaiKosong(x.id, mapel));
      return html`<${Row} name=${"Kelas " + k} sub=${ss.length ? `${ss.length} santri` : "Belum ada santri"} icon=${html`<${Icon} n="edit" s=${18} />`}
        right=${html`<${Pill} t=${!ss.length ? "—" : kosong ? "Belum diisi" : kr ? kr + " belum lengkap" : "Lengkap"} tone=${!kr ? "green" : kosong ? "muted" : "red"} />`} onClick=${() => nav.go("nilaiMapel", { mapel, kelas: k })} />`; })}</div></${Card}>
    <p class="fab-note">Nilai yang tidak diisi dihitung 0 di rapor. Pastikan semua sudah lengkap sebelum rapor dicetak.</p></div>`;
}

// Nilai projek bisa lebih dari satu: nilai projek di rapor = rata-rata projek yang dinilai untuk santri itu; tanpa nilai projek sama sekali = 0 (v6.37)
export function NilaiMapel({ mapel, kelas }) {
  useApp();
  const m = L.mapelById(mapel), list = L.santriKelas(kelas), key = L.nilaiKey(mapel, kelas), ex = get("nilaiMapel", key) || {};
  const [tab, setTab] = useState("projek");
  const [pl, setPl] = useState(() => ex.projekList ? ex.projekList.map(x => ({ ...x })) : ex.projek && Object.keys(ex.projek).length ? [{ id: "p1", nama: "Projek 1" }] : [{ id: "p1", nama: "Projek 1" }]);
  const [pn, setPn] = useState(() => JSON.parse(JSON.stringify(ex.projekNilai || (ex.projek ? { p1: ex.projek } : {}))));
  const [pa, setPa] = useState(pl[0] ? pl[0].id : null); const [ed, setEd] = useState(null);
  // v6.27: santri pindahan → UTS, UAS & aspek dari kelas lama diisikan otomatis (nilai projek lama tetap dihitung di rapor)
  const lama = useMemo(() => { const o = {}; list.forEach(s => { const x = L.nilaiMapelLama(s.id, mapel, kelas); if (Object.keys(x).length) o[s.id] = x; }); return o; }, []);
  const isi = (cur, f) => { const o = { ...(cur || {}) }; Object.entries(lama).forEach(([id, x]) => { if ((o[id] === "" || o[id] == null) && x[f] != null) o[id] = x[f]; }); return o; };
  const [v, setV] = useState(() => ({ pts: isi(ex.pts, "pts"), pas: isi(ex.pas, "pas") }));
  const [asp, setAsp] = useState(() => { const o = JSON.parse(JSON.stringify(ex.aspek || {})); Object.entries(lama).forEach(([id, x]) => { if (!x.aspek) return; const c = { ...(o[id] || {}) }; Object.entries(x.aspek).forEach(([i, y]) => { if (c[i] === "" || c[i] == null) c[i] = y; }); o[id] = c; }); return o; });
  const clamp = val => (val === "" ? "" : Math.max(0, Math.min(100, Number(val))));
  const set = (f, id, val) => setV({ ...v, [f]: { ...v[f], [id]: clamp(val) } });
  const setP = (pid, id, val) => setPn({ ...pn, [pid]: { ...(pn[pid] || {}), [id]: clamp(val) } });
  const setA = (id, i, val) => setAsp({ ...asp, [id]: { ...(asp[id] || {}), [i]: clamp(val) } });
  const rataProjek = id => { const xs = pl.map(p => (pn[p.id] || {})[id]).filter(x => x !== "" && x != null).map(Number); return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null; };
  const pjLama = id => (lama[id] || {}).projek, hitung = id => L.rumusNilai({ pj: rataProjek(id) ?? pjLama(id), uts: v.pts[id], uas: v.pas[id], aspek: m.aspek.map((_, i) => (asp[id] || {})[i]), hadir: L.kehadiranKelas(id, mapel).pct });
  const akhir = id => hitung(id).akhir;
  // v19.8 satu data: yang dikirim hanya kotak nilai yang berubah dibanding isi saat layar dibuka (digabung per kotak di server),
  // jadi dua guru / dua HP yang mengisi kelas yang sama tidak saling menghapus nilai.
  const [buka] = useState(() => JSON.parse(JSON.stringify({ ts: ex.ts || 0, d: { projekList: ex.projekList, projekNilai: ex.projekNilai, projek: ex.projek, pts: ex.pts, pas: ex.pas, aspek: ex.aspek } })));
  const kini = get("nilaiMapel", key), diubahLain = !!kini && (kini.ts || 0) !== buka.ts;
  const save = async () => { const projek = {}; list.forEach(s => { const r = rataProjek(s.id) ?? pjLama(s.id); if (r != null) projek[s.id] = r; });
    // nilai santri yang tidak ada di kelas ini lagi (pindah kelas) tidak ikut terhapus: hanya santri di daftar yang dibandingkan
    const ids = new Set(list.map(x => x.id)), diKelas = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ids.has(k)));
    const lamaD = buka.d, awal = { projekList: lamaD.projekList, projekNilai: Object.fromEntries(Object.entries(lamaD.projekNilai || {}).map(([k, o]) => [k, diKelas(o)])), projek: diKelas(lamaD.projek), pts: diKelas(lamaD.pts), pas: diKelas(lamaD.pas), aspek: diKelas(lamaD.aspek) };
    const baru = { projekList: pl.map(x => (x.tgl ? x : { ...x, tgl: L.today() })), projekNilai: Object.fromEntries(Object.entries(pn).map(([k, o]) => [k, diKelas(o)])), projek, pts: diKelas(v.pts), pas: diKelas(v.pas), aspek: diKelas(asp) };
    const tambal = bedaTambal(awal, baru);
    // projek yang dihapus: seluruh nilainya dibuang (bukan hanya santri di daftar)
    Object.keys(lamaD.projekNilai || {}).forEach(k => { if (!pn[k]) tambal.projekNilai = { ...(tambal.projekNilai || {}), [k]: HAPUS }; });
    if (await put("nilaiMapel", key, { mapel, kelas, sem: L.kodeSemester(), ...tambal, guru: me().id, ts: Date.now() }, { gabung: true })) { toast("Nilai tersimpan"); nav.back(); } };
  const tambah = () => { const id = "p" + (Math.max(0, ...pl.map(p => Number(p.id.slice(1)) || 0)) + 1); setEd({ id, nama: `Projek ${pl.length + 1}`, tgl: L.today(), baru: true }); };
  const simpanP = () => { if (!ed.nama.trim()) return; const tgl = ed.tgl || L.today(); if (ed.baru) { setPl([...pl, { id: ed.id, nama: ed.nama.trim(), tgl }]); setPa(ed.id); } else setPl(pl.map(p => (p.id === ed.id ? { ...p, nama: ed.nama.trim(), tgl } : p))); setEd(null); };
  const hapusP = () => { const np = pl.filter(p => p.id !== ed.id), nn = { ...pn }; delete nn[ed.id]; setPl(np); setPn(nn); setPa(np[0] ? np[0].id : null); setEd(null); };
  const num = (val, lab, on) => html`<input type="number" min="0" max="100" inputmode="numeric" value=${val ?? ""} aria-label=${lab} onInput=${e => on(e.target.value)} />`;
  const nm = s => html`<td class="nm-sel"><b>${s.nama}</b></td>`;
  const cur = pl.find(p => p.id === pa);
  const [imp, setImp] = useState(false); const [saring, setSaring] = useState(false);
  const pakaiImpor = (h, info) => {
    let npl = [...pl], npn = JSON.parse(JSON.stringify(pn));
    h.projekNama.forEach((nama, i) => { if (!h.projek[i]) return; let p = npl.find(x => x.nama.toLowerCase() === nama.toLowerCase());
      if (!p) { const kosong = npl.find(x => !Object.keys(npn[x.id] || {}).length); if (kosong && npl.length === 1 && /^projek 1$/i.test(kosong.nama)) { kosong.nama = nama; p = kosong; } else { p = { id: "p" + (Math.max(0, ...npl.map(x => Number(x.id.slice(1)) || 0)) + 1), nama, tgl: L.today() }; npl.push(p); } }
      npn[p.id] = { ...(npn[p.id] || {}), ...h.projek[i] }; });
    setPl(npl); setPn(npn); if (npl[0]) setPa(npl[0].id);
    setV({ pts: { ...v.pts, ...h.pts }, pas: { ...v.pas, ...h.pas } });
    const na = { ...asp }; Object.entries(h.aspek).forEach(([sid, o]) => { na[sid] = { ...(na[sid] || {}), ...o }; }); setAsp(na);
    setImp(false);
    toast(`Nilai ${info.cocok} santri terisi dari ${info.dok}${info.lewat.length ? ` · ${info.lewat.length} nama tidak dikenali` : ""}. Periksa lalu Simpan nilai.`);
  };
  // v6.37 tampilan baru (keputusan pengguna): tab menurut waktu, kotak kosong ditandai, ringkasan & saringan "belum diisi". Data yang tersimpan tidak diubah.
  const ada = x => x !== "" && x != null, pend = L.namaAspekPendek;
  const kProjek = id => rataProjek(id) == null && !ada(pjLama(id)), kUts = id => !ada(v.pts[id]);
  const kAkhir = id => !ada(v.pas[id]) || m.aspek.some((_, i) => !ada((asp[id] || {})[i]));
  const nP = list.filter(x => kProjek(x.id)).length, nT = list.filter(x => kUts(x.id)).length, nA = list.filter(x => kAkhir(x.id)).length;
  const lbl = (t, n) => html`${t}${n ? html`<i class="nm7-n" aria-label=${n + " belum diisi"}>${n}</i>` : null}`;
  const kurangIni = tab === "projek" ? (cur ? list.filter(x => !ada((pn[cur.id] || {})[x.id])).length : 0) : tab === "uts" ? nT : nA;
  const tampil = !saring ? list : list.filter(x => (tab === "projek" ? cur && !ada((pn[cur.id] || {})[x.id]) : tab === "uts" ? kUts(x.id) : kAkhir(x.id)));
  const inp = (val, lab, on) => html`<input type="number" min="0" max="100" inputmode="numeric" class=${ada(val) ? "" : "kosong"} value=${val ?? ""} aria-label=${lab} placeholder="–" onInput=${e => on(e.target.value)} />`;
  const alat = html`<div class="nm7-alat"><span class=${"nm7-ring " + (kurangIni ? "ada" : "ok")}>${kurangIni ? `${kurangIni} santri belum diisi` : "Semua sudah diisi"}</span>
    ${kurangIni || saring ? html`<button type="button" class=${"nm7-saring " + (saring ? "on" : "")} aria-pressed=${saring} onClick=${() => setSaring(!saring)}>${saring ? "Tampilkan semua" : "Hanya yang belum"}</button>` : null}</div>`;
  const baris = s => { const hs = hitung(s.id), a = hs.akhir, r = rataProjek(s.id) ?? pjLama(s.id);
    return html`<div class=${"nm7-kartu " + (kAkhir(s.id) ? "belum" : "")}>
      <div class="nm7-nama"><b>${s.nama}</b><span class="nm7-hasil">Projek ${r ?? 0} · PAS ${hs.pas ?? "–"} · Nilai akhir <b class=${a == null ? "" : a < L.KKM ? "t-red" : "t-green"}>${a ?? "–"}</b></span></div>
      <div class="nm7-isian">
        <label><span>UAS</span>${inp(v.pas[s.id], "UAS " + s.nama, x => set("pas", s.id, x))}</label>
        ${m.aspek.map((t, i) => html`<label><span title=${t}>${pend(t)}</span>${inp((asp[s.id] || {})[i], t + " " + s.nama, x => setA(s.id, i, x))}</label>`)}</div></div>`; };
  return html`<${SubHeader} title=${`Nilai ${m.nama} · ${kelas}`} sub=${`${list.length} santri`}><${Seg} diam items=${[["projek", lbl("Projek", nP)], ["uts", lbl("Tengah Smt", nT)], ["akhir", lbl("Akhir Smt", nA)]]} value=${tab} onChange=${t => { setTab(t); setSaring(false); }} /></${SubHeader}>
    <div class="wrap nm7">${diubahLain ? html`<div class="note"><${Icon} n="alert" s=${18} /><span><b>Nilai sudah diubah orang lain sejak layar dibuka.</b> Saat disimpan, hanya kotak yang Anda ubah yang ditulis; nilai lain tetap. <button type="button" class="link" onClick=${() => nav.replace("nilaiMapel", { mapel, kelas, muat: Date.now() })}>Muat ulang isian terbaru</button> (isian Anda yang belum disimpan hilang).</span></div>` : null}<button class="nm7-impor" onClick=${() => setImp(true)}><${Icon} n="upload" s=${17} /> Isi dari dokumen <small>Excel · foto · PDF</small></button>
    ${imp ? html`<${ImporNilai} mapel=${mapel} kelas=${kelas} onClose=${() => setImp(false)} onHasil=${pakaiImpor} />` : null}
    ${tab === "projek" ? html`<p class="nm7-ket">Nilai projek = rata-rata projek yang dikerjakan santri. Belum ada nilai projek sama sekali = 0.</p>
      <div class="proj-chips">${pl.map(p => html`<button type="button" class=${"pchip " + (p.id === pa ? "on" : "")} aria-pressed=${p.id === pa} onClick=${() => (p.id === pa ? setEd({ ...p }) : setPa(p.id))}>${p.nama}${p.tgl ? html` <small style="opacity:.7">${L.fmtShort(p.tgl)}</small>` : null}${p.id === pa ? html` <${Icon} n="edit" s=${14} />` : null}</button>`)}
        <button type="button" class="pchip add" onClick=${tambah}><${Icon} n="plus" s=${16} /> Projek</button></div>
      ${cur ? html`${alat}<${Card} title=${cur.nama} right=${html`<small>${Object.values(pn[cur.id] || {}).filter(ada).length}/${list.length} dinilai</small>`}><table class="tbl nm7-tbl"><thead><tr><th>Santri</th><th class="c">Nilai</th><th class="c">Rata projek</th></tr></thead><tbody>
        ${tampil.map(s => { const r = rataProjek(s.id) ?? pjLama(s.id); return html`<tr>${nm(s)}<td class="c">${inp((pn[cur.id] || {})[s.id], cur.nama + " " + s.nama, x => setP(cur.id, s.id, x))}</td><td class="c"><b class=${r == null ? "t-red" : r < L.KKM ? "t-red" : "t-green"}>${r ?? 0}</b></td></tr>`; })}</tbody></table></${Card}>`
        : html`<${Card}><${Empty} t="Belum ada projek. Ketuk + Projek." icon="layers" /></${Card}>`}`
    : tab === "uts" ? html`<p class="nm7-ket">Nilai UTS tampil di rapor tengah semester. Yang tidak diisi dihitung 0.</p>${alat}
      <${Card}><table class="tbl nm7-tbl"><thead><tr><th>Santri</th><th class="c">Hadir</th><th class="c">UTS</th></tr></thead><tbody>
      ${tampil.map(s => { const kh = L.kehadiranKelas(s.id, mapel).pct; return html`<tr>${nm(s)}<td class="c small">${kh == null ? "–" : kh + "%"}</td><td class="c">${inp(v.pts[s.id], "UTS " + s.nama, x => set("pts", s.id, x))}</td></tr>`; })}</tbody></table></${Card}>`
    : html`<p class="nm7-ket">PAS & nilai akhir dihitung otomatis (rumus di tombol ?). Kosong = 0 · KKM ${L.KKM}.</p>${alat}
      <div class="nm7-daftar">${tampil.map(baris)}</div>`}
    ${saring && !tampil.length ? html`<${Card}><${Empty} t="Semua sudah diisi di tab ini." icon="check" /></${Card}>` : null}
    <div class="sticky-act"><${Btn} onClick=${save} icon="check">Simpan nilai</${Btn}></div></div>
    <${Sheet} open=${!!ed} title=${ed && ed.baru ? "Tambah projek" : "Ubah projek"} onClose=${() => setEd(null)}>${ed ? html`
      <${Field} label="Nama projek"><input class="in" value=${ed.nama} placeholder="Misal: Poster tata cara wudhu" onInput=${e => setEd({ ...ed, nama: e.target.value })} /></${Field}>
      <${Field} label="Tanggal projek" hint="Dipakai untuk rekap projek per pekan/bulan"><input class="in" type="date" value=${ed.tgl || ""} onInput=${e => setEd({ ...ed, tgl: e.target.value })} /></${Field}>
      <div class="btn-row">${!ed.baru ? html`<${Btn} kind="outline" icon="trash" onClick=${hapusP}>Hapus projek</${Btn}>` : null}<${Btn} disabled=${!ed.nama.trim()} onClick=${simpanP}>${ed.baru ? "Tambah" : "Simpan"}</${Btn}></div>
      ${!ed.baru ? html`<p class="small mt8">Menghapus projek juga menghapus nilainya. Perubahan tersimpan setelah menekan Simpan nilai.</p>` : null}` : null}</${Sheet}>`;
}

export function RekapKelasPilih({ mapel }) {
  const st = me();
  return html`<${SubHeader} title="Rekap Kehadiran" sub=${L.mapelById(mapel).nama} /><div class="wrap"><${Card}><div class="list">
    ${kelasAjar(st, mapel).map(k => html`<${Row} name=${"Kelas " + k} sub=${L.santriKelas(k).length + " santri"} icon=${html`<${Icon} n="chart" s=${18} />`} onClick=${() => nav.go("rekapKelas", { mapel, kelas: k })} />`)}</div></${Card}></div>`;
}
export function RekapKelas({ mapel, kelas }) {
  useApp();
  const p = usePeriode("bulanan", null, "kbm"), list = L.santriKelas(kelas);
  return html`<${SubHeader} title=${`Kehadiran Kelas ${kelas}`} sub=${(mapel ? L.mapelById(mapel).nama : "Semua mapel") + ` · ${list.length} santri`} />
    <div class="wrap rp-wrap">${p.bar}
      ${mapel ? html`<${Evaluasi} judulLuar=${false} ev=${denganLalu(x => evMapel([[mapel, kelas]], x, { nilai: p.jenis !== "bulanan" }), p.jenis, p.rg)} /><${SekatRinci} t="Rincian per santri" />` : null}
      <${Panel} ic="users" warna="hijau" judul="Kehadiran santri" ket="Dari pertemuan yang sudah diabsen" persen besar=${(v => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) + "%" : null))(list.map(s => L.kehadiranKelas(s.id, mapel, p.rg).pct).filter(x => x != null))}
        rows=${list.map(s => { const k = L.kehadiranKelas(s.id, mapel, p.rg); return { nama: s.nama, sub: k.sesi ? `${L.lengkapAbsen(k, "pertemuan").teks}${k.A ? ` · alpa ${k.A}` : ""}` : "", nilai: k.pct, v: k.pct == null ? "—" : k.pct + "%" }; })} /></div>`;
}
