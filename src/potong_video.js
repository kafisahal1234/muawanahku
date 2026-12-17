// v6.95 Pemotong video Story (keputusan pengguna: geser pilih bagian seperti WA/IG untuk video >30 detik):
// memotong video TANPA mengubah kualitas (stream copy, bukan kompres ulang) memakai ffmpeg.wasm
// (@ffmpeg/ffmpeg + @ffmpeg/core, BSD-2-Clause/MIT; berkas inti ESM disalin build.py ke dist/ffmpeg/,
// dimuat HANYA saat ada video Story lebih dari 30 detik dipilih — ±32 MB sekali unduh, lalu tersimpan
// permanen di HP oleh service worker seperti dist/seg/). Dipilih agar jalan juga di iPhone Safari
// (tidak memakai HTMLVideoElement.captureStream, yang tidak didukung Safari).
let _muat = null;
function muatFFmpeg() {
  if (_muat) return _muat;
  return (_muat = (async () => {
    if (typeof document === "undefined") throw new Error("Alat potong video tidak tersedia.");
    const dasar = new URL("ffmpeg/", document.baseURI);
    const { FFmpeg } = await import(/* @vite-ignore */ new URL("index.js", dasar).href);
    const ff = new FFmpeg();
    await ff.load({ coreURL: new URL("ffmpeg-core.js", dasar).href });
    return ff;
  })().catch(e => { _muat = null; throw new Error("Alat potong video belum bisa dimuat (periksa internet lalu coba lagi)."); }));
}
// Memotong file video dari detik `mulai` sampai `akhir` (tanpa kompres ulang, dipotong di keyframe terdekat).
// onProgress(0..1) opsional dipanggil selama proses berjalan.
export async function potongVideo(file, mulai, akhir, onProgress) {
  const ff = await muatFFmpeg();
  const buf = new Uint8Array(await file.arrayBuffer());
  await ff.writeFile("in.mp4", buf);
  const onP = ({ progress }) => { if (onProgress) onProgress(Math.max(0, Math.min(1, progress || 0))); };
  if (onProgress) ff.on("progress", onP);
  try {
    await ff.exec(["-ss", String(Math.max(0, mulai)), "-i", "in.mp4", "-t", String(Math.max(0.3, akhir - mulai)), "-c", "copy", "-avoid_negative_ts", "make_zero", "out.mp4"]);
    const data = await ff.readFile("out.mp4");
    return new File([data.buffer ? data.buffer : data], "potong.mp4", { type: "video/mp4" });
  } finally {
    if (onProgress) ff.off("progress", onP);
    try { await ff.deleteFile("in.mp4"); } catch (e) { }
    try { await ff.deleteFile("out.mp4"); } catch (e) { }
  }
}

// v8.5 (keputusan pengguna): video Story > 30 MB dikecilkan otomatis di HP — sisi panjang maks. 720 px, H.264 + AAC 96 kbps.
// Mutu diturunkan bertahap bila hasil masih terlalu besar. onProgress(0..1) opsional.
export async function kecilkanVideo(file, maks, onProgress) {
  const ff = await muatFFmpeg();
  await ff.writeFile("k_in.mp4", new Uint8Array(await file.arrayBuffer()));
  const onP = ({ progress }) => { if (onProgress) onProgress(Math.max(0, Math.min(1, progress || 0))); };
  if (onProgress) ff.on("progress", onP);
  try {
    for (const [crf, sisi] of [[28, 720], [32, 640], [36, 540]]) {
      const skala = `scale='if(gt(iw,ih),min(${sisi},iw),-2)':'if(gt(iw,ih),-2,min(${sisi},ih))'`;
      await ff.exec(["-i", "k_in.mp4", "-vf", skala + ",fps=30", "-c:v", "libx264", "-preset", "ultrafast", "-crf", String(crf), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", "k_out.mp4"]);
      const data = await ff.readFile("k_out.mp4");
      try { await ff.deleteFile("k_out.mp4"); } catch (e) { }
      const f = new File([data.buffer ? data.buffer : data], "kecil.mp4", { type: "video/mp4" });
      if (f.size <= maks) return f;
    }
    throw new Error("Video masih terlalu besar setelah dikecilkan. Pilih bagian yang lebih pendek.");
  } finally {
    if (onProgress) ff.off("progress", onP);
    try { await ff.deleteFile("k_in.mp4"); } catch (e) { }
  }
}
