// v9.45 Pantauan biaya: pemakaian database per hari dari Cloud Monitoring dan tagihan dari pesan anggaran (Pub/Sub "anggaran-mq").
// Hasil: mk_biaya/<yyyy-mm> = { hari: {<tgl>: {r, w, d}}, simpan: {db, berkas}, tagihan: {biaya, batas, uang, ts}, tanda, izin, ts }. Dibaca Admin.
const WIB = 7 * 36e5, p2 = n => String(n).padStart(2, "0");
export const blnWib = t => { const d = new Date(t + WIB); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}`; };
const awalBulan = b => Date.UTC(+b.slice(0, 4), +b.slice(5) - 1, 1) - WIB, bulanDepan = b => blnWib(awalBulan(b) + 32 * 864e5);
// nama ukuran baru dulu; bila kosong pakai nama lama
const UKUR = { r: ["read_ops_count", "read_count"], w: ["write_ops_count", "write_count"], d: ["delete_ops_count", "delete_count"] };

// ambil(filter, mulai, selesai, jumlahkan) → [[ms akhir jam, nilai], …]; dipisah agar bisa diuji tanpa Google
export function pembacaMonitoring({ proyek, minta }) {
  return async (jenis, mulai, selesai, jumlahkan) => {
    const q = new URLSearchParams({ filter: `metric.type="${jenis}"`, "interval.startTime": new Date(mulai).toISOString(), "interval.endTime": new Date(selesai).toISOString(),
      "aggregation.alignmentPeriod": "3600s", "aggregation.perSeriesAligner": jumlahkan ? "ALIGN_DELTA" : "ALIGN_MEAN", "aggregation.crossSeriesReducer": "REDUCE_SUM", pageSize: "5000" });
    const d = await minta(`https://monitoring.googleapis.com/v3/projects/${proyek}/timeSeries?${q}`);
    return ((d.timeSeries || [])[0]?.points || []).map(p => [Date.parse(p.interval.endTime), Number(p.value.int64Value ?? p.value.doubleValue ?? 0)]);
  };
}
export async function catatPakaiGoogle({ db, ambil, now = new Date(), log = console.log }) {
  const t = now.getTime(), jam = Math.floor(t / 36e5) * 36e5;
  for (const bln of new Set([blnWib(t - 864e5), blnWib(t)])) { // awal bulan: hari terakhir bulan lalu ikut dilengkapi
    const mulai = awalBulan(bln), selesai = Math.min(jam, awalBulan(bulanDepan(bln))), ref = db.collection("mk_biaya").doc(bln), isi = { ts: t, izin: "ok" };
    if (selesai <= mulai) continue;
    try {
      const hari = {};
      for (const [k, nama] of Object.entries(UKUR)) {
        let titik = []; for (const n of nama) { titik = await ambil(`firestore.googleapis.com/document/${n}`, mulai, selesai, true); if (titik.length) break; }
        titik.forEach(([akhir, v]) => { const tgl = p2(new Date(akhir - 1 + WIB).getUTCDate()); (hari[tgl] = hari[tgl] || { r: 0, w: 0, d: 0 })[k] += Math.round(v); });
      }
      isi.hari = hari;
      const simpan = {}; for (const [k, j] of [["db", "firestore.googleapis.com/storage/data_and_index_storage_bytes"], ["berkas", "storage.googleapis.com/storage/v2/total_bytes"]])
        try { const x = await ambil(j, Math.max(mulai, selesai - 48 * 36e5), selesai, false); if (x.length) simpan[k] = Math.round(x.sort((a, b) => b[0] - a[0])[0][1]); } catch (e) { }
      if (Object.keys(simpan).length) isi.simpan = simpan;
    } catch (e) { const g = String((e && e.message) || e); isi.izin = /403|PERMISSION_DENIED|permission/i.test(g) ? "belum" : "gagal"; log("Pemakaian Google belum terbaca:", g.slice(0, 200)); }
    await ref.set(isi, { merge: true });
  }
}
export const AMBANG = [50, 80, 100];
// d = isi pesan anggaran. Bisa datang ganda atau tidak berurutan. Mengembalikan batas (50/80/100) yang baru terlewati, atau 0.
export async function catatTagihan({ db, d, now = new Date() }) {
  const biaya = Number(d.costAmount), batas = Number(d.budgetAmount) || 0; if (!Number.isFinite(biaya)) return 0;
  const mulai = Date.parse(d.costIntervalStart || ""), bln = blnWib(Number.isFinite(mulai) ? mulai + 15 * 36e5 : now.getTime()); // awal bulan tagihan memakai waktu Pasifik
  const ref = db.collection("mk_biaya").doc(bln);
  return db.runTransaction(async tr => {
    const x = (await tr.get(ref)).data() || {}, lama = x.tagihan || {}, persen = batas ? biaya / batas * 100 : 0, lewat = AMBANG.filter(a => persen >= a).pop() || 0;
    if (lama.biaya > biaya) return 0; // pesan lama yang datang terlambat
    tr.set(ref, { tagihan: { biaya, batas, uang: String(d.currencyCode || ""), ts: now.getTime() }, ...(lewat > (x.tanda || 0) ? { tanda: lewat } : {}) }, { merge: true });
    return lewat > (x.tanda || 0) ? lewat : 0;
  });
}
