// Mesin pengirim notifikasi MuawanahQu — satu sumber untuk dua cara menjalankan:
//   (1) GitHub Actions (tools/notif/kirim.mjs, cadangan) dan (2) Cloud Functions paket Blaze (functions/src/index.js).
// Tidak memanggil process.exit; mengembalikan { status } agar bisa dipakai di fungsi server.
import { readFileSync, writeFileSync } from "fs";
import { ringkasUlasan } from "./ulasan.mjs";

// dekode format penyimpanan aplikasi (array bersarang disimpan sebagai { _arr: [...] }; Timestamp → angka ms)
export const dec = v => (Array.isArray(v) ? v.map(dec) : v && typeof v === "object" ? (typeof v.toMillis === "function" ? v.toMillis() : Object.keys(v).length === 1 && Array.isArray(v._arr) ? dec(v._arr) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)]))) : v);
export const KECIL = ["staffEdit", "asramaEdit", "halaqahEdit", "jadwal", "kalender", "mutLibur"];
export const KOTAK_HARI = 7; // v6.11: isi kotak notifikasi hanya 7 hari terakhir
export const idLog = k => k.replace(/[\/]/g, "_");
export const pembaca = db => async (col, q) => { const snap = await (q ? q(db.collection("mk_" + col)) : db.collection("mk_" + col)).get(); const o = {}; snap.forEach(d => (o[d.id] = dec(d.data()))); return o; };

// Data santri dipakai hampir di setiap putaran tetapi jarang berubah: disimpan 30 menit di mesin pengirim (memori fungsi, tidak masuk log).
// Dibaca ulang lebih cepat bila ada catatan milik santri yang belum dikenal (`perlu`), misalnya santri yang baru ditambahkan.
const SIMPAN_SANTRI = "/tmp/mq_santri.json", JEDA_SANTRI = 30 * 60e3;
export async function bacaSantri(db, { now = new Date(), segar = false, perlu = [] } = {}) {
  if (!segar) try { const x = JSON.parse(readFileSync(SIMPAN_SANTRI, "utf8")), umur = now.getTime() - x.ts; if (umur >= 0 && umur < JEDA_SANTRI && perlu.every(id => !id || id in x.isi || x.tiada.includes(id))) return x.isi; } catch (e) { }
  const isi = await pembaca(db)("santriEdit"), tiada = [...new Set(perlu)].filter(id => id && !(id in isi)); // santri yang sudah dihapus: jangan dicari tiap putaran
  try { writeFileSync(SIMPAN_SANTRI, JSON.stringify({ ts: now.getTime(), isi, tiada })); } catch (e) { }
  return isi;
}

// Penanda hidup: Cloud Functions menulis mk_notifLog/detak_fungsi tiap putaran; GitHub Actions (cadangan) berhenti sendiri
// bila penanda ini masih segar (< 12 menit), dan aktif lagi otomatis bila fungsi berhenti.
export const DETAK = "detak_fungsi", DETAK_SEGAR = 12 * 60e3;
export async function fungsiAktif(db, now = Date.now()) {
  try { const d = await db.collection("mk_notifLog").doc(DETAK).get(); return d.exists && now - (d.data().ts || 0) < DETAK_SEGAR; } catch (e) { return false; }
}

// Isi satu kiriman ke satu HP. Web: data saja, tampilannya diatur service worker (diberi `notification` akan muncul dua kali).
// Aplikasi HP (Flutter, `perangkat` diawali "Aplikasi HP"): ditambah `notification`, supaya Android menampilkannya sendiri walau aplikasinya ditutup.
export function isiKiriman(e, t) {
  const detik = e.detik || (e.kat === "sholat" ? 1800 : e.kat === "kbm" ? 3 * 3600 : 24 * 3600), tag = e.tag || e.kunci; // `tag` sama = menggantikan notifikasi sebelumnya
  const isi = { token: t.token, data: { judul: e.judul, isi: e.isi, tag, c: e.kat, buka: e.buka ? JSON.stringify(e.buka) : "" } };
  if (!String(t.perangkat || "").startsWith("Aplikasi HP")) return { ...isi, webpush: { headers: { Urgency: "high", TTL: String(detik) } } };
  const b = String(e.isi || ""), body = b.length > 400 ? b.slice(0, 400) + "…" : b; // batas FCM 4 KB untuk seluruh kiriman
  return { ...isi, notification: { title: String(e.judul || "MuawanahQu"), body }, android: { priority: "high", ttl: detik * 1000, notification: { tag } },
    apns: { headers: { "apns-collapse-id": String(tag).slice(0, 64) }, payload: { aps: { sound: "default" } } } };
}

