// Pilihan bagian video story di layar potong (StoryPotongBaru). Hitungannya sama dengan PilihanPotong di aplikasi HP (flutter_app/lib/potong_video.dart).
const jepit = (x, a, b) => Math.max(a, Math.min(b, x));

/** Bagian yang dipilih, dalam detik. `awal` = ujung kiri film yang sedang terlihat; video panjang terlihat 40 detik dan filmnya digeser. */
export class PilihanPotong {
  constructor(durasi, maks = 30) { this.durasi = durasi; this.maks = maks; this.mulai = 0; this.akhir = Math.min(durasi, maks); this.awal = 0; }
  get tampak() { return Math.min(this.durasi, this.maks * 4 / 3); }
  get lama() { return this.akhir - this.mulai; }
  get paling() { return Math.min(1, this.durasi); }
  kiri(t) {
    this.mulai = jepit(t, this.awal, Math.max(this.awal, this.awal + this.tampak - this.paling));
    this.akhir = jepit(this.akhir, this.mulai + this.paling, this.mulai + this.maks);
  }
  kanan(t) {
    this.akhir = jepit(t, this.awal + this.paling, this.awal + this.tampak);
    this.mulai = jepit(this.mulai, Math.max(0, this.akhir - this.maks), this.akhir - this.paling);
  }
  geser(d) {
    if (this.durasi <= this.tampak) { const x = jepit(d, -this.mulai, this.durasi - this.akhir); this.mulai += x; this.akhir += x; }
    else { const x = jepit(-d, -this.awal, this.durasi - this.tampak - this.awal); this.awal += x; this.mulai += x; this.akhir += x; }
  }
}

/** Pengambil gambar kecil dari video: `minta(nomor[], jarak)` memanggil `dapat(nomor, dataURL)` satu per satu; permintaan terbaru didahulukan. */
export function pengambilBingkai(url, durasi, dapat) {
  const v = document.createElement("video"), c = document.createElement("canvas"), sudah = new Set();
  let perlu = [], jalan = false, tutup = false;
  v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
  const tunggu = (acara, ms) => new Promise(ok => { const s = () => { clearTimeout(t); v.removeEventListener(acara, s); ok(); }, t = setTimeout(s, ms); v.addEventListener(acara, s); });
  const kerja = async jarak => {
    if (jalan) return; jalan = true;
    try {
      if (v.readyState < 2) await tunggu("loadeddata", 5000);
      while (!tutup) {
        const i = perlu.find(x => !sudah.has(x)); if (i === undefined) break;
        sudah.add(i);
        const s = tunggu("seeked", 3000); v.currentTime = Math.max(0, Math.min(durasi - .1, (i + .5) * jarak)); await s;
        if (tutup || !v.videoWidth) continue;
        const k = 120 / Math.max(v.videoWidth, v.videoHeight); c.width = Math.max(1, Math.round(v.videoWidth * k)); c.height = Math.max(1, Math.round(v.videoHeight * k));
        try { c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); dapat(i, c.toDataURL("image/jpeg", .7)); } catch (e) { }
      }
    } finally { jalan = false; }
  };
  return { minta(nomor, jarak) { perlu = nomor; kerja(jarak); }, tutup() { tutup = true; v.removeAttribute("src"); v.load(); } };
}
