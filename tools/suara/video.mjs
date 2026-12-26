// Narasi video status WhatsApp (sementara, hanya di cabang ini; tidak digabung ke main). Suara dan olahannya sama dengan Games Islami.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { TOKOH } from "../../src/gi_isi.js";
const DIR = "aset_suara/video"; mkdirSync(DIR, { recursive: true });
const N = [
  "Wa'alaikumussalam! Ayah, Bunda, kenalkan, ini Muawanah Qu, aplikasi dari Kampung Qur'an Al Muawanah.",
  "Begitu dibuka, jadwal sholat dan semua menunya langsung kelihatan. Tanpa akun pun bisa!",
  "Mau tilawah? Al-Qur'annya lengkap, sudah ada terjemah dan tafsirnya.",
  "Dzikir pagi petang dan doa harian? Tinggal buka, lalu baca.",
  "Mau memperbaiki bacaan? Belajar tajwidnya dari dasar, pelan-pelan saja.",
  "Yang suka mengaji kitab, ada tiga puluh tujuh kitab. Tanya soal fiqih juga bisa, lengkap dengan sumbernya.",
  "Nah, ini kesukaan anak-anak: Games Islami! Bermain, menggambar, sambil belajar.",
  "Kabar pondok dan info santri baru? Ada juga di sini.",
  "Kalau sudah punya akun, masuknya lewat sini. Eh, tapi hati-hati, ada yang suka mengintip!",
  "Lucu, ya? Yuk, buka login titik muawanah qu titik com.",
  "Belum terpasang di HP? Di halaman depan ada tombol Pasang. Ketuk, lalu ikuti petunjuknya.",
  "Gratis, untuk seluruh keluarga.",
], S = ["Eh, ada siapa ya?", "Assalamu'alaikum!", "Ssst! Ada yang datang!", "Eh, kaget aku!", "Hehe, jadi malu.", "Hmm, siapa ya ini?", "Oh, aku kenal!", "Aman, aku tutup mata!", "Eh, kelihatan sedikit.", "Hihihi, geli!", "Alhamdulillah, berhasil!", "Ditunggu, ya!"];
const T = process.env.TOKEN, H = { authorization: `Bearer ${T}`, "x-goog-user-project": "muawanahku-15687", "content-type": "application/json" };
const daftar = [["n1", "guru", "Wa'alaikumussalam! Ayah, Bunda, kenalkan, ini Muawanahku, aplikasi dari Kampung Qur'an Al Muawanah."], ["n10", "guru", "Lucu, ya? Yuk, buka login dot muawanahku dot com."], ["d1", "guru", "Mengaji, belajar, sampai bermain sekeluarga, dalam satu aplikasi. Memangnya ada?"], ["d2", "guru", "Nah, Games Islami! Ini yang paling ditunggu anak-anak."], ["c1", "santri", "Ada, dong!"], ["c2", "santri", "Wah, siapa saja boleh? Asyik!"], ["c3", "santri", "Masya Allah, lengkap sekali!"], ["c4", "santri", "Yuk, hitung bareng! Satu, dua, tiga!"], ["c5", "santri", "Aku mau! Aku mau!"], ["c6", "santri", "Ayah, Bunda, hafalanku bertambah, lho!"], ["c7", "santri", "Lihat, mewarnainya seru!"], ["c8", "santri", "Alhamdulillah, aku rajin, kan?"]];
for (const [id, tokoh, text] of daftar) {
  const [nama, lagak, geser, laju] = TOKOH[tokoh];
  const r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", { method: "POST", headers: H, body: JSON.stringify({ input: { text }, voice: { languageCode: "id-ID", name: `id-ID-Chirp3-HD-${nama}` }, audioConfig: { audioEncoding: "LINEAR16", speakingRate: laju } }) });
  if (!r.ok) { console.log(id, r.status, (await r.text()).slice(0, 300)); process.exit(1); }
  writeFileSync("/tmp/a.wav", Buffer.from((await r.json()).audioContent, "base64")); execFileSync("python3", ["tools/suara/lagak.py", "/tmp/a.wav", "/tmp/b.wav", String(lagak), String(geser)]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", "/tmp/b.wav", "-af", "silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse,highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=4,equalizer=f=3200:t=q:w=1:g=2,loudnorm=I=-15:TP=-1.5:LRA=7", "-ar", "24000", "-ac", "1", "-c:a", "flac", `${DIR}/${id}.flac`]); console.log(id);
}