// Kirim daftar notifikasi (ev) ke HP + kotak notifikasi + catat anti dobel. Notifikasi yang sudah tercatat dilewati.
export async function kirimEv({ db, fcm, I, ev, cols, now, log = console.log, tambahan = [] }) {
  const ambil = pembaca(db);
  if (ev.length) { const sudah = await db.getAll(...ev.map(e => db.collection("mk_notifLog").doc(idLog(e.kunci)))); ev = ev.filter((e, i) => !sudah[i].exists); }
  if (!ev.length) { if (tambahan.length) { const bt = db.batch(); tambahan.forEach(([ref, isi]) => bt.set(ref, isi)); await bt.commit(); } log("Semua sudah terkirim sebelumnya."); return 0; }
  // 3) alamat HP + pilihan kategori
  const tok = []; (await db.collection("mk_pushToken").get()).forEach(d => tok.push({ id: d.id, ...d.data() }));
  const cocok = (t, p) => (p.semua ? t.jenis === p.semua : t.jenis === p.jenis && t.uid === p.uid);
  const pesan = [];
  // aplikasi Android membunyikan adzan sendiri, jadi notifikasi waktu sholat tidak dikirim ke sana. Begitu juga aplikasi HP yang sudah memberi tahu
  // waktu sholat sendiri (kolom `adzan` ditulis flutter_app/lib/push.dart), supaya waktu sholat tidak diberitahukan dua kali.
  // v25.8 `diam` = hanya masuk kotak notifikasi (kabar malam hari); `kecuali` = akun yang sudah mendapat kabar yang lebih tepat.
  // semua notifikasi dikirim (tanpa pilihan kategori). Satu HP bisa terdaftar untuk beberapa akun:
  // tiap notifikasi dikirim SEKALI per HP; bila HP memegang >1 akun, judul diberi nama akun tujuannya.
  const akunPerToken = new Map(); tok.forEach(t => { if (!akunPerToken.has(t.token)) akunPerToken.set(t.token, new Set()); akunPerToken.get(t.token).add(t.jenis + ":" + t.uid); });
  // v29.10 pilihan waktu sholat per HP (`sholat` ditulis src/notif.js); satu HP beberapa akun: yang dipakai tulisan terakhirnya
  const pilihHp = new Map(); tok.forEach(t => { const x = pilihHp.get(t.token); if (!x || (t.ts || 0) > (x.ts || 0)) pilihHp.set(t.token, t); });
  const mauSholat = (e, t) => { const p = (pilihHp.get(t.token) || t).sholat || {}; return e.diminta ? (p.tambah || []).includes(e.waktu) : !(p.lepas || []).some(x => x === e.waktu || (e.jelang && x === "jelang")); };
  ev.filter(e => !e.diam).forEach(e => { const per = new Map(), kc = new Set(e.kecuali || []); tok.filter(t => e.penerima.some(p => cocok(t, p)) && !kc.has(t.jenis === "wali" ? "w_" + t.uid : t.uid) && !(e.kat === "sholat" && (t.perangkat === "Aplikasi Android" || t.adzan === true || !mauSholat(e, t)))).forEach(t => { if (!per.has(t.token)) per.set(t.token, []); per.get(t.token).push(t); });
    per.forEach((ts, token) => { const banyak = akunPerToken.get(token).size > 1, umum = e.penerima.some(p => p.semua);
      const label = banyak && !umum ? ts.map(t => I.namaAkun(t.jenis, t.uid)).join(", ") : "";
      pesan.push({ e: label ? { ...e, judul: `${e.judul} · ${label}` } : e, t: ts[0] }); }); });
  log(`${ev.length} notifikasi baru, ${pesan.length} kiriman ke HP.`);

  // 4) kirim
  const gagalHapus = new Set();
  for (let i = 0; i < pesan.length; i += 400) {
    const potong = pesan.slice(i, i + 400);
    const r = await fcm.sendEach(potong.map(({ e, t }) => isiKiriman(e, t)));
    r.responses.forEach((x, j) => { if (!x.success) { const kode = (x.error && x.error.code) || ""; log("gagal:", kode); if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(kode)) tok.filter(x => x.token === potong[j].t.token).forEach(x => gagalHapus.add(x.id)); } });
  }
  // 5a) kotak notifikasi di aplikasi (riwayat seperti aplikasi asli): satu dokumen per akun, 60 terbaru
  try {
    if (!cols.santriEdit) { cols.santriEdit = await bacaSantri(db, { now }); I.isiData(cols); }
    const akun = I.semuaAkun(), perUid = new Map();
    // v6.11 hemat kuota: waktu sholat & story baru hanya dikirim ke HP, tidak ditulis ke kotak (tidak menulis ulang kotak semua akun 5× sehari)
    const keKotak = e => e.kat !== "sholat" && !String(e.kunci).startsWith("kabar-story:");
    ev.filter(keKotak).forEach(e => { const item = { k: e.kunci, j: e.judul, i: e.isi, b: e.buka ? JSON.stringify(e.buka) : "", c: e.kat, t: now.getTime() };
      const uids = new Set(); e.penerima.forEach(p => { if (p.semua === "staff") akun.staff.forEach(u => uids.add(u)); else if (p.semua === "wali") akun.wali.forEach(u => uids.add(u)); else if (p.jenis === "staff") uids.add(p.uid); else if (p.jenis === "wali") uids.add("w_" + p.uid); });
      (e.kecuali || []).forEach(u => uids.delete(u));
      uids.forEach(u => { if (!perUid.has(u)) perUid.set(u, []); perUid.get(u).push(item); }); });
    const uids = [...perUid.keys()];
    for (let i = 0; i < uids.length; i += 300) {
      const pot = uids.slice(i, i + 300), refs = pot.map(u => db.collection("mk_kotak").doc(u)), snaps = await db.getAll(...refs), bt = db.batch();
      snaps.forEach((s, j) => { const lama = (s.exists && s.data().item) || [], baru = perUid.get(pot[j]); bt.set(refs[j], { item: [...baru.reverse(), ...lama.filter(x => !baru.some(y => y.k === x.k) && (x.t || 0) > now.getTime() - KOTAK_HARI * 864e5 && x.c !== "sholat")].slice(0, 60), ts: now.getTime() }); });
      await bt.commit();
    }
    log(`Kotak notifikasi diperbarui untuk ${uids.length} akun.`);
  } catch (e) { log("Kotak notifikasi gagal:", e.message); }
  // 5) catat terkirim (anti dobel) + bersihkan alamat HP yang sudah tidak berlaku
  const b = db.batch(); tambahan.forEach(([ref, isi]) => b.set(ref, isi)); ev.forEach(e => b.set(db.collection("mk_notifLog").doc(idLog(e.kunci)), { ts: now.getTime(), kat: e.kat, hapusPada: new Date(now.getTime() + 3 * 864e5) }));
  gagalHapus.forEach(id => b.delete(db.collection("mk_pushToken").doc(id)));
  await b.commit();
  // bersihkan catatan lama (> 3 hari) sesekali
  if (now.getMinutes() < 5 && now.getHours() === 4) { const lama = await db.collection("mk_notifLog").where("ts", "<", now.getTime() - 3 * 864e5).limit(400).get(); const bb = db.batch(); lama.forEach(d => bb.delete(d.ref)); if (!lama.empty) await bb.commit(); }
  log("Selesai.", gagalHapus.size ? `${gagalHapus.size} alamat HP lama dihapus.` : "");
  return ev.length;
}

