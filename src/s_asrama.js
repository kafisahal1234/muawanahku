import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, Tile, LiburTutup, Card, SubHeader, Stat, Row, Pill, Btn, Empty, Seg, StatusPick, Section, AbsenItem, Counts, Hint, SearchBox, Sheet, Field, CentangSemua } from "./ui.js";
import { all, get, put, del, toast } from "./store.js";
import { DATA } from "./data.js";
import * as L from "./logic.js";
import { logUbah } from "./s_koreksi.js";
import { AbsenSelesai } from "./common.js";
import { me } from "./common.js";
import * as KH from "./s_khidmah.js";

const waktuNow = () => { const h = L.wib().j; return h < 5 ? "tahajud" : h < 7 ? "subuh" : h < 8 ? "apel" : h < 11 ? "dhuha" : h < 15 ? "dzuhur" : h < 17 ? "ashar" : h < 19 ? "maghrib" : "isya"; };

export function Motd({ tgl: t0, waktu: w0, ubah }) {
  useApp();
  const mine = L.asramaOf(me().id), pondok = mine.pondok, tgl = t0 || L.today();
  const [w, setW] = useState(w0 || waktuNow());
  const lt = !ubah && L.liburTotal(tgl, pondok); // v6.74: Semua libur → absen MOTD ditutup
  if (lt) return html`<${LiburTutup} title="Absen MOTD" sub=${`Pondok ${pondok} · ${L.fmtShort(tgl)}`} lb=${lt} />`;
  const isi = k => L.ASRAMA.some(a => a.pondok === pondok && get("motd", L.motdKey(a.id, tgl, k)));
  return html`<${SubHeader} title=${ubah ? "Koreksi Absen MOTD" : "Absen MOTD"} sub=${`Pondok ${pondok} · semua asrama · ${L.fmtShort(tgl)}`}>
    <${Seg} diam small items=${L.WAKTU.map(([k, l]) => [k, (isi(k) ? "✓ " : "") + l])} value=${w} onChange=${setW} /></${SubHeader}><${MotdList} key=${w + tgl} w=${w} pondok=${pondok} mine=${mine.id} tgl=${tgl} ubah=${ubah} />`;
}
function MotdList({ w, pondok, mine, tgl, ubah }) {
  useApp();
  const asr = L.ASRAMA.filter(a => a.pondok === pondok);
  const [f, setF] = useState("all"); const [q, setQ] = useState("");
  const docs = asr.map(a => get("motd", L.motdKey(a.id, tgl, w))).filter(Boolean);
  const [st, setSt] = useState(() => { const o = {}; asr.forEach(a => { const ex = get("motd", L.motdKey(a.id, tgl, w)); L.santriAsrama(a.id).forEach(s => (o[s.id] = (ex && ex.status[s.id]) || L.absenAwal(s.id, tgl))); }); return o; });
  const label = L.WAKTU.find(x => x[0] === w)[1];
  const last = docs.sort((x, y) => y.ts - x.ts)[0];
  const save = async () => {
    let ok = true;
    for (const a of asr) { const sub = {}, ex = get("motd", L.motdKey(a.id, tgl, w)); L.santriAsrama(a.id).forEach(s => (sub[s.id] = st[s.id]));
      ok = (await put("motd", L.motdKey(a.id, tgl, w), { asrama: a.id, pondok, tanggal: tgl, waktu: w, status: sub, guru: (ex && ex.guru) || me().id, ts: ex ? ex.ts : Date.now(), ...(ex ? { diubah: { oleh: me().id, ts: Date.now() } } : {}) })) && ok; }
    if (!ok) return;
    if (last) { await logUbah("ubah", "motd", L.motdKey(mine, tgl, w), `Absen MOTD ${label} Pondok ${pondok} ${L.fmtTgl(tgl)}`); toast(`Absen ${label} diperbarui`); nav.back(); }
    else toast(`Absen ${label} Pondok ${pondok} tersimpan`);
  };
  if (last && !ubah) { const gab = Object.assign({}, ...docs.map(d => d.status || {}));
    return html`<${AbsenSelesai} judul=${`Absen ${label} sudah diisi`} oleh=${last.guru} ts=${last.ts} st=${gab} opts=${["H", "M", "S", "I", "A"]} modul="asrama"
      grup=${asr.map(a => ({ nama: a.nama, list: L.santriAsrama(a.id) }))} extra=${html`<p class="small center">Alpa & masbuq otomatis tercatat sebagai pelanggaran ringan.</p>`} />`; }
  const shown = asr.filter(a => f === "all" || a.id === f);
  const match = s => !q || s.nama.toLowerCase().includes(q.toLowerCase());
  return html`<div class="wrap">
    ${last ? html`<${Hint}>Mengoreksi absen ${label} yang diisi ${L.staffAman(last.guru).pendek} pukul ${L.fmtJam(last.ts)}.</${Hint}>` : html`<${Hint}>Satu ustadz bertugas mengisi untuk semua santri Pondok ${pondok}. Alpa & masbuq otomatis jadi pelanggaran ringan.</${Hint}>`}
    <div class="seg small mb8">${[["all", "Semua"], ...asr.map(a => [a.id, a.nama.replace("bin Abi ", "b. ").replace("bin ", "b. ")])].map(([k, lab]) => html`<button class=${k === f ? "on" : ""} onClick=${() => setF(k)}>${lab}${k === mine ? " ★" : ""}</button>`)}</div>
    <${SearchBox} value=${q} onInput=${setQ} />
    <${Card}><${Counts} st=${(() => { const ids = new Set(shown.flatMap(a => L.santriAsrama(a.id).map(x => x.id))); return Object.fromEntries(Object.entries(st).filter(([id]) => ids.has(id))); })()} opts=${["H", "M", "S", "I", "A"]} />
      ${shown.map(a => { const l = L.santriAsrama(a.id).filter(match); return l.length ? html`<div class="grp">${a.nama} · ${L.staffAman(a.musyrif).pendek}</div>
        ${l.map(s => html`<${AbsenItem} s=${s} sub=${L.absenKet(s.id, tgl)} opts=${["H", "M", "S", "I", "A"]} value=${st[s.id]} onChange=${v => setSt({ ...st, [s.id]: v })} />`)}` : null; })}</${Card}>
    <div class="sticky-act"><${Btn} onClick=${save} icon="check">Simpan absen ${label}</${Btn}></div></div>`;
}

