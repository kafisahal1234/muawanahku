// Situs pendaftaran santri baru: daftarsma.muawanahqu.com dan daftarsmp.muawanahqu.com (dua situs Firebase Hosting, satu kode; jenjangnya dari <html data-jenjang>).
// Isian → biaya, bukti, dan berkas → terkirim ke mk_pendaftar, dibuka Admin di Data Master → Pendaftar Santri Baru. Dibangun build.py ke dist-daftar/.
import { render } from "preact";
import { useState, useEffect, useRef } from "preact/hooks";
import { html } from "htm/preact";
import { PSB, BAGIAN, BERKAS, SUSULAN, hpUtama, hariIni, statusGelombang, nomorDaftar, rupiah, waAngka, salahIsian } from "../psb_data.js";
import { kirim, idBaru } from "./kirim.js";
import { siapkan } from "./berkas.js";
import PROV from "./wilayah/_.json";

const J = document.documentElement.dataset.jenjang === "SMP" ? "SMP" : "SMA", LAIN = J === "SMA" ? "SMP" : "SMA", KUNCI = "mqd:draf:" + J, UMUR = 3 * 864e5;
// isian (bukan berkas) diingat 3 hari di HP ini: pindah ke aplikasi bank bisa memuat ulang halaman. Dihapus begitu terkirim.
const bacaDraf = () => { try { const d = JSON.parse(localStorage.getItem(KUNCI) || "null"); return d && Date.now() - d.ts < UMUR ? d : null; } catch (e) { return null; } };
const simpanDraf = d => { try { d ? localStorage.setItem(KUNCI, JSON.stringify({ ...d, ts: Date.now() })) : localStorage.removeItem(KUNCI); } catch (e) { } };
const LANGKAH = ["Data anak", "Orang tua", "Transfer"], JUDUL = ["Data anak yang didaftarkan", "Data orang tua atau wali"];
const GALAT = { sinyal: "Belum terkirim karena internet terputus. Isian Anda masih ada, coba kirim lagi.", server: "Belum terkirim karena ada gangguan. Isian Anda masih ada, coba lagi beberapa menit lagi." };
const tautWa = teks => `https://wa.me/${waAngka(PSB.wa)}?text=${encodeURIComponent(teks)}`;