// Satu putaran pemeriksaan (dipanggil tiap 5 menit).
export async function putaran({ db, fcm, I, now = new Date(), log = console.log, segar = false }) {
  const ambil = pembaca(db);
  // 1) data: koleksi kecil penuh + data hari ini saja
  const cols = {};
  // v5.91 hemat kuota: data master yang jarang berubah (ustadz, asrama, halaqah, jadwal) dibaca ulang paling cepat tiap 30 menit
  // (disimpan sementara di mesin pengirim selama satu putaran); kalender & libur tetap dibaca setiap 5 menit.
  const SIMPAN_KECIL = "/tmp/mq_kecil.json", JEDA_KECIL = 30 * 60e3;
  try { let lama = null; try { lama = JSON.parse(readFileSync(SIMPAN_KECIL, "utf8")); } catch (e) { }
    const pakaiLama = lama && Date.now() - lama.ts < JEDA_KECIL && !segar;
    for (const c of KECIL) cols[c] = pakaiLama && c !== "kalender" && c !== "mutLibur" && lama.cols[c] ? lama.cols[c] : await ambil(c);
    if (!pakaiLama) try { writeFileSync(SIMPAN_KECIL, JSON.stringify({ ts: Date.now(), cols })); } catch (e) { } }
  catch (e) { log("Belum bisa membaca database:", String(e.message || e).slice(0, 300)); return { status: "gagal-baca" }; }
  I.isiData(cols);
  const T = I.hariIni();
  try { const jml = (await db.collection("mk_pushToken").count().get()).data().count; log(`Terhubung ke database. HP terdaftar: ${jml}. Kunci Web Push: ${(cols.kalender.setelan || {}).vapid ? "sudah diisi" : "BELUM diisi"}. Hari ${T}.`); } catch (e) { log("Cek pendaftaran HP gagal:", e.message); }
  for (const c of ["absenHalaqah", "absenKelas", "izinGuru"]) cols[c] = await ambil(c, r => r.where("tanggal", "==", T));
  cols.izin = await ambil("izin", r => r.where("status", "==", "aktif"));
  // kejadian baru 20 menit terakhir (izin, santri kembali, BAP, izin guru, setoran tasmi')
  const sejak = now.getTime() - 20 * 60e3, sejakIso = new Date(sejak).toISOString();
  const coba0 = async (c, q) => { try { return await ambil(c, q); } catch (e) { log("Lewati " + c + ":", e.code || e.message); return {}; } };
  const baruIzin = await ambil("izin", r => r.where("ts", ">=", sejak)), kembali = { ...(await ambil("izin", r => r.where("kembaliAktual", ">=", sejakIso))), ...(await coba0("izin", r => r.where("kembaliTs", ">=", sejak))) };
  cols.izin = { ...cols.izin, ...baruIzin, ...kembali };
  cols.bap = await ambil("bap", r => r.where("ts", ">=", sejak));
  try { cols.izinAju = { ...(await ambil("izinAju", r => r.where("ts", ">=", sejak))), ...(await ambil("izinAju", r => r.where("putusan.ts", ">=", sejak))) }; } catch (e) { log("Lewati izinAju:", e.code || e.message); cols.izinAju = {}; }
  cols.izinGuru = { ...cols.izinGuru, ...(await ambil("izinGuru", r => r.where("ts", ">=", sejak))), ...(await ambil("izinGuru", r => r.where("penggantiTs", ">=", sejak))) };
  cols.setoran = await ambil("setoran", r => r.where("ts", ">=", sejak));
  cols.dm = {}; // v6.33: fitur pesan dihapus — mk_dm tidak dibaca lagi (pesan lama tetap dibersihkan setelah 60 hari)
  // v5.63 Kabar Pondok: album, story, komentar, ❤ komentar, Barakallah baru (+ dokumen rujukannya: komentar induk, setoran kabar)
  // galat tetap dicatat di log agar notifikasi yang terlewat bisa ditelusuri (indeks belum dibuat, izin, dll.)
  const coba = async (c, q) => { try { return await ambil(c, q); } catch (e) { log("Lewati " + c + ":", e.code || e.message); return {}; } };
  // v6.98 Kinerja: apresiasi baru tiap putaran; penilaian hanya saat jendela pengingatnya (tgl 25/27 19.00)
  cols.kinerjaApresiasi = await coba("kinerjaApresiasi", r => r.where("ts", ">=", sejak));
  if (I.jendelaKinerja(now).nilai) cols.kinerjaNilai = await coba("kinerjaNilai");
  // v9.48 galat baru di HP pengguna → Admin (pukul 06.00 sekaligus yang terjadi semalam); catatan jenis yang sama dibaca untuk menghitung jumlah HP
  cols.galat = await coba("galat", r => r.where("ts", ">=", now.getHours() === 6 && now.getMinutes() < 10 ? now.getTime() - 9 * 36e5 : sejak).limit(200));
  for (const sig of [...new Set(Object.keys(cols.galat).map(id => id.split("_")[0]))].slice(0, 15)) Object.assign(cols.galat, await coba("galat", r => r.where("__name__", ">=", sig + "_").where("__name__", "<", sig + "`").limit(30)));
  cols.simakRumah = await coba("simakRumah", r => r.where("ts", ">=", sejak)); cols.album = await coba("album", r => r.where("ts", ">=", sejak)); cols.story = await coba("story", r => r.where("ts", ">=", sejak));
  // v8.97 kotak saran (saran baru & tanggapan baru) dan survei wali
  cols.saran = { ...(await coba("saran", r => r.where("ts", ">=", sejak))), ...(await coba("saran", r => r.where("balas.ts", ">=", sejak))) }; cols.survei = await coba("survei", r => r.where("ts", ">=", sejak)); cols.laporIsi = await coba("laporIsi", r => r.where("ts", ">=", sejak));
  cols.kabarKomen = await coba("kabarKomen", r => r.where("ts", ">=", sejak)); cols.komenSuka = await coba("komenSuka", r => r.where("ts", ">=", sejak)); cols.kabarReaksi = await coba("kabarReaksi", r => r.where("ts", ">=", sejak));
  { const perlu = new Set([...Object.values(cols.kabarKomen).map(c => c.balas), ...Object.values(cols.komenSuka).map(x => x.komen)].filter(id => id && !cols.kabarKomen[id]));
    if (perlu.size) (await db.getAll(...[...perlu].slice(0, 200).map(id => db.collection("mk_kabarKomen").doc(id)))).forEach(d => { if (d.exists) cols.kabarKomen[d.id] = dec(d.data()); });
    const rujuk = new Set([...Object.values(cols.kabarReaksi).map(x => x.kabar), ...Object.values(cols.kabarKomen).map(x => x.kabar)].map(k => (String(k || "").match(/^(?:tasmi|khatam)-(.+)$/) || [])[1]).filter(id => id && !cols.setoran[id]));
    if (rujuk.size) (await db.getAll(...[...rujuk].slice(0, 200).map(id => db.collection("mk_setoran").doc(id)))).forEach(d => { if (d.exists) cols.setoran[d.id] = dec(d.data()); }); }
  // v25.8 konfirmasi infaq, penilaian yang menunggu, usulan koreksi kitab, dan pendaftar santri baru (baru saja masuk)
  for (const c of ["infaq", "ulasan", "koreksiKitab", "pendaftar"]) cols[c] = await coba(c, r => r.where("ts", ">=", sejak));
  if (I.jendelaJuz(now)) cols.setoran = { ...cols.setoran, ...(await coba("setoran", r => r.where("ts", ">=", now.getTime() - 864e5))) };
  const adaKabar = ["album", "story", "kabarKomen", "komenSuka", "kabarReaksi", "kinerjaApresiasi", "saran", "survei", "laporIsi"].some(c => Object.keys(cols[c] || {}).length);
  const adaBaru = Object.keys(baruIzin).length + Object.keys(kembali).length + Object.keys(cols.bap).length + Object.keys(cols.setoran).length + Object.keys(cols.dm).length + Object.keys(cols.izinAju).length + Object.keys(cols.simakRumah || {}).length > 0 || adaKabar;
  cols.pengumuman = await ambil("pengumuman", r => r.orderBy("ts", "desc").limit(5));
  const uji = await ambil("ujiNotif");
  I.isiData(cols);
  // v25.8 cek kesehatan: hanya siapa yang sudah dicek (nama kolom dipilih), isi pemeriksaannya tidak dibaca
  if (I.jendelaCekSehat(now)) { const bln = T.slice(0, 7); try { const o = {}; (await db.collection("mk_cekSehat").where("bulan", "==", bln).select("santri", "bulan").get()).forEach(d => (o[d.id] = d.data())); cols.cekSehat = o; } catch (e) { log("Lewati cekSehat:", e.code || e.message); } }
  const santriBaru = ["izin", "bap", "izinAju", "setoran", "simakRumah", "saran"].flatMap(c => Object.values(cols[c] || {}).map(x => x.santri)).filter(x => typeof x === "string");
  if (adaBaru || I.perluSantri(now)) { cols.santriEdit = await bacaSantri(db, { now, segar, perlu: santriBaru }); cols.mutabaah = await ambil("mutabaah", r => r.where("tanggal", "==", T));
    // v19.8 santri yang sedang sakit (belum ditandai sembuh) tidak dihitung "belum diisi" di pengingat mutaba'ah — hanya dibaca
    cols.kesehatan = await coba("kesehatan", r => r.where("sembuh", "==", "")); }
  // milad: sekali sehari begitu jendela 06.00–21.59 terbuka; penanda mk_notifLog/milad_<T> mencegah membaca profil tiap 5 menit
  const miladRef = db.collection("mk_notifLog").doc("milad_" + T), cekMilad = I.perluProfil(now) && !(await miladRef.get()).exists;
  if (cekMilad) { cols.profil = {}; (await db.collection("mk_profil").select("tglLahir").get()).forEach(d => (cols.profil[d.id] = d.data())); if (!cols.santriEdit) cols.santriEdit = await bacaSantri(db, { now, segar }); }
  if (I.perluSetoran(now)) cols.setoran = { ...cols.setoran, ...(await ambil("setoran", r => r.where("tanggal", "==", T))) };
  I.isiData(cols);

  // 2) notifikasi yang seharusnya terkirim, dikurangi yang sudah pernah terkirim
  let ev = I.acara(now);
  // permintaan uji dari layar Notifikasi: kirim langsung ke akun peminta, lalu hapus permintaannya
  Object.entries(uji).forEach(([id, u]) => ev.push({ kunci: `uji:${id}`, kat: "info", penerima: [{ jenis: u.jenis, uid: u.uid }], judul: "Uji dari server berhasil ✓", isi: `Notifikasi MuawanahQu sampai ke HP ini (${now.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })}). Pengingat & info akan muncul seperti ini.`, buka: { s: "kotakNotif" } }));
  // v8.93 penilaian aplikasi: ringkasan dihitung ulang hanya bila ada penilaian/persetujuan baru (dan sekali sehari 03.00)
  try { const ref = db.collection("mk_ulasanRingkas").doc("ringkas"), r = await ref.get(), batas = r.exists ? r.data().ubah || 0 : 0, baru = await db.collection("mk_ulasan").where("ubah", ">", new Date(batas + 1)).limit(1).get();
    if (!baru.empty || (now.getHours() === 3 && now.getMinutes() < 5 && r.exists)) { const semua = await ambil("ulasan"), ubah = Math.max(batas, ...Object.values(semua).map(x => Number(x.ubah) || 0)); await ref.set({ ...ringkasUlasan(semua), ubah }); log(`Ringkasan penilaian diperbarui: ${Object.keys(semua).length} penilai.`); } }
  catch (e) { log("Lewati ulasan:", String(e.message || e).slice(0, 160)); }
  // v5.75 (keputusan pengguna): SEMUA posting Kabar (album foto, Barakallah, komentar, ❤ komentar, bagikan/simpan) dihapus setelah 2,5 tahun (913 hari);
  // Pesan (DM) & pengajuan izin lama tetap 60 hari. Sekali sehari, pukul 03.00–03.04 WIB.
  const SIMPAN_KABAR = 913;
  if (now.getHours() === 3 && now.getMinutes() < 5) {
    // v6.11: umpan balik 👍/👎 Asisten AI > 90 hari ikut dibersihkan
    for (const col of ["mk_kabarReaksi", "mk_kabarKomen", "mk_komenSuka", "mk_kabarAksi", "mk_album", "mk_albumFoto", "mk_izinAju", "mk_dm", "mk_umpanAI", "mk_galat", "mk_sukaTamu", "mk_laporIsi"]) { // v6.18 galat > 30 hari; sorotan TIDAK dihapus (permanen)
      const hari = ["mk_izinAju", "mk_dm"].includes(col) ? 60 : ["mk_umpanAI", "mk_laporIsi"].includes(col) ? 90 : col === "mk_galat" ? 30 : SIMPAN_KABAR;
      try { const lama = (await db.collection(col).where("ts", "<", now.getTime() - hari * 864e5).limit(450).get()).docs;
        if (lama.length) { const bk = db.batch(); lama.forEach(d => bk.delete(d.ref)); await bk.commit(); log(`Data lama dihapus dari ${col}: ${lama.length}`); } }
      catch (e) { log("Gagal membersihkan " + col + ":", String(e.message || e).slice(0, 160)); }
    }
  }
  // v9.30: tamu yang tidak membuka aplikasi selama setahun dihapus namanya
  if (now.getHours() === 3 && now.getMinutes() < 5) {
    try { const lama = (await db.collection("mk_tamu").where("terakhir", "<", now.getTime() - 365 * 864e5).limit(450).get()).docs;
      if (lama.length) { const bk = db.batch(); lama.forEach(d => bk.delete(d.ref)); await bk.commit(); log(`Data tamu lama dihapus: ${lama.length}`); } }
    catch (e) { log("Gagal membersihkan data tamu:", String(e.message || e).slice(0, 160)); }
  }
  // v9.48: catatan pemakaian lebih dari 13 bulan dan tanda "sedang aktif" yang basi dibuang
  if (now.getHours() === 3 && now.getMinutes() < 5) for (const [col, kolom, batas] of [["mk_pakai", "ts", now.getTime() - 400 * 864e5], ["mk_hadir", "ts", now.getTime() - 3 * 864e5], ["mk_ubahLama", "ts", now.getTime() - 45 * 864e5]])
    try { const lama = (await db.collection(col).where(kolom, "<", batas).limit(450).get()).docs; if (lama.length) { const bk = db.batch(); lama.forEach(d => bk.delete(d.ref)); await bk.commit(); log(`Dibersihkan dari ${col}: ${lama.length}`); } }
    catch (e) { log("Gagal membersihkan " + col + ":", String(e.message || e).slice(0, 160)); }
  // v8.97: hitungan jatah AI lebih dari 7 hari dibuang
  if (now.getHours() === 3 && now.getMinutes() < 5) {
    try { const lama = (await db.collection("mk_aiJatah").where("hari", "<", Math.floor((now.getTime() + 252e5) / 864e5) - 7).limit(450).get()).docs;
      if (lama.length) { const bk = db.batch(); lama.forEach(d => bk.delete(d.ref)); await bk.commit(); log(`Hitungan jatah AI lama dihapus: ${lama.length}`); } }
    catch (e) { log("Gagal membersihkan jatah AI:", String(e.message || e).slice(0, 160)); }
  }
  // v6.11: kotak notifikasi yang tidak tersentuh > 7 hari (akun tanpa notifikasi baru) dirapikan sekali sehari 03.00 WIB
  if (now.getHours() === 3 && now.getMinutes() < 5) {
    try { const batas = now.getTime() - KOTAK_HARI * 864e5, basi = (await db.collection("mk_kotak").where("ts", "<", batas).limit(400).get()).docs;
      if (basi.length) { const bk = db.batch(); basi.forEach(d => { const sisa = (d.data().item || []).filter(x => (x.t || 0) > batas && x.c !== "sholat"); sisa.length ? bk.set(d.ref, { item: sisa, ts: now.getTime() }) : bk.delete(d.ref); }); await bk.commit(); log(`Kotak notifikasi lama dirapikan: ${basi.length}`); } }
    catch (e) { log("Gagal merapikan kotak:", String(e.message || e).slice(0, 160)); }
  }
  // v5.97 hemat kuota tahap 2: titik awal hafalan per santri (mk_hafalanTitik) — dibaca aplikasi agar cukup mengunduh setoran sejak awal semester lalu.
  // Sekali sehari 03.00 WIB: dihitung penuh (membaca setoran lama) hanya bila ada santri/tanggal titik yang belum punya titik, atau tiap Ahad (menangkap koreksi data lama).
  if ((now.getHours() === 3 && now.getMinutes() < 5) || process.argv.includes("--titik")) {
    try {
      const tg = I.tanggalTitik();
      if (tg.length) {
        const ada = await ambil("hafalanTitik"), santri = await bacaSantri(db, { now, segar: true });
        I.isiData({ santriEdit: santri });
        const ids = I.idSantri(), kurang = ids.some(id => !ada[id] || !ada[id].titik || tg.some(b => !ada[id].titik[b]));
        if (kurang || now.getDay() === 0 || process.argv.includes("--titik")) {
          I.isiData({ setoran: await ambil("setoran", r => r.where("tanggal", "<", tg[tg.length - 1])), dataAwal: await ambil("dataAwal") });
          const hasil = I.titikSemua(tg), daftar = Object.entries(hasil), buang = Object.keys(ada).filter(id => !hasil[id]);
          for (let i = 0; i < daftar.length; i += 400) { const bt = db.batch(); daftar.slice(i, i + 400).forEach(([id, titik]) => bt.set(db.collection("mk_hafalanTitik").doc(id), { titik, ts: now.getTime() })); await bt.commit(); }
          if (buang.length) { const bt = db.batch(); buang.slice(0, 400).forEach(id => bt.delete(db.collection("mk_hafalanTitik").doc(id))); await bt.commit(); }
          log(`Titik awal hafalan diperbarui: ${daftar.length} santri, tanggal ${tg.join(", ")}${buang.length ? `, dihapus ${buang.length}` : ""}.`);
          I.isiData({ setoran: cols.setoran || {}, dataAwal: cols.dataAwal || {} });
        }
        I.isiData({ santriEdit: cols.santriEdit || {} });
      }
    } catch (e) { log("Gagal menyiapkan titik awal hafalan:", String(e.message || e).slice(0, 200)); }
  }
  // Story Pondok kedaluwarsa (24 jam) dihapus setiap putaran, beserta catatan "dilihat"-nya (umur > 2 hari)
  try {
    const habis = await db.collection("mk_story").where("exp", "<", now.getTime()).limit(200).get();
    const lihat = await db.collection("mk_storyLihat").where("ts", "<", now.getTime() - 2 * 864e5).limit(400).get();
    if (!habis.empty || !lihat.empty) { const bk = db.batch(); habis.forEach(d => bk.delete(d.ref)); lihat.forEach(d => bk.delete(d.ref)); await bk.commit(); log(`Story kedaluwarsa dihapus: ${habis.size}, catatan dilihat: ${lihat.size}`); }
  } catch (e) { log("Gagal membersihkan story:", String(e.message || e).slice(0, 160)); }
  if (Object.keys(uji).length) { const bu = db.batch(); Object.keys(uji).forEach(id => bu.delete(db.collection("mk_ujiNotif").doc(id))); await bu.commit(); }
  const tandaiMilad = async () => { if (cekMilad) await miladRef.set({ ts: now.getTime(), kat: "milad" }); };
  if (!ev.length) { await tandaiMilad(); log("Tidak ada notifikasi saat ini."); return { status: "kosong" }; }
  const n = await kirimEv({ db, fcm, I, ev, cols, now, log, tambahan: cekMilad ? [[miladRef, { ts: now.getTime(), kat: "milad" }]] : [] });
  return { status: n ? "terkirim" : "sudah", n };
}

