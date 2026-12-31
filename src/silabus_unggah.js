// Unggah berkas silabus: baca (silabus_berkas.js) → kenali (silabus_baca.js) → guru memeriksa di layar ini → baru masuk ke silabus.
// Berkas aslinya tidak disimpan dan tidak dikirim ke mana pun. Urutan layar: hasil bacaan dulu, lalu satu pertanyaan yang wajib (bila ada), lalu daftarnya.
// Pilihan yang sudah punya jawaban dikumpulkan di "Cara membaca". JP diperkirakan dari berkas atau jadwal dan selalu disebutkan; tidak bisa diperkirakan = ditanyakan.
import { useState, useEffect, useMemo, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, Card, SubHeader, Btn, Empty, Field, Seg, Sheet } from "./ui.js";
import { get, toast, uid } from "./store.js";
import * as L from "./logic.js";
import { me, layarLebar } from "./common.js";
import { tulisSilabus, bolehUbahSilabus, bolehSetujui, progresSilabus } from "./silabus.js";
import { silabusId, statusSilabus, semesterInfo, gantiButir, materiBaru, kemajuanHilang } from "./silabus_hitung.js";
import { TERIMA_SILABUS, GalatSilabus, bacaSilabus, ambilTitipan, titipBuka } from "./silabus_berkas.js";
import { bacaBlok, pilihAwal, susunMateriBerkas, petaKolom, ARTI_TANDA, tandaPenting, BIDANG } from "./silabus_baca.js";

const JENIS = html`<ul class="slu-jenis"><li><b>Word (.docx)</b><span>Paling baik, tabel atau daftar bernomor.</span></li><li><b>Excel</b><span>Satu baris menjadi satu materi.</span></li><li><b>PDF</b><span>Yang disimpan dari Word atau Excel. Hasil scan dan foto belum bisa.</span></li></ul>`;
const PilihBerkas = ({ onPilih, children, cls = "btn primary full pilih-berkas" }) => html`<label class=${cls}><input class="sr-only" type="file" accept=${TERIMA_SILABUS} onChange=${e => { const f = e.target.files[0]; e.target.value = ""; if (f) onPilih(f); }} />${children}</label>`;
const Tanya = ({ id, judul, ket, children, perlu }) => html`<div class=${"slu-tanya" + (perlu ? " perlu" : "")} id=${id}><b>${judul}</b>${ket ? html`<p>${ket}</p>` : null}${children}</div>`;
// lama satu pertemuan mapel ini di jadwal (menit); 0 = tidak ada di jadwal atau berbeda-beda
const menitJadwal = (mapel, kelas) => { const m = t => { const [a, b] = String(t || "").split(/[.:]/).map(Number); return a * 60 + (b || 0); }, l = [...new Set(L.jadwalAll().filter(j => j.mapel === mapel && j.kelas === kelas).map(j => L.jamById(j.jam)).filter(Boolean).map(j => m(j.selesai) - m(j.mulai)))]; return l.length === 1 && l[0] > 0 ? l[0] : 0; };
const potong = (t, n) => (t.length > n ? t.slice(0, n - 1).trim() + "…" : t);

