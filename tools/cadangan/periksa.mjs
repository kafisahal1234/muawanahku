// Memeriksa cadangan Firestore lewat REST resmi. Hanya menulis jumlah dokumen ke log (repo publik), tidak pernah isinya.
// Uji pulih dijalankan pemilik proyek di Cloud Shell (akun layanan GitHub sengaja tidak diberi hak memulihkan):
//   curl -s https://raw.githubusercontent.com/kafisahal1234/muawanahku/main/tools/cadangan/periksa.mjs -o p.mjs && TOKEN=$(gcloud auth print-access-token) node p.mjs pulih
const P = "muawanahku-15687", UJI = "uji-pulih", API = "https://firestore.googleapis.com/v1", mode = process.argv[2] || "lihat";
const panggil = async (url, opt = {}) => {
  const r = await fetch(url.startsWith("http") ? url : `${API}/${url}`, { ...opt, headers: { Authorization: `Bearer ${process.env.TOKEN}`, "Content-Type": "application/json", ...(process.env.CLOUD_SHELL ? { "x-goog-user-project": P } : {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${r.status} ${(j.error && j.error.message) || r.statusText}`); return j;
};
const tunggu = ms => new Promise(r => setTimeout(r, ms));
const tgl = t => new Date(t).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
const jadwal = (await panggil(`projects/${P}/databases/(default)/backupSchedules`)).backupSchedules || [];
console.log(`Jadwal cadangan: ${jadwal.length}`); jadwal.forEach(j => console.log(`  ${j.dailyRecurrence ? "harian" : "pekanan"} · disimpan ${Math.round(parseInt(j.retention) / 86400)} hari`));
const b = ((await panggil(`projects/${P}/locations/-/backups`)).backups || []).filter(x => x.state === "READY").sort((x, y) => (x.snapshotTime < y.snapshotTime ? 1 : -1));
console.log(`Cadangan siap pakai: ${b.length}`); b.slice(0, 20).forEach(x => console.log(`  ${tgl(x.snapshotTime)} · ${(x.stats && x.stats.documentCount) || "?"} dokumen`));
if (!jadwal.length || !b.length) { console.error("GAGAL: belum ada cadangan yang bisa dipulihkan."); process.exit(1); }
if (mode !== "pulih") process.exit(0);

const DBU = `projects/${P}/databases/${UJI}`;
const hitung = async (db, waktu) => {
  const kol = []; let page = ""; do { const r = await panggil(`projects/${P}/databases/${db}/documents:listCollectionIds`, { method: "POST", body: JSON.stringify({ pageSize: 300, pageToken: page, ...(waktu ? { readTime: waktu } : {}) }) }); kol.push(...(r.collectionIds || [])); page = r.nextPageToken || ""; } while (page);
  const o = {}; for (const c of kol) { const r = await panggil(`projects/${P}/databases/${db}/documents:runAggregationQuery`, { method: "POST", body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: c }] }, aggregations: [{ alias: "n", count: {} }] } }) }); o[c] = Number(r[0].result.aggregateFields.n.integerValue); }
  return o;
};
const hapusUji = async () => { await panggil(DBU, { method: "DELETE" }); console.log("Database sementara dihapus."); };
if (((await panggil(`projects/${P}/databases`)).databases || []).some(d => d.name === DBU)) { console.error("Database uji-pulih sudah ada. Diperiksa dulu sebelum menguji lagi."); process.exit(1); }
console.log(`Memulihkan cadangan ${tgl(b[0].snapshotTime)} ke database sementara…`);
const op = await panggil(`projects/${P}/databases:restore`, { method: "POST", body: JSON.stringify({ databaseId: UJI, backup: b[0].name }) });
let kode = 1;
try {
  let s = op; for (let i = 0; i < 100 && !s.done; i++) { await tunggu(30000); s = await panggil(op.name); }
  if (!s.done) throw new Error("belum selesai setelah 50 menit"); if (s.error) throw new Error(s.error.message);
  const [asli, pulih] = [await hitung("(default)"), await hitung(UJI)];
  const jml = o => Object.values(o).reduce((x, y) => x + y, 0);
  console.log(`Dokumen di cadangan yang dipulihkan: ${jml(pulih)} · di database sekarang: ${jml(asli)}`);
  Object.keys({ ...asli, ...pulih }).sort().forEach(c => console.log(`  ${c}: ${pulih[c] ?? 0} dipulihkan · ${asli[c] ?? 0} sekarang`));
  const penting = ["mk_santriEdit", "mk_staffEdit", "mk_setoran"], hilang = penting.filter(c => asli[c] && !pulih[c]);
  if (hilang.length) throw new Error("koleksi penting kosong: " + hilang.join(", "));
  console.log("BERHASIL: cadangan bisa dipulihkan."); kode = 0;
} catch (e) { console.error("GAGAL:", e.message); }
await hapusUji().catch(e => { console.error("Database sementara belum terhapus:", e.message); kode = 1; });
process.exit(kode);
