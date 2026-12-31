// Mengirim pendaftaran ke Firestore lewat REST, tanpa SDK dan tanpa akun, supaya situsnya ringan.
// Isian dan semua berkas ditulis dalam SATU commit: masuk semua atau tidak sama sekali. Aturannya di firestore.rules (mk_pendaftar).
const PROYEK = "muawanahku-15687", DASAR = `projects/${PROYEK}/databases/(default)/documents`;
export const ALAMAT = `https://firestore.googleapis.com/v1/${DASAR}:commit`;
const nilai = v => (typeof v === "number" ? { integerValue: String(Math.round(v)) } : Array.isArray(v) ? { arrayValue: { values: v.map(nilai) } } : { stringValue: String(v) });
const tulis = (kol, id, d) => ({ update: { name: `${DASAR}/mk_${kol}/${id}`, fields: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, nilai(v)])) }, currentDocument: { exists: false } });
// 32 huruf dan angka: tiap huruf berpeluang sama
export const idBaru = () => { const h = "abcdefghijkmnpqrstuvwxyz23456789", a = crypto.getRandomValues(new Uint8Array(20)); return [...a].map(x => h[x & 31]).join(""); };
export const susun = (id, d, berkas) => ({ writes: [tulis("pendaftar", id, { ...d, berkas: Object.keys(berkas), status: "baru" }), ...Object.entries(berkas).map(([k, isi]) => tulis("pendaftarBerkas", `${id}_${k}`, { isi, ts: d.ts }))] });
export async function kirim(id, d, berkas) {
  const batas = new AbortController(), w = setTimeout(() => batas.abort(), 90000); let r;
  try { r = await fetch(ALAMAT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(susun(id, d, berkas)), signal: batas.signal }); }
  catch (e) { throw new Error("sinyal"); } finally { clearTimeout(w); }
  if (r.ok || r.status === 409) return; // 409 = kiriman sebelumnya ternyata sudah masuk (id sama)
  throw new Error(r.status === 403 ? "tutup" : "server");
}