export function SilabusUnggah({ mapel, kelas, smt }) {
  useApp();
  const st = me(), nm = `${(L.mapelById(mapel) || { nama: mapel }).nama} kelas ${kelas}`, boleh = bolehUbahSilabus(st, mapel, kelas), hidup = useRef(true), daftarRef = useRef(null);
  const [tahap, setTahap] = useState(""), [galat, setGalat] = useState(null), [H, setH] = useState(null), [opsi, setOpsi] = useState({});
  const [ubah, setUbah] = useState({}), [hapus, setHapus] = useState([]), [sisip, setSisip] = useState([]), [masuk, setMasuk] = useState([]); // perubahan guru di atas hasil bacaan
  const [ed, setEd] = useState(null), [kol, setKol] = useState(null), [mode, setMode] = useState("tambah"), [saring, setSaring] = useState(false), [sibuk, setSibuk] = useState(false), [seret, setSeret] = useState(false), [lebar] = useState(layarLebar);
  const p = progresSilabus(mapel, kelas, { smt }), lama = (p.sil && p.sil.butir) || [], nPekan = p.pekan.length;

  const baca = async f => {
    setGalat(null); setH(null); setTahap("Membaca isi berkas");
    try {
      const b = await bacaSilabus(f, t => hidup.current && setTahap(t)), h = bacaBlok(b.blok); if (!hidup.current) return;
      if (h.jenis === "kosong") throw new GalatSilabus("Daftar materinya tidak ditemukan", "Tulisannya terbaca, tetapi tidak ada tabel atau daftar yang berisi materi. Pastikan ini berkas silabus, atau tempel daftar materinya.");
      setOpsi({ pakai: pilihAwal(h, kelas), smt, jumlahPekan: nPekan || 25, menit: menitJadwal(mapel, kelas) }); setUbah({}); setHapus([]); setSisip([]); setMasuk([]); setSaring(false); setMode("tambah"); setH({ ...h, nama: b.nama, sebagian: b.sebagian, terpotong: b.terpotong });
    } catch (e) { if (hidup.current) { if (!(e instanceof GalatSilabus)) console.warn("silabus_unggah", e); setGalat(e instanceof GalatSilabus ? { judul: e.message, saran: e.saran } : { judul: "Berkasnya belum bisa dibaca", saran: "Periksa sambungan internet, lalu coba lagi. Bila tetap gagal, simpan ulang berkasnya sebagai Word (.docx)." }); } }
    if (hidup.current) setTahap("");
  };
  useEffect(() => { const f = ambilTitipan(); if (f && boleh) baca(f); return () => { hidup.current = false; }; }, []);

  useEffect(() => { if (H) dispatchEvent(new Event("resize")); }, [H]); // tombol kembali di bawah menghitung ulang tempatnya, karena layar berganti tanpa ketukan
  const S = useMemo(() => (H ? susunMateriBerkas(H, opsi) : null), [H, opsi]);
  // hasil bacaan + perubahan guru
  const baris = useMemo(() => {
    if (!S) return []; const asal = new Map(S.butir.map(b => [b.kunci, b]));
    const jadi = b => { const u = ubah[b.kunci] || {}, g = (u.gabung || []).map(k => asal.get(k)).filter(Boolean), jp = u.jp != null ? u.jp : Math.min(20, b.jp + g.reduce((a, x) => a + x.jp, 0)), x = { ...b, ...u, jp };
      return { ...x, tanda: u.dilihat ? (x.materi ? [] : ["kosong"]) : b.tanda.filter(t => t !== "kosong" || !x.materi) }; };
    return [...S.butir.filter(b => !hapus.includes(b.kunci)).map(jadi), ...sisip.filter(b => !hapus.includes(b.kunci)).map(b => ({ ...b, ...(ubah[b.kunci] || {}) }))];
  }, [S, ubah, hapus, sisip]);
  const atur = (o, ulang) => { setOpsi(x => ({ ...x, ...o })); if (ulang) { if (Object.keys(ubah).length || hapus.length) toast("Daftar disusun ulang dari berkas"); setUbah({}); setHapus([]); } };

  const judul = html`<${SubHeader} title="Unggah silabus" sub=${`${nm}, semester ${semesterInfo(smt).nama}`} />`;
  if (!boleh) return html`${judul}<div class="wrap"><${Card}><${Empty} t="Silabus ini disusun oleh guru pengampunya." icon="lock" /></${Card}></div>`;
  const lain = b => { titipBuka(b); nav.back(); };
  if (!H) return html`${judul}<div class="wrap slu awal" onDragOver=${e => { e.preventDefault(); setSeret(true); }} onDragLeave=${() => setSeret(false)} onDrop=${e => { e.preventDefault(); setSeret(false); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f && !tahap) baca(f); }}>
    ${tahap ? html`<section class="slu-baca" role="status"><i aria-hidden="true"></i><h2>${tahap}</h2><p>Dibaca langsung di perangkat ini.</p></section>`
    : html`${galat ? html`<section class="slu-galat" role="alert"><span><${Icon} n="alert" s=${22} /></span><div><h2>${galat.judul}</h2><p>${galat.saran}</p></div></section>` : null}
      <section class=${"slu-pilih" + (seret ? " seret" : "")}>${galat ? null : html`<h2>Pilih berkas silabus</h2>`}${galat ? null : JENIS}
        <${PilihBerkas} onPilih=${baca}><${Icon} n="upload" s=${19} />${galat ? "Pilih berkas lain" : "Pilih berkas"}</${PilihBerkas}><p class="slb-kaki">Berkasnya tidak disimpan. Hanya daftar materinya yang masuk, setelah Anda periksa.</p></section>
      ${galat ? html`<h3>Atau masukkan dengan cara lain</h3><button type="button" class="slb-mulai" onClick=${() => lain("tempel")}><span><${Icon} n="clipboard" s=${20} /></span><span><b>Tempel dari Excel atau Word</b><small>Satu baris menjadi satu materi</small></span><${Icon} n="right" s=${18} /></button>
        <button type="button" class="slb-mulai" onClick=${() => lain("ketik")}><span><${Icon} n="edit" s=${20} /></span><span><b>Ketik satu per satu</b><small>Tulis materi, jumlah pertemuan, dan tujuannya</small></span><${Icon} n="right" s=${18} /></button>` : null}`}</div>`;

  // ---------- layar periksa ----------
  const T = H.bagian.filter(b => b.jenis === "tabel" && opsi.pakai.includes(b.id)), D = H.bagian.find(b => b.jenis === "daftar"), petaKini = b => (opsi.peta && opsi.peta[b.id]) || b.peta, tanpaMateri = T.some(b => petaKini(b).materi == null);
  const temuJawab = !S.tanyaJp || !!S.jpPer, perlu = baris.filter(b => b.tanda.some(tandaPenting)), kosong = baris.filter(b => !b.materi), tampil = saring && perlu.length ? perlu : baris;
  const jp = baris.reduce((a, b) => a + b.jp, 0), beda = [], n = parseInt(kelas, 10), kb = T.length === 1 && T[0].kelas ? T[0].kelas : H.kelas;
  if (kb && (kb.n !== n || (kb.h && /\D/.test(kelas) && kb.h !== kelas.replace(/\d/g, "")))) beda.push(`kelas ${kb.n}${kb.h}`); if (S.smtBerkas && S.smtBerkas !== smt) beda.push(`semester ${semesterInfo(S.smtBerkas).nama}`);
  const mb = String(H.mapel || "").toLowerCase(), mLain = mb && L.MAPEL.find(m => m.id !== mapel && m.nama.toLowerCase() === mb); if (mLain) beda.unshift(mLain.nama);
  const calon = baris.filter(b => b.materi), baru = mode === "tambah" ? materiBaru(lama, calon) : calon, hilang = mode === "ganti" ? kemajuanHilang(lama, calon, p.pernah) : [], global = ["polos", "tebak"].filter(t => baris.some(b => b.tanda.includes(t))), disetujui = statusSilabus(p.sil) === "disetujui" && !bolehSetujui(st, kelas);
  const gulirKe = (id, block = "center") => { const e = document.getElementById(id); if (e) e.scrollIntoView({ block, behavior: "smooth" }); };
  const simpan = async () => {
    if (tanpaMateri) return gulirKe("slu-kolom"); if (!temuJawab) { toast("Pilih dulu satu pertemuan berapa JP", "err"); return gulirKe("slu-jp"); } if (kosong.length) { setSaring(true); toast(`${kosong.length} baris belum ada materinya. Isi atau hapus dulu.`, "err"); return gulirKe("slu-daftar"); }
    if (sibuk || !baru.length) return; setSibuk(true);
    const isi = baru.map(b => ({ id: uid("b"), bab: b.bab.trim(), materi: b.materi.trim(), tujuan: b.tujuan.trim(), jp: Math.max(1, Math.min(20, b.jp || 1)), pekan: Number(b.pekan) || "" }));
    const ok = await tulisSilabus({ mapel, kelas, smt, st }, l => (mode === "ganti" ? gantiButir(l, isi) : [...l, ...materiBaru(l, isi)]), mode === "ganti" ? `Silabus diganti, ${isi.length} materi` : `${isi.length} materi masuk ke silabus`);
    setSibuk(false); if (ok) { titipBuka("masuk"); nav.back(); }
  };
  const bukaUbah = b => setEd({ ...b, jp0: b.jp, pekan0: b.pekan });
  const patch = (k, o) => setUbah(x => ({ ...x, [k]: { ...(x[k] || {}), ...o } }));
  const lanjutKe = ed && saring ? perlu.find(b => b.kunci !== ed.kunci && baris.indexOf(b) > baris.findIndex(x => x.kunci === ed.kunci)) || perlu.find(b => b.kunci !== ed.kunci) : null;
  const selesaiUbah = () => { patch(ed.kunci, { bab: ed.bab.trim(), materi: ed.materi.trim(), tujuan: ed.tujuan.trim(), ...(String(ed.jp) !== String(ed.jp0) ? { jp: Math.max(1, Math.min(20, parseInt(ed.jp, 10) || 1)) } : {}), ...(ed.pekan !== ed.pekan0 ? { pekan: Number(ed.pekan) || "" } : {}), dilihat: true }); if (lanjutKe) bukaUbah(lanjutKe); else { setEd(null); if (saring && perlu.length <= 1) { setSaring(false); toast("Semua sudah dilihat"); } } };
  const gabungAtas = () => { const i = baris.findIndex(b => b.kunci === ed.kunci), a = baris[i - 1]; if (!a) return; const u = ubah[a.kunci] || {}, sen = ubah[ed.kunci] || {};
    patch(a.kunci, { materi: [a.materi, ed.materi.trim()].filter(Boolean).join(", "), tujuan: a.tujuan.includes(ed.tujuan.trim()) ? a.tujuan : [a.tujuan, ed.tujuan.trim()].filter(Boolean).join("; "), dilihat: true, ...(u.jp != null || sen.jp != null ? { jp: Math.min(20, a.jp + (parseInt(ed.jp, 10) || 1)) } : { gabung: [...(u.gabung || []), ed.kunci, ...(sen.gabung || [])] }) }); setHapus(h => [...h, ed.kunci]); setEd(null); toast("Digabung dengan materi di atasnya"); };
  const gantiKolom = (b, f, v) => { const peta = { ...petaKini(b) }, k = v === "" ? null : Number(v), dulu = peta[f]; Object.keys(peta).forEach(x => { if (x !== f && k != null && peta[x] === k) { if (dulu != null) peta[x] = dulu; else delete peta[x]; } }); if (k == null) delete peta[f]; else peta[f] = k; atur({ peta: { ...(opsi.peta || {}), [b.id]: peta } }, true); };
  const namaKol = (b, k) => { const c = b.kolom.find(x => x.k === k); return c ? c.judul || `Kolom ${b.kolom.indexOf(c) + 1}` : ""; };
  const terakhir = H.bagian.length > 1;
  let babLalu = null;

  const jpAsing = S.satuan !== "jp", pilihJp = html`<div class="slu-chip">${[[1, jpAsing ? "Jumlah pertemuan" : "1 JP"], [2, "2 JP"], [3, "3 JP"], [4, "4 JP"], [-1, "Isi 1 pertemuan semua"]].map(([k, t]) => html`<button type="button" aria-pressed=${S.jpPer === k} class=${S.jpPer === k ? "on" : ""} onClick=${() => atur({ jpPer: k })}>${t}</button>`)}</div>`;
  const asalJp = S.saran && !opsi.jpPer ? S.saran.dari === "berkas" ? "Tertulis di berkas. " : `Perkiraan dari jadwal: satu pertemuan ${S.saran.menit} menit, 1 JP ${S.saran.satu} menit. ` : "", contohJp = S.jpPer > 0 && !jpAsing ? `Contoh: 4 JP menjadi ${Math.ceil(4 / S.jpPer)} pertemuan.` : "";
  // satu pertanyaan wajib, hanya bila tidak bisa diperkirakan
  const wajib = tanpaMateri ? html`<div id="slu-kolom">${T.filter(b => petaKini(b).materi == null).slice(0, 1).map(b => html`<${Tanya} perlu judul="Kolom mana yang berisi materi?" ket="Judul kolomnya tidak dikenal, jadi pilih sendiri."><div class="slu-kolpilih">${b.kolom.map((c, i) => html`<button type="button" onClick=${() => gantiKolom(b, "materi", c.k)}><b>${c.judul || `Kolom ${i + 1}`}</b><small>${c.contoh}</small></button>`)}</div></${Tanya}>`)}</div>`
    : S.tanyaJp && !S.jpPer ? html`<${Tanya} id="slu-jp" perlu judul=${jpAsing ? `Angka “${S.contohWaktu}” di berkas artinya apa?` : "Satu pertemuan berapa JP?"} ket=${jpAsing ? "Pilih jumlah pertemuan bila itu banyaknya pertemuan, atau berapa JP untuk satu pertemuan." : `Misal satu pertemuan 2 JP, maka “${S.contohWaktu}” di berkas dihitung per 2 JP.`}>${pilihJp}</${Tanya}>` : null;
  // sisanya sudah punya jawaban, cukup dibuka bila hasilnya tidak sesuai
  const T1 = T.filter((b, i) => petaKini(b).materi != null && T.findIndex(x => x.judul.join() === b.judul.join()) === i), smtNama = { ganjil: "semester Ganjil", genap: "semester Genap", semua: "dua semester" };
  const ringkas = [terakhir ? H.bagian.filter(b => opsi.pakai.includes(b.id)).map((b, i) => potong(b.nama || `Tabel ${i + 1}`, 24)).join(", ") : "", S.dua ? smtNama[opsi.smt] : "", S.tanyaJp && S.jpPer ? S.jpPer === -1 ? "semua 1 pertemuan" : jpAsing && S.jpPer === 1 ? "angkanya jumlah pertemuan" : `1 pertemuan = ${S.jpPer} JP${asalJp.startsWith("Perkiraan") ? " (perkiraan)" : ""}` : "", S.pekan.ada ? S.pekan.dipakai ? "pekan menurut berkas" : "pekan otomatis" : "", S.nPecah ? opsi.pecah ? "isi baris dipecah" : `${S.nPecah} baris berisi beberapa materi` : "", T1.length ? `materi dari kolom ${namaKol(T1[0], petaKini(T1[0]).materi)}` : ""].filter(Boolean).join(", ");
  const atur2 = ringkas ? html`<details class="slu-atur" open=${lebar}><summary><span><b>Cara membaca</b><small>${ringkas[0].toUpperCase() + ringkas.slice(1)}</small></span><${Icon} n="down" s=${18} /></summary><div>
    ${terakhir ? html`<${Tanya} judul="Bagian yang dipakai" ket="Berkas ini berisi beberapa tabel."><div class="slu-chip">${H.bagian.map((b, i) => { const on = opsi.pakai.includes(b.id); return html`<button type="button" aria-pressed=${on} class=${on ? "on" : ""} onClick=${() => { const l = on ? opsi.pakai.filter(x => x !== b.id) : [...opsi.pakai, b.id]; if (l.length) atur({ pakai: l }, true); }}>${on ? html`<${Icon} n="check" s=${14} w=${3} />` : null}${potong(b.nama || `Tabel ${i + 1}`, 34)}</button>`; })}</div></${Tanya}>` : null}
    ${S.dua ? html`<${Tanya} judul="Semester yang dimasukkan" ket="Berkas ini berisi dua semester."><${Seg} small items=${[["ganjil", `Ganjil (${S.jumlahSmt.ganjil})`], ["genap", `Genap (${S.jumlahSmt.genap})`], ["semua", "Semua"]]} value=${opsi.smt} onChange=${v => atur({ smt: v })} /></${Tanya}>` : null}
    ${S.tanyaJp && S.jpPer ? html`<${Tanya} id="slu-jp" judul=${jpAsing ? `Arti angka “${S.contohWaktu}” di berkas` : "Satu pertemuan berapa JP?"} ket=${asalJp + contohJp}>${pilihJp}</${Tanya}>` : null}
    ${S.pekan.ada ? S.pekan.bisa ? html`<${Tanya} judul="Pekan tiap materi" ket="Otomatis = dibagi menurut Kalender, pekan libur dilewati."><${Seg} small items=${[["berkas", "Menurut berkas"], ["otomatis", "Otomatis"]]} value=${opsi.pekan || "berkas"} onChange=${v => atur({ pekan: v })} /></${Tanya}>` : html`<div class="slu-tanya"><b>Pekan tiap materi</b><p>Nomor pekan di berkas tidak urut atau melebihi satu semester, jadi dibagi otomatis menurut Kalender.</p></div>` : null}
    ${S.nPecah || opsi.pecah ? html`<${Tanya} judul=${`${S.nPecah} baris berisi beberapa materi`} ket="Dipecah = tiap butir menjadi materi sendiri dan bisa ditandai satu per satu di jurnal."><${Seg} small items=${[[false, "Tetap satu baris"], [true, "Dipecah"]]} value=${!!opsi.pecah} onChange=${v => atur({ pecah: v, pecahBaris: [] }, true)} /></${Tanya}>` : null}
    ${D && D.tingkat.length > 1 ? html`<${Tanya} judul="Yang menjadi materi" ket=${`Contoh: ${potong(D.tingkat[(opsi.tingkat || D.awal) - 1].contoh, 60)}`}><${Seg} small items=${D.tingkat.slice(0, 3).map(t => [t.d, `${["Judul besar", "Isinya", "Rinciannya"][t.d - 1]} (${t.n})`])} value=${opsi.tingkat || D.awal} onChange=${v => atur({ tingkat: v }, true)} /></${Tanya}>` : null}
    ${T1.map(b => { const P = petaKini(b); return html`<button type="button" class="slu-kolom" onClick=${() => setKol(b.id)}><span><b>Kolom yang dipakai</b><small>${BIDANG.filter(([f]) => P[f] != null).map(([f, t]) => `${t}: ${namaKol(b, P[f])}`).join(", ")}</small></span><em>Ubah</em></button>`; })}</div></details>` : null;
  const bagianKol = kol && H.bagian.find(b => b.id === kol);

  return html`<${SubHeader} title="Periksa isinya" sub=${`${nm}, semester ${semesterInfo(smt).nama}`} />
    <div class="wrap slu periksa">
      <div class="slu-kiri">
        <div class="slu-berkas"><${Icon} n="file" s=${20} /><span><b>${H.nama}</b><small>Berkasnya tidak disimpan, hanya materinya.</small></span><${PilihBerkas} cls="link pilih-berkas" onPilih=${baca}>Ganti</${PilihBerkas}></div>
        ${tanpaMateri ? null : html`<div class="slb-judul slu-hasil"><div><h2>${baris.length} materi terbaca</h2><small>${temuJawab ? `Butuh ${jp} dari ${p.temu} pertemuan` : "Tinggal satu pertanyaan"}</small></div>${perlu.length ? html`<button type="button" class="slu-saring" onClick=${() => { setSaring(true); setTimeout(() => gulirKe("slu-daftar", "start"), 60); }}>${perlu.length} perlu dilihat</button>` : null}</div>`}
        ${beda.length ? html`<p class="slb-awas"><${Icon} n="alert" s=${17} /><span>Berkas ini tertulis untuk ${beda.join(", ")}, sedangkan Anda sedang mengisi ${nm} semester ${semesterInfo(smt).nama}. Pastikan berkasnya benar.</span></p>` : null}
        ${H.sebagian ? html`<p class="slb-awas"><${Icon} n="alert" s=${17} /><span>${H.sebagian} halaman berupa gambar dan tidak terbaca. Tambahkan materinya sendiri setelah ini.</span></p>` : null}
        ${H.terpotong ? html`<p class="slb-awas"><${Icon} n="alert" s=${17} /><span>Hanya 60 halaman pertama yang dibaca.</span></p>` : null}
        ${global.map(t => html`<p class="slb-awas"><${Icon} n="info" s=${17} /><span>${ARTI_TANDA[t]}</span></p>`)}
        ${wajib}
        ${lama.length && !wajib ? html`<${Tanya} judul=${`Silabus ini sudah berisi ${lama.length} materi`} ket=${mode === "ganti" ? "Materi yang namanya sama tetap membawa kemajuannya dari jurnal." : "Yang dari berkas ditaruh di bawahnya."}><${Seg} small items=${[["tambah", "Tambahkan"], ["ganti", "Ganti semua"]]} value=${mode} onChange=${setMode} />
          ${mode === "tambah" && calon.length > baru.length ? html`<p class="slu-ket">${calon.length - baru.length} materi sudah ada di silabus, jadi tidak dimasukkan lagi.</p>` : null}
          ${hilang.length ? html`<p class="slu-ket merah">${hilang.length} materi yang sudah diajarkan tidak ada di berkas ini, jadi kemajuannya tidak dihitung lagi: ${hilang.slice(0, 4).map(b => b.materi).join(", ")}${hilang.length > 4 ? ", dan lainnya" : ""}.</p>` : null}</${Tanya}>` : null}
        ${disetujui ? html`<p class="slb-awas"><${Icon} n="info" s=${17} /><span>Silabus ini sudah disetujui. Setelah diubah, silabus diajukan lagi untuk diperiksa.</span></p>` : null}
        ${tanpaMateri ? null : atur2}
      </div>
      ${tanpaMateri ? null : html`<div class="slu-kanan" id="slu-daftar" ref=${daftarRef}>
        ${saring && perlu.length ? html`<div class="slb-judul slu-hanya"><div><h2>${perlu.length} perlu dilihat</h2><small>Ketuk, cocokkan dengan berkas, lalu Selesai.</small></div><button type="button" onClick=${() => setSaring(false)}>Tampilkan semua</button></div>` : baris.length ? html`<p class="slu-petunjuk">Ketuk satu baris untuk memperbaiki.</p>` : null}
        ${temuJawab && jp > p.temu ? html`<p class="slb-awas"><${Icon} n="alert" s=${17} /><span>Materi membutuhkan ${jp} pertemuan, padahal hanya ada ${p.temu}. Masih bisa disimpan, lalu dikurangi atau digabung.</span></p>` : null}
        <ol class="slu-daftar">${tampil.map(b => { const kepala = b.bab !== babLalu; babLalu = b.bab; const no = baris.indexOf(b) + 1, tn = b.tanda.filter(tandaPenting);
          return html`${kepala && b.bab ? html`<li class="bab" key=${"b" + b.kunci}>${b.bab}</li>` : null}<li key=${b.kunci}><button type="button" class=${"slb-m" + (b.materi ? tn.length ? " sebagian" : "" : " telat")} onClick=${() => bukaUbah(b)}><i>${no}</i><span><b>${b.materi || "(materi kosong)"}</b>${b.tujuan ? html`<em class="slu-tj">${b.tujuan}</em>` : null}${b.rincian && b.rincian.length ? html`<em class="slu-tj">Rincian di berkas, tidak ikut masuk: ${b.rincian.join(", ")}</em>` : null}
            <small class="slb-jp">${temuJawab || b.pasti !== false ? `${b.jp} pertemuan` : `Tertulis ${b.asli}`}${temuJawab && b.asli && b.asli !== `${b.jp} pertemuan` && b.asli !== String(b.jp) ? ` (di berkas: ${b.asli})` : ""}${b.pekan ? `, mulai pekan ${b.pekan}` : ""}</small>${tn.map(t => html`<small class="slu-tanda">${ARTI_TANDA[t]}</small>`)}</span><${Icon} n="edit" s=${17} /></button></li>`; })}</ol>
        ${!baris.length ? html`<${Card}><${Empty} t="Tidak ada materi di bagian ini. Pilih bagian, semester, atau kolom yang lain." icon="file" /></${Card}>` : null}
        ${hapus.length ? html`<button type="button" class="link slb-ulang" onClick=${() => { setHapus([]); setUbah({}); }}>Kembalikan semua seperti di berkas</button>` : null}
        ${S.lompat.length ? html`<details class="slu-lompat"><summary>${S.lompat.length} baris di berkas tidak dimasukkan</summary><ul>${S.lompat.slice(0, 40).map((x, i) => html`<li><span>${x.t}</span>${masuk.includes(i + x.t) ? html`<small>Dimasukkan</small>` : html`<button type="button" class="link" onClick=${() => { setSisip(l => [...l, { kunci: "s" + i + Date.now(), bab: "", materi: x.t.replace(/^[-•\d.)\s]+/, ""), tujuan: "", jp: 1, pekan: "", tanda: [], asli: "" }]); setMasuk(m => [...m, i + x.t]); }}>Masukkan</button>`}</li>`)}</ul></details>` : null}
      </div>
      <div class="sticky-act slb-aksi"><div class="btn-row"><${Btn} icon="check" disabled=${sibuk || (!baru.length && !kosong.length)} onClick=${simpan}>${!temuJawab ? "Pilih dulu JP per pertemuan" : mode === "ganti" ? `Ganti dengan ${baru.length} materi` : baru.length ? `Masukkan ${baru.length} materi` : "Semua sudah ada di silabus"}</${Btn}></div></div>`}
    </div>
    <${Sheet} open=${!!ed} title="Perbaiki materi" onClose=${() => setEd(null)}>${ed ? html`
      ${ed.tanda.filter(tandaPenting).map(t => html`<p class="slb-awas"><${Icon} n="info" s=${17} /><span>${ARTI_TANDA[t]}</span></p>`)}
      <${Field} label="Materi"><textarea class="in" rows="2" value=${ed.materi} onInput=${e => setEd({ ...ed, materi: e.target.value.replace(/\n/g, " ") })}></textarea></${Field}>
      <${Field} label="Bab (boleh kosong)"><input class="in" value=${ed.bab} onInput=${e => setEd({ ...ed, bab: e.target.value })} /></${Field}>
      <div class="slb-dua"><${Field} label="Butuh berapa pertemuan" hint=${ed.asli ? "Di berkas: " + ed.asli : null}><input class="in" type="number" min="1" max="20" inputmode="numeric" value=${ed.jp} onInput=${e => setEd({ ...ed, jp: e.target.value })} /></${Field}>
        <${Field} label="Mulai pekan" hint=${ed.pekanAsli ? "Di berkas: " + ed.pekanAsli : null}><select class="in" value=${ed.pekan || ""} onChange=${e => setEd({ ...ed, pekan: e.target.value })}><option value="">Otomatis</option>${p.pekan.map(w => html`<option value=${w.n} selected=${Number(ed.pekan) === w.n} disabled=${!w.temu.length}>Pekan ${w.n}, ${L.fmtShort(w.dari)}${w.temu.length ? "" : " (libur)"}</option>`)}</select></${Field}></div>
      <${Field} label="Tujuan pembelajaran (boleh kosong)"><textarea class="in" rows="3" value=${ed.tujuan} onInput=${e => setEd({ ...ed, tujuan: e.target.value })}></textarea></${Field}>
      <${Btn} icon="check" disabled=${!ed.materi.trim()} onClick=${selesaiUbah}>${lanjutKe ? "Selesai, lihat berikutnya" : "Selesai"}</${Btn}>
      <div class="slb-geser slu-tiga"><button type="button" disabled=${!baris.length || baris[0].kunci === ed.kunci} onClick=${gabungAtas}><${Icon} n="up" s=${16} /> Gabung ke atas</button>
        <button type="button" disabled=${!(ed.pecahan > 1)} onClick=${() => { const k = ed.induk; setUbah(x => { const { [ed.kunci]: _, ...o } = x; return o; }); setOpsi(o => ({ ...o, pecahBaris: [...(o.pecahBaris || []), k] })); setEd(null); }}><${Icon} n="layers" s=${16} /> ${ed.pecahan > 1 ? `Pecah jadi ${ed.pecahan}` : "Pecah"}</button>
        <button type="button" class="hapus" onClick=${() => { setHapus(h => [...h, ed.kunci]); setEd(null); }}><${Icon} n="trash" s=${16} /> Hapus</button></div>` : null}</${Sheet}>
    <${Sheet} open=${!!bagianKol} title="Kolom yang dipakai" onClose=${() => setKol(null)}>${bagianKol ? html`<p class="slb-kaki atas">Bila isinya tertukar, pilih kolom yang benar. Kolom yang sudah dipakai akan bertukar tempat.</p>
      ${BIDANG.map(([f, t]) => { const v = petaKini(bagianKol)[f], c = bagianKol.kolom.find(x => x.k === v); return html`<${Field} label=${t} hint=${c && c.contoh ? `Contoh: ${c.contoh}` : null}><select class="in" value=${v == null ? "" : String(v)} onChange=${e => { if (f !== "materi" || e.target.value !== "") gantiKolom(bagianKol, f, e.target.value); }}>${f === "materi" ? null : html`<option value="" selected=${v == null}>Tidak ada</option>`}${bagianKol.kolom.map((x, i) => html`<option value=${String(x.k)} selected=${x.k === v}>${x.judul || `Kolom ${i + 1}`}</option>`)}</select></${Field}>`; })}
      <${Btn} icon="check" onClick=${() => setKol(null)}>Selesai</${Btn}>` : null}</${Sheet}>`;
}