// santri yang masih perlu diisi pada tanggal itu (yang izin / hari tidak dinilai boleh dilewati)
const perluIsi = (list, tgl) => list.filter(s => !get("mutabaah", L.mutKey(s.id, tgl)) && !L.alasanTidakDinilai(s.id, tgl));
export function Mutabaah({ tgl: t0, sid: s0, ubah }) {
  useApp();
  const a = L.asramaOf(me().id), list = L.santriAsrama(a.id), tgl = t0 || L.today(), lampau = tgl < L.today();
  const [rapel, setRapel] = useState(false);
  const sudah = s => !!get("mutabaah", L.mutKey(s.id, tgl)), belum = perluIsi(list, tgl);
  const [sid, setSid] = useState(s0 || (belum[0] || list[0] || {}).id);
  const rapelBar = !ubah ? html`<${RapelBar} aid=${a.id} list=${list} tgl=${tgl} open=${rapel} setOpen=${setRapel} />` : null;
  const ltM = !ubah && L.liburTotal(tgl, a.pondok); // v6.74: Semua libur → tidak ada isian (termasuk susulan)
  if (ltM) return html`<${LiburTutup} title="Mutaba'ah" sub=${`Asrama ${a.nama} · ${L.fmtTgl(tgl)}`} lb=${ltM} />`;
  if (!ubah && L.liburMutabaah(tgl, a.pondok)) return html`<${SubHeader} title="Mutaba'ah" sub=${`Asrama ${a.nama} · ${L.fmtTgl(tgl)}`} />
    <div class="wrap">${rapelBar}<${Card}><${Empty} t="Hari Sabtu dan Ahad libur mutaba'ah. Pengisian berjalan Senin–Jumat, dan hari libur tidak mengurangi nilai santri." icon="calendar" /></${Card}></div>`;
  if (!ubah && lampau && !L.bisaRapel(tgl, a.pondok)) return html`<${SubHeader} title="Mutaba'ah" sub=${`Asrama ${a.nama} · ${L.fmtTgl(tgl)}`} />
    <div class="wrap"><${Card}><${Empty} t=${`Batas isi menyusul sudah lewat. Mutaba'ah hanya bisa dirapel paling lambat ${L.RAPEL_HARI} hari.`} icon="calendar" /></${Card}></div>`;
  const td = L.mutTidakDinilai(a.id, tgl);
  return html`<${SubHeader} title=${ubah ? "Koreksi Mutaba'ah" : lampau ? "Mutaba'ah · Menyusul" : "Mutaba'ah"} sub=${`Asrama ${a.nama} · ${L.fmtTgl(tgl)} · ${list.filter(sudah).length}/${list.length} sudah diisi`}>
      <div class="seg small" style="margin-top:12px">${list.map(s => { const done = sudah(s), iz = !done && L.alasanTidakDinilai(s.id, tgl);
        return html`<button class=${s.id === sid ? "on" : ""} onClick=${() => setSid(s.id)}>${done ? "✓ " : iz ? "– " : ""}${s.panggilan || s.nama.split(" ")[0]}</button>`; })}</div></${SubHeader}>
    ${!ubah ? html`<div class="wrap mut-atas">${lampau ? html`<${Hint}>Mengisi menyusul untuk ${L.fmtTgl(tgl)}. Data tetap dihitung dan diberi tanda "diisi menyusul".</${Hint}>` : null}
      ${td ? html`<div class="mut-td"><b>Hari ini tidak dinilai</b><small>${td.alasan}${td.ket ? " · " + td.ket : ""}. Santri yang tidak diisi tidak mengurangi nilai.</small>${td.manual ? html`<button type="button" class="link" onClick=${async () => { if (await del("mutLibur", L.mutLiburKey(a.id, tgl))) toast("Tanda tidak dinilai dibatalkan"); }}>Batalkan</button>` : null}</div>` : null}
      ${rapelBar}</div>` : null}
    ${sid ? html`<${MutForm} key=${sid + tgl} sid=${sid} tgl=${tgl} list=${list} ubah=${ubah} onNext=${id => setSid(id)} />` : null}`;
}
// Rapel (isi menyusul) & tandai hari tidak dinilai
function RapelBar({ aid, list, tgl, open, setOpen }) {
  const [tandai, setTandai] = useState(null), [alasan, setAlasan] = useState(L.ALASAN_TIDAK_DINILAI[0]), [ket, setKet] = useState("");
  const pa = L.pondokAsrama(aid) || undefined, hari = [L.today(), ...L.tglRapel(L.today(), pa)].filter(t => L.hariAktif(t, "mutabaah", pa));
  const info = hari.map(t => ({ t, belum: perluIsi(list, t).length, td: L.mutTidakDinilai(aid, t) }));
  const kurang = info.filter(x => x.t !== L.today() && x.belum && !x.td);
  const simpanTanda = async () => {
    if (alasan === "Lainnya" && !ket.trim()) { toast("Tulis keterangan alasannya", "err"); return; }
    if (await put("mutLibur", L.mutLiburKey(aid, tandai), { asrama: aid, tanggal: tandai, alasan, ket: ket.trim(), oleh: me().id, ts: Date.now() })) { toast(`${L.fmtShort(tandai)} ditandai tidak dinilai`); setTandai(null); setKet(""); }
  };
  return html`<button type="button" class=${"rapel-btn " + (kurang.length ? "ada" : "")} onClick=${() => setOpen(true)}>
      <${Icon} n="calendar" s=${18} /><span>${kurang.length ? html`<b>${kurang.length} hari belum lengkap</b><small>Isi menyusul paling lambat ${L.RAPEL_HARI} hari</small>` : html`<b>Isi menyusul / hari tidak dinilai</b><small>Semua hari sebelumnya sudah lengkap</small>`}</span><${Icon} n="right" s=${16} /></button>
    <${Sheet} open=${open} onClose=${() => { setOpen(false); setTandai(null); }} title=${tandai ? "Tandai tidak dinilai" : "Isi menyusul"}>
      ${tandai ? html`<p class="small">${L.fmtTgl(tandai)}. Santri yang belum diisi pada hari ini tidak akan mengurangi nilai. Yang sudah diisi tetap dihitung.</p>
        <div class="alasan-pil">${L.ALASAN_TIDAK_DINILAI.map(x => html`<button type="button" class=${x === alasan ? "on" : ""} onClick=${() => setAlasan(x)}>${x}</button>`)}</div>
        <${Field} label=${alasan === "Lainnya" ? "Keterangan (wajib)" : "Keterangan (boleh kosong)"}><input class="in" value=${ket} onInput=${e => setKet(e.target.value)} placeholder="mis. ziarah ke makam pendiri" /></${Field}>
        <${Btn} icon="check" onClick=${simpanTanda}>Simpan tanda</${Btn}><div style="height:8px"></div><${Btn} kind="ghost" onClick=${() => setTandai(null)}>Kembali</${Btn}>`
      : html`<p class="small">Mutaba'ah yang terlewat bisa diisi menyusul paling lambat ${L.RAPEL_HARI} hari. Kalau wali asrama berhalangan, tandai hari itu tidak dinilai supaya santri tidak dirugikan.</p>
        <div class="list">${info.map(x => html`<div class="rapel-row"><div><b>${L.fmtTgl(x.t)}${x.t === L.today() ? " · hari ini" : ""}</b>
          <small>${x.td ? "Tidak dinilai · " + x.td.alasan : x.belum ? `${x.belum} santri belum diisi` : "Lengkap"}</small></div>
          <div class="rapel-act">${x.belum && x.t !== tgl ? html`<button type="button" class="mini-btn" onClick=${() => { setOpen(false); nav.go("mutabaah", { tgl: x.t }); }}>Isi</button>` : null}
          ${!x.td && x.belum ? html`<button type="button" class="mini-btn ghost" onClick=${() => setTandai(x.t)}>Tidak dinilai</button>` : null}</div></div>`)}</div>`}</${Sheet}>`;
}
function MutForm({ sid, list, onNext, tgl, ubah }) {
  useApp();
  const s = L.santriById(sid), ex = get("mutabaah", L.mutKey(sid, tgl)), auto = L.mutAuto(s, tgl);
  const [ib, setIb] = useState(() => new Set(ex ? ex.ibadah : []));
  const [ad, setAd] = useState(() => new Set(ex ? ex.adab : []));
  const ps = L.pondokOfSantri(s), abHq = L.ibadahAbsen(s, tgl), penuh = L.suratPenuh(s, tgl), sr = i => L.suratButir(s, tgl, i), ibHari = L.ibadahHari(tgl, ps, ex && !ubah ? ex : null), nDinilai = ibHari.filter(([, i]) => (!abHq[i] || L.bobotAbsen(abHq[i], tgl) != null) && !sr(i)).length, ibFinal = new Set(ib); Object.entries(auto).forEach(([i, v]) => { if (v === true) ibFinal.add(Number(i)); if (v === false) ibFinal.delete(Number(i)); });
  [...ibFinal].forEach(i => { if (!L.ibadahBerlaku(tgl, i, ps) || sr(i)) ibFinal.delete(i); });
  const tog = (set, setter, i) => { const n = new Set(set); n.has(i) ? n.delete(i) : n.add(i); setter(n); };
  // v6.26: centang semua per bagian (butir otomatis dari absen halaqah tidak diubah)
  const ibBebas = ibHari.map(([, i]) => i).filter(i => auto[i] !== true && auto[i] !== false && !sr(i)), ibSemua = ibBebas.length > 0 && ibBebas.every(i => ibFinal.has(i)), adSemua = ad.size === DATA.adab.length;
  const semuaIb = () => { const n = new Set(ib); ibBebas.forEach(i => (ibSemua ? n.delete(i) : n.add(i))); setIb(n); };
  const semuaAd = () => setAd(adSemua ? new Set() : new Set(DATA.adab.map((_, i) => i)));
  const src = i => (DATA.auto[i] && DATA.auto[i][0] !== "motd" ? "Dari absen halaqah" : null);
  const belumLain = perluIsi(list, tgl).filter(x => x.id !== sid), lewat = !ex && L.alasanTidakDinilai(sid, tgl), lampau = tgl < L.today();
  const save = async () => {
    const rec = { santri: sid, tanggal: tgl, ibadah: [...ibFinal], adab: [...ad], butir: DATA.ibadah.length, guru: (ex && ex.guru) || me().id, ts: ex ? ex.ts : Date.now(), ...(ex ? { diubah: { oleh: me().id, ts: Date.now() } } : {}), ...((ex && ex.menyusul) || (!ex && lampau) ? { menyusul: true } : {}) };
    if (await put("mutabaah", L.mutKey(sid, tgl), rec)) {
      if (ex) { await logUbah("ubah", "mutabaah", L.mutKey(sid, tgl), `Mutaba'ah ${s.nama} ${L.fmtTgl(tgl)}`, ex); toast("Mutaba'ah diperbarui"); nav.back(); return; }
      toast("Mutaba'ah tersimpan");
      const i = list.findIndex(x => x.id === sid), sisa = new Set(perluIsi(list, tgl).map(x => x.id)), nx = [...list.slice(i + 1), ...list.slice(0, i)].find(x => sisa.has(x.id));
      if (nx) onNext(nx.id);
    }
  };
  if (ex && !ubah) {
    const nl = L.nilaiIbadah(s, tgl, ex), kurangI = nl.filter(x => x[2] < 1), kurangA = DATA.adab.map((t, i) => [t, i]).filter(([, i]) => !ex.adab.includes(i));
    return html`<div class="wrap">
      <div class="selesai-card"><span class="sc-ic"><${Icon} n="check" s=${26} c="#fff" w=${3} /></span><div><b>Mutaba'ah ${s.panggilan || s.nama.split(" ")[0]} sudah diisi</b><small>Diisi ${L.staffAman(ex.guru).pendek} pukul ${L.fmtJam(ex.ts)}${ex.menyusul ? " · diisi menyusul" : ""}</small></div></div>
      <${Card}><div class="minis"><${Pill} t=${`Ibadah ${nl.filter(L.terlaksana).length}/${nl.length}`} tone="green" /><${Pill} t=${`Adab ${ex.adab.length}/${DATA.adab.length}`} tone="blue" /></div>
        ${kurangI.length + kurangA.length ? html`<div class="grp">${kurangI.some(x => x[2]) ? "Belum dilaksanakan, terlambat, atau izin" : "Belum dilaksanakan"}</div><div class="list">${[...kurangI.map(([t, , b, v]) => [b ? `Ibadah · ${v === "T" ? "terlambat" : "izin"}` : "Ibadah", t]), ...kurangA.map(([t]) => ["Adab", t])].map(([j, t]) => html`<${Row} name=${t} sub=${j} />`)}</div>`
          : html`<p class="small center" style="margin:12px 0 4px">Semua ibadah dan adab terlaksana.</p>`}</${Card}>
      ${belumLain.length ? html`<${Btn} icon="right" onClick=${() => onNext(belumLain[0].id)}>Isi santri berikutnya · ${belumLain.length} belum</${Btn}>` : html`<p class="small center">Semua santri asrama sudah diisi${lampau ? " untuk tanggal ini" : " hari ini"}.</p>`}
      <p class="riwayat-hint">Perlu mengubah atau menghapus? <button type="button" class="link" onClick=${() => nav.go("riwayatModul", { modul: "asrama" })}>Buka Riwayat & Koreksi</button></p></div>`;
  }
  // v25.3 izin pulang dari Kesantrian mencakup sehari penuh: tidak ada yang perlu diisi, terbuka lagi setelah dicatat kembali
  if (penuh) return html`<div class="wrap"><${Card}><div class="libur-tutup"><${Icon} n="lock" s=${30} c="#9AB0A5" /><b>${s.nama}</b><p>${L.ketSurat(penuh)}. Tidak perlu diisi. ${penuh.sebab === "sakit" ? "Hari ini tidak mengurangi nilainya." : "Halaqah mengikuti absen, ibadah lain dan adab tidak dihitung."} Terbuka lagi setelah Kesantrian mencatat kembali.</p></div>
    ${belumLain.length ? html`<${Btn} icon="right" onClick=${() => onNext(belumLain[0].id)}>Isi santri berikutnya</${Btn}>` : null}</${Card}></div>`;
  return html`<div class="wrap">
    ${lewat ? html`<div class="mut-td"><b>${s.panggilan || s.nama.split(" ")[0]} boleh dilewati</b><small>${lewat}. Kalau tidak diisi, hari ini tidak mengurangi nilainya.</small>${belumLain.length ? html`<button type="button" class="link" onClick=${() => onNext(belumLain[0].id)}>Lewati</button>` : null}</div>` : null}
    <${Card}><div style="display:flex;justify-content:space-between;align-items:center"><div><b>${s.nama}</b><div class="small">Kelas ${s.kelas}</div></div><${Pill} t=${`${ibFinal.size + ad.size} dari ${nDinilai + DATA.adab.length}`} tone="gold" /></div></${Card}>
    <${Card} title="Ibadah" right=${html`<${CentangSemua} n=${ibFinal.size} dari=${nDinilai} semua=${ibSemua} disabled=${!ibBebas.length} onClick=${semuaIb} />`}>${ibHari.map(([t, i]) => {
      const au = auto[i], sri = sr(i), isAuto = !!sri || au === true || au === false, on = ibFinal.has(i);
      return html`<button class=${"check " + (on ? "on " : "") + (isAuto ? "auto" : "")} aria-pressed=${on} disabled=${isAuto} onClick=${() => tog(ib, setIb, i)}>
        <span class="box">${on ? html`<${Icon} n="check" s=${16} c="#fff" w=${3} />` : null}</span><span>${t}</span>${sri ? html`<em>${L.ketSurat(sri)}</em>` : src(i) ? html`<em>${["T", "I", "S"].includes(abHq[i]) ? `${{ T: "Terlambat", I: "Izin", S: "Sakit" }[abHq[i]]}${L.bobotAbsen(abHq[i], tgl) == null ? ", tidak dihitung" : ""}` : isAuto ? src(i) : "Belum diabsen"}</em>` : null}</button>`; })}</${Card}>
    <${Card} title="Adab" right=${html`<${CentangSemua} n=${ad.size} dari=${DATA.adab.length} semua=${adSemua} onClick=${semuaAd} />`}>${DATA.adab.map((t, i) => html`<button class=${"check " + (ad.has(i) ? "on" : "")} aria-pressed=${ad.has(i)} onClick=${() => tog(ad, setAd, i)}>
        <span class="box">${ad.has(i) ? html`<${Icon} n="check" s=${16} c="#fff" w=${3} />` : null}</span><span>${t}</span></button>`)}</${Card}>
    <div class="sticky-act"><${Btn} onClick=${save} icon="check">${ex ? "Simpan perubahan" : "Simpan · santri berikutnya"}</${Btn}></div></div>`;
}