// tanggal lahir: tiga pilihan berbahasa Indonesia, bukan kalender bawaan browser (yang bisa berurutan bulan/tanggal dan harus mundur belasan tahun)
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"], TH = Number(hariIni().slice(0, 4));
function Tanggal({ d: [k, lab], v, galat, onIsi }) {
  const [y = "", m = "", t = ""] = String(v || "").split("-"), pilih = (a, b, c) => onIsi(k, a || b || c ? `${a}-${b}-${c}` : ""), dua = n => String(n).padStart(2, "0");
  const kotak = (id, nama, nilai, isi, ubah) => html`<select id=${id} aria-label=${(nama === "Tgl" ? "Tanggal" : nama) + " lahir"} aria-invalid=${galat ? "true" : null} value=${nilai} onChange=${e => ubah(e.target.value)}><option value="">${nama}</option>${isi.map(([a, b]) => html`<option key=${a} value=${a}>${b}</option>`)}</select>`;
  return html`<div class="k" role="group" aria-label=${lab}><span class="lb">${lab}</span><div class="tgl">${kotak("f-" + k, "Tgl", t, Array.from({ length: 31 }, (_, i) => [dua(i + 1), i + 1]), x => pilih(y, m, x))}${kotak("f-bulan", "Bulan", m, BULAN.map((b, i) => [dua(i + 1), b]), x => pilih(y, x, t))}${kotak("f-tahun", "Tahun", y, Array.from({ length: 16 }, (_, i) => [String(TH - 8 - i), TH - 8 - i]), x => pilih(x, m, t))}</div>${galat ? html`<p class="g">${galat}</p>` : null}</div>`;
}
function Kotak({ d, v, galat, onIsi }) {
  const [k, lab, o = {}] = d, p = { id: "f-" + k, name: k, value: v || "", placeholder: o.ph || "", "aria-invalid": galat ? "true" : null, "aria-describedby": galat ? "g-" + k : null, onInput: e => onIsi(k, e.target.value) };
  return html`<div class="k"><label for=${p.id}>${lab}${o.w ? null : html` <small>(cukup salah satu, ayah atau ibu)</small>`}</label>
    ${o.t === "panjang" ? html`<textarea ...${p} rows="3" maxlength="500"></textarea>` : html`<input ...${p} type=${o.t === "tel" ? "tel" : "text"} maxlength="120" autocomplete="off" />`}
    ${galat ? html`<p class="g" id=${"g-" + k}>${galat}</p>` : null}</div>`;
}
// alamat berjenjang: provinsi, kabupaten/kota, kecamatan, desa/kelurahan (wilayah/<kode>.json, disusun tools/wilayah/susun.py). Satu berkas per provinsi, dimuat saat provinsinya dipilih.
const muat = {}, wilayah = nama => { const p = PROV.find(x => x[1] === nama); if (!p) return Promise.resolve([]); return muat[p[0]] || (muat[p[0]] = fetch(`wilayah/${p[0]}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { delete muat[p[0]]; throw e; })); };
const URUT = ["prov", "kab", "kec", "desa"], anak = (l, n) => ((l || []).find(x => x[0] === n) || [])[1] || [];
function Wilayah({ d: [k, lab, o], v, isi, galat, onIsi }) {
  const [data, setData] = useState(null), [lagi, setLagi] = useState(0), induk = !o.dari || !!isi[o.dari];
  useEffect(() => { if (!o.dari || !isi.prov) return; let hidup = true; setData(null); wilayah(isi.prov).then(x => { if (hidup) setData(x); }).catch(() => { if (hidup) setData(false); }); return () => { hidup = false; }; }, [isi.prov, lagi]);
  const l = k === "prov" ? PROV.map(x => x[1]) : !data ? [] : k === "kab" ? data.map(x => x[0]) : k === "kec" ? anak(data, isi.kab).map(x => x[0]) : anak(anak(data, isi.kab), isi.kec), gagal = induk && o.dari && data === false;
  const ubah = e => { onIsi(k, e.target.value); URUT.slice(URUT.indexOf(k) + 1).forEach(x => onIsi(x, "")); };
  return html`<div class="k">${o.j ? html`<h3>${o.j}</h3>` : null}<label for=${"f-" + k}>${lab}</label><select id=${"f-" + k} disabled=${!induk || !l.length} aria-invalid=${galat ? "true" : null} value=${v || ""} onChange=${ubah}><option value="">${!induk || l.length ? "Pilih " + lab.toLowerCase() : gagal ? "Belum termuat" : "Memuat…"}</option>${l.map(x => html`<option key=${x} value=${x}>${x}</option>`)}</select>
    ${gagal && k === "kab" ? html`<p class="g">Daftarnya belum termuat. <button type="button" class="ulang" onClick=${() => setLagi(lagi + 1)}>Muat lagi</button></p>` : galat ? html`<p class="g">${galat}</p>` : null}</div>`;
}
// pilihan turun, lalu satu kotak: namanya siapa, atau ketik sendiri untuk "Lainnya"
function Pilihan({ d: [k, lab, o], v, galat, onIsi }) {
  const [jns, ...x] = String(v || "").split(": "), nama = x.join(": "), [tanya, ph] = SUSULAN[jns] || [`Nama ${jns.toLowerCase()}`, "Nama lengkapnya"];
  return html`<div class="k"><label for=${"p-" + k}>${lab}</label><select id=${"p-" + k} aria-invalid=${galat ? "true" : null} value=${jns} onChange=${e => onIsi(k, e.target.value)}><option value="">Pilih</option>${o.o.map(p => html`<option key=${p} value=${p}>${p}</option>`)}</select>
    ${jns && jns !== "Tidak ada" ? html`<label class="sus" for=${"f-" + k}>${tanya}</label><input id=${"f-" + k} type="text" maxlength="120" autocomplete="off" placeholder=${ph} value=${nama} onInput=${e => onIsi(k, e.target.value ? `${jns}: ${e.target.value}` : jns)} />` : null}${galat ? html`<p class="g">${galat}</p>` : null}</div>`;
}
function Unggah({ k, lab, isi, onIsi }) {
  const [sibuk, setSibuk] = useState(false), [galat, setGalat] = useState(""), pdf = isi && isi.startsWith("data:application/pdf");
  const pilih = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; setSibuk(true); setGalat(""); try { onIsi(k, await siapkan(f)); } catch (x) { setGalat(x.message || "Berkas ini belum bisa dibaca."); } setSibuk(false); };
  return html`<div class="u"><span class="u-g">${isi ? (pdf ? html`<b>PDF</b>` : html`<img src=${isi} alt="" />`) : html`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 16V5m0 0L7.5 9.5M12 5l4.5 4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>`}</span>
    <span class="u-t"><b>${lab}</b><small class=${isi ? "ok" : ""}>${sibuk ? "Menyiapkan…" : isi ? "Siap dikirim" : "Tangkapan layar, foto struk, atau PDF"}</small>${galat ? html`<small class="g" role="alert">${galat}</small>` : null}</span>
    <label class="u-b">${isi ? "Ganti" : "Pilih"}<input type="file" accept="image/*,application/pdf" aria-label=${lab} onChange=${pilih} /></label></div>`;
}
const Salin = ({ teks, apa }) => { const [ok, setOk] = useState(false); return html`<button type="button" class="salin" aria-label=${"Salin " + apa} onClick=${async () => { try { await navigator.clipboard.writeText(teks); setOk(true); setTimeout(() => setOk(false), 2000); } catch (e) { } }}>${ok ? "Tersalin" : "Salin"}</button>`; };

function Situs() {
  const [awal] = useState(bacaDraf), [n, setN] = useState(awal ? Math.min(awal.n || 0, 2) : 0), [isi, setIsi] = useState(awal ? awal.isi : {}), [berkas, setBerkas] = useState({}), [galat, setGalat] = useState({}), [setuju, setSetuju] = useState(false), [sibuk, setSibuk] = useState(false), [pesan, setPesan] = useState(""), [selesai, setSelesai] = useState(null);
  const id = useRef(""), jebak = useRef(null), atas = useRef(null), st = statusGelombang(), pertama = useRef(true);
  useEffect(() => { if (!selesai) simpanDraf(Object.keys(isi).length ? { isi, n } : null); }, [isi, n, selesai]);
  useEffect(() => { if (pertama.current) { pertama.current = false; return; } if (atas.current) atas.current.scrollIntoView({ block: "start" }); }, [n, selesai]);
  const ubah = (k, v) => { setIsi(x => ({ ...x, [k]: v })); if (galat[k]) setGalat(x => ({ ...x, [k]: "" })); };
  const periksa = i => { const g = {}; BAGIAN[i][1].forEach(d => { const s = salahIsian(d, isi[d[0]], isi); if (s) g[d[0]] = s; }); return g; };
  const tunjuk = g => { setGalat(g); setTimeout(() => { const e = document.getElementById("f-" + Object.keys(g)[0]) || document.getElementById("p-" + Object.keys(g)[0]); if (e) e.focus(); }, 60); };
  const lanjut = e => { e.preventDefault(); const g = periksa(n); if (Object.keys(g).length) return tunjuk(g); setGalat({}); setN(n + 1); };
  const kirimkan = async e => {
    e.preventDefault(); setPesan("");
    for (const i of [0, 1]) { const g = periksa(i); if (Object.keys(g).length) { setN(i); return tunjuk(g); } }
    if (!berkas.bukti) return setPesan("Unggah dulu bukti transfernya.");
    if (!setuju) return setPesan("Centang dulu pernyataan di atas tombol Kirim.");
    if (jebak.current && jebak.current.value) return; // kotak tersembunyi: hanya diisi robot
    setSibuk(true); if (!id.current) id.current = idBaru();
    const rapi = Object.fromEntries(Object.entries(isi).map(([k, v]) => [k, String(v).trim().slice(0, 500)]).filter(x => x[1]));
    try {
      await kirim(id.current, { jenjang: J, tahun: PSB.tahun, nama: rapi.nama.slice(0, 120), hp: hpUtama(rapi).slice(0, 30), isi: JSON.stringify(rapi), ts: Date.now() }, berkas);
      simpanDraf(null); setSelesai({ nomor: nomorDaftar(id.current, J), nama: rapi.nama });
    } catch (x) { setPesan(x.message === "tutup" ? "tutup" : GALAT[x.message] || GALAT.server); }
    setSibuk(false);
  };
  const unggah = l => l.map(([k, lab]) => html`<${Unggah} key=${k} k=${k} lab=${lab} isi=${berkas[k]} onIsi=${(a, b) => setBerkas(x => ({ ...x, [a]: b }))} />`);
  const isinya = selesai ? html`<section class="kartu jadi"><span class="cek" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
      <h2>Alhamdulillah, pendaftaran terkirim</h2><p>Nomor pendaftaran ${selesai.nama}:</p><p class="nomor">${selesai.nomor}</p>
      <p>Admin akan memeriksa bukti transfernya, lalu menghubungi Anda lewat WhatsApp.</p>
      <a class="t utama" href=${tautWa(`Assalamu'alaikum. Saya sudah mendaftarkan ${selesai.nama} ke ${J} Kampung Qur'an Al-Muawanah. Nomor pendaftaran: ${selesai.nomor}. Bukti transfer sudah diunggah di formulir.`)} target="_blank" rel="noopener">Konfirmasi lewat WhatsApp</a>
      <button type="button" class="t" onClick=${() => { id.current = ""; setIsi({}); setBerkas({}); setSetuju(false); setN(0); setSelesai(null); }}>Daftarkan anak lain</button></section>`
    : !st.kini ? html`<section class="kartu"><h2>${st.teks}</h2><p>Untuk informasi pendaftaran, hubungi kami lewat WhatsApp.</p><a class="t utama" href=${tautWa(`Assalamu'alaikum. Saya ingin bertanya tentang pendaftaran ${J}.`)} target="_blank" rel="noopener">Tanya lewat WhatsApp</a></section>`
    : html`<ol class="lk" aria-label="Langkah pendaftaran">${LANGKAH.map((t, i) => html`<li key=${t} class=${i === n ? "kini" : i < n ? "lewat" : ""} aria-current=${i === n ? "step" : null}><i>${i + 1}</i><span>${t}</span></li>`)}</ol>
      <form class="kartu" noValidate onSubmit=${n < 2 ? lanjut : kirimkan}>
        <input class="jebak" ref=${jebak} type="text" name="situs" tabindex="-1" autocomplete="off" aria-hidden="true" />
        ${n < 2 ? html`<h2>${JUDUL[n]}</h2>${n ? null : html`<p class="awal">Sekitar 3 menit, semua harus diisi. Transfernya di langkah terakhir.</p>`}${BAGIAN[n][1].map(d => html`<${{ date: Tanggal, pilih: Pilihan, wilayah: Wilayah }[(d[2] || {}).t] || Kotak} key=${d[0]} d=${d} isi=${isi} v=${isi[d[0]]} galat=${galat[d[0]]} onIsi=${ubah} />`)}`
          : html`<h2><i class="no">1</i>Transfer biaya pendaftaran</h2><dl class="bayar">
              <div><dt>Jumlah</dt><dd>${rupiah(PSB.biaya)}</dd><${Salin} teks=${String(PSB.biaya)} apa="jumlah" /></div>
              <div><dt>Rekening ${PSB.bank}</dt><dd>${PSB.rekening}</dd><${Salin} teks=${PSB.rekening} apa="nomor rekening" /></div>
              <div><dt>Atas nama</dt><dd class="kc">${PSB.atasNama}</dd></div>
              <div><dt>Berita atau keterangan</dt><dd class="kc">${PSB.berita}</dd><${Salin} teks=${PSB.berita} apa="keterangan" /></div></dl>
            <h2 class="j2"><i class="no">2</i>Unggah bukti transfer</h2>${unggah(BERKAS)}<p class="ket">Isian Anda tersimpan di HP ini 3 hari, jadi boleh ditutup dulu untuk transfer.</p>
            <h2 class="j2"><i class="no">3</i>Kirim</h2><p class="ket">Data dan berkas hanya dibuka Admin pondok untuk keperluan pendaftaran. <a href="https://login.muawanahqu.com/privasi.html" target="_blank" rel="noopener">Kebijakan Privasi</a></p>
            <label class="setuju"><input type="checkbox" checked=${setuju} onChange=${e => { setSetuju(e.target.checked); setPesan(""); }} /><span>Data ini benar, dan saya mengizinkan pondok memakainya untuk pendaftaran.</span></label>`}
        ${pesan ? html`<p class="g gp" role="alert">${pesan === "tutup" ? html`Formulir belum bisa menerima kiriman. Hubungi kami di <a href=${tautWa(`Assalamu'alaikum. Saya ingin mendaftarkan ${isi.nama || "anak saya"} ke ${J}, tetapi formulirnya belum bisa dikirim.`)} target="_blank" rel="noopener">WhatsApp ${PSB.wa}</a>.` : pesan}</p>` : null}
        <div class="tb">${n ? html`<button type="button" class="t" disabled=${sibuk} onClick=${() => { setPesan(""); setN(n - 1); }}>Kembali</button>` : null}<button type="submit" class="t utama" disabled=${sibuk}>${n === 0 ? "Lanjut ke data orang tua" : n === 1 ? "Lanjut ke transfer" : sibuk ? "Mengirim…" : "Kirim pendaftaran"}</button></div></form>`;
  return html`<header class="kepala"><div class="isi"><p class="merek"><img src="lambang.webp" width="133" height="120" alt="" />Kampung Qur'an Al-Muawanah</p>
      <h1>Pendaftaran santri baru <b>${J}</b></h1><p class="th">Tahun ajaran ${PSB.tahun}</p>${st.kini ? html`<p class="gel">${st.teks}</p>` : null}</div></header>
    <main class="isi" ref=${atas}>${isinya}
      <section class="bantu"><p>Ada pertanyaan? <a href=${tautWa(`Assalamu'alaikum. Saya ingin bertanya tentang pendaftaran ${J}.`)} target="_blank" rel="noopener">WhatsApp ${PSB.wa}</a></p><p>Mendaftar ${LAIN}? <a href=${PSB.daftar[LAIN]}>Buka formulir ${LAIN}</a></p></section></main>
    <footer class="isi">Jl. Dewi Sartika 29, Banjarsari, Metro Utara, Kota Metro, Lampung</footer>`;
}
render(html`<${Situs} />`, document.getElementById("app"));
