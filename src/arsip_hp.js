// v28.4 hemat bacaan tahap 3: catatan lama disimpan di HP (IndexedDB "mq-arsip"), satu salinan per koleksi.
// Pendengar hanya mengunduh catatan sejak tanggal `sampai` (7 sampai 14 hari terakhir); yang lebih tua diambil dari sini tanpa biaya baca.
// Perubahan pada catatan lama diberitahukan server lewat mk_ubahLama (tools/notif/ubah_lama.mjs). Diatur di store.js; dihapus saat keluar akun.
// Rekaman: {kol, akun, b (batas semester), sampai (YYYY-MM-DD), cek (ms, perubahan sudah dibaca sampai sini), buat, isi: {id: catatan}}
export const KOL_ARSIP = ["setoran", "absenHalaqah", "absenKelas", "motd", "mutabaah", "khidmah", "izin"];
export const UMUR_CEK = 30 * 864e5; // tidak dibuka lebih dari 30 hari: diunduh penuh lagi (penanda di server disimpan 45 hari)
let _db = null;
const buka = () => _db || (_db = new Promise((ok, no) => { const r = indexedDB.open("mq-arsip", 1); r.onupgradeneeded = () => r.result.createObjectStore("a", { keyPath: "kol" });
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); _db = null; }; ok(r.result); }; r.onerror = () => no(r.error); }).catch(e => { _db = null; throw e; }));
const kerja = async (cara, f) => { const d = await buka(); return new Promise((ok, no) => { const t = d.transaction("a", cara), r = f(t.objectStore("a")); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); };
// semua salinan milik akun ini; milik akun lain dihapus. Gagal dibaca = dianggap belum ada (diunduh seperti biasa)
export async function bacaArsip(akun) {
  try { const l = (await kerja("readonly", s => s.getAll())) || [], asing = l.some(x => x.akun !== akun);
    if (asing) await hapusArsip();
    return asing ? {} : Object.fromEntries(l.filter(x => x.isi && x.sampai && Date.now() - x.cek < UMUR_CEK).map(x => [x.kol, x]));
  } catch (e) { return {}; }
}
export const simpanArsip = async a => { try { await kerja("readwrite", s => s.put(a)); return true; } catch (e) { return false; } };
export const buangArsip = async kol => { try { await kerja("readwrite", s => s.delete(kol)); } catch (e) { } };
export const hapusArsip = async () => { try { await kerja("readwrite", s => s.clear()); } catch (e) { } };