export function IzinCatatan({ aid }) {
  useApp();
  const a = aid ? L.asramaById(aid) : L.asramaOf(me().id), ids = new Set(L.santriAsrama(a.id).map(s => s.id));
  const iz = all("izin").filter(i => ids.has(i.santri)).sort((x, y) => y.ts - x.ts);
  const bap = all("bap").filter(b => ids.has(b.santri)).sort((x, y) => y.ts - x.ts);
  const motd = [...ids].flatMap(id => L.motdCatatan(id).map(c => ({ ...c, santri: id }))).slice(0, 20);
  return html`<${SubHeader} title="Izin & Catatan" sub=${`Asrama ${a.nama} · dari Kesantrian, hanya melihat`} />
    <div class="wrap">
    <${Section} t="Perizinan" /><${Card}>${iz.length ? html`<div class="list">${iz.map(i => { const al = L.karenaSurat(i, nav.user), plg = i.jenis === "Keluar" ? "Keluar" : "Pulang";
        return html`<div class="izc" key=${i.id}><div class="izc-h"><b>${L.santriAman(i.santri).nama}</b>${i.status === "aktif" ? html`<${Pill} t=${Date.parse(i.keluar) > L.kini() ? "Belum berangkat" : L.terlambat(i) ? "Lewat batas kembali" : L.belumDicatat(i) ? "Belum dicatat kembali" : plg === "Keluar" ? "Masih keluar" : "Masih pulang"} tone=${L.terlambat(i) ? "red" : "gold"} />` : html`<${Pill} t="Sudah kembali" />`}</div>
          <div class="kv"><span>${plg}</span><b>${L.fmtDT(i.keluar)}</b></div><div class="kv"><span>${i.status === "aktif" ? "Rencana kembali" : "Kembali"}</span><b>${L.fmtDT(i.status === "aktif" ? i.kembali : i.kembaliAktual || i.kembali)}</b></div><div class="kv"><span>Karena</span><b>${al}</b></div></div>`; })}</div>` : html`<${Empty} t="Belum ada izin." />`}</${Card}>
    <${Section} t="Pelanggaran (BAP)" /><${Card}>${bap.length ? html`<div class="list">${bap.map(b => html`<${Row} name=${L.santriAman(b.santri).nama} sub=${`${b.pelanggaranNama} · ${L.fmtTgl(b.tanggal)}`} right=${html`<${Pill} t=${b.poin + " poin"} tone="red" />`} onClick=${() => nav.go("bapView", { id: b.id })} />`)}</div>` : html`<${Empty} t="Belum ada BAP." />`}</${Card}>
    ${L.MOTD_AKTIF ? html`<${Section} t="Catatan MOTD" /><${Card}>${motd.length ? html`<div class="list">${motd.map(c => html`<${Row} name=${L.santriAman(c.santri).nama} sub=${`${c.st === "A" ? "Alpa" : "Masbuq"} ${L.WAKTU.find(x => x[0] === c.waktu)[1]} · ${L.fmtShort(c.tanggal)}`} right=${html`<${Pill} t=${c.poin + " poin"} tone=${c.st === "A" ? "red" : "purple"} />`} />`)}</div>` : html`<${Empty} t="Belum ada alpa atau masbuq." />`}</${Card}>` : null}</div>`;
}