// Paket Blaze: foto lama yang masih tersimpan sebagai data URL di dokumen (album, sorotan, geseran Beranda) dipindah ke
// Cloud Storage sedikit demi sedikit (maks. `maks` per putaran). Aman diulang: dokumen baru diubah SETELAH berkas
// berhasil tersimpan; bila gagal, dokumen tetap seperti semula dan dicoba lagi besok.
const PINDAH = [["albumFoto", "album"], ["sorotan", "sorotan"], ["slide", "slide"]];
export async function pindahkanFoto({ db, bucket, log = console.log, maks = 25 }) {
  const { randomUUID } = await import("crypto");
  let n = 0;
  for (const [col, folder] of PINDAH) {
    if (n >= maks) break;
    let snap; try { snap = await db.collection("mk_" + col).where("foto", ">=", "data:").where("foto", "<", "data;").limit(maks - n).get(); }
    catch (e) { log(`Lewati ${col}:`, String(e.message || e).slice(0, 160)); continue; }
    for (const d of snap.docs) {
      const foto = d.get("foto"), m = /^data:([a-z0-9]+\/[a-z0-9.+-]+);base64,(.+)$/i.exec(foto || "");
      if (!m) continue;
      const jenis = m[1].toLowerCase(), ext = jenis === "video/mp4" ? "mp4" : "jpg", jalur = `${folder}/${d.id}_pindah.${ext}`, token = randomUUID();
      try {
        await bucket.file(jalur).save(Buffer.from(m[2], "base64"), { resumable: false, contentType: jenis, metadata: { cacheControl: "public, max-age=31536000, immutable", metadata: { firebaseStorageDownloadTokens: token, dipindah: "server" } } });
        const url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(jalur)}?alt=media&token=${token}`;
        await d.ref.update({ foto: url });
        n++;
      } catch (e) { log(`Gagal memindah ${col}/${d.id}:`, String(e.message || e).slice(0, 160)); }
    }
  }
  log(`Foto dipindah ke Storage: ${n}`);
  return n;
}