// Menu Asrama Saya (wali asrama): izin & catatan, rekap asrama, perolehan hafalan, riwayat koreksi
export function AsramaSaya() {
  useApp();
  const m = me(), a = L.asramaOf(m.id), list = a ? L.santriAsrama(a.id) : [], ids = new Set(list.map(s => s.id)), tgl = L.today();
  if (!a) return html`<${SubHeader} title="Asrama Saya" /><div class="wrap"><${Card}><${Empty} t="Akun ini belum memegang asrama." icon="moon" /></${Card}></div>`;
  const pulang = L.izinAktif().filter(i => ids.has(i.santri) && Date.parse(i.keluar) <= L.kini()), izin = L.izinAktif().filter(i => ids.has(i.santri)).length, mut = list.filter(s => get("mutabaah", L.mutKey(s.id, tgl))).length;
  const motdIsi = L.WAKTU.filter(([k]) => get("motd", L.motdKey(a.id, tgl, k))).length;
  return html`<${SubHeader} title="Asrama Saya" sub=${`Asrama ${a.nama} · Pondok ${a.pondok} · ${list.length} santri`} />
    <div class="wrap">${(() => { const lt = L.liburTotal(tgl, a.pondok); return lt ? html`<div class="note"><${Icon} n="calendar" s=${18} /><span><b>${lt.nama || "Libur"}</b> · semua kegiatan libur. Mutaba'ah, ceklis, dan absen asrama tidak diisi.</span></div>` : null; })()}<${Card}><div class="stats"><${Stat} label="Ceklis hari ini" value=${(() => { const k = KH.hasilKhidmah(m.id, tgl); return k.pct == null ? "—" : k.pct + "%"; })()} /><${Stat} label="Mutaba'ah" value=${`${mut}/${list.length}`} tone=${mut < list.length ? "gold" : ""} /><${Stat} label="Sedang izin" value=${izin} tone=${izin ? "blue" : ""} /></div></${Card}>
      ${pulang.length ? html`<${Card} title=${`Sedang di luar pondok (${pulang.length})`}><div class="list">${pulang.map(i => html`<${Row} name=${L.santriAman(i.santri).nama} sub=${`Kembali ${L.fmtDT(i.kembali)}`} right=${html`<${Pill} t=${L.ketSurat(i)} tone=${i.sebab === "sakit" ? "blue" : "gold"} />`} onClick=${() => nav.go("izinCatatan")} />`)}</div></${Card}>` : null}
      <${Card} title="Menu Asrama"><div class="tiles">
        <${Tile} icon="checksq" label="Mutaba'ah" color="teal" onClick=${() => nav.go("mutabaah")} />
        <${Tile} icon="clipboard" label="Ceklis Musyrif" color="emerald" badge=${(() => { const k = KH.hasilKhidmah(m.id, tgl); return L.hariAktif(tgl, "mutabaah", a.pondok) && k.pct < 100 ? k.units.length - k.selesai.size : null; })() || null} onClick=${() => nav.go("khidmah")} />
        ${!m.roles.includes("wadir_kesantrian") ? html`<${Tile} icon="door" label="Izin & Catatan" color="coral" badge=${izin || null} onClick=${() => nav.go("izinCatatan")} />` : null}
        <${Tile} icon="sehat" label="Cek Kesehatan" color="teal" onClick=${() => nav.go("cekSehat", { aid: a.id })} />
        <${Tile} icon="user" label="Biodata Santri" color="blue" onClick=${() => nav.go("biodataAsrama")} />
        <${Tile} icon="grafik" label="Ringkasan ke Wali" color="green" onClick=${() => nav.go("kirimRingkas")} />
        <${Tile} icon="chart" label="Rekap Asrama" color="purple" onClick=${() => nav.go("rekapAsrama")} /></div></${Card}></div>`;
}
