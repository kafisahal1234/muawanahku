// v19.8 Cek kesehatan bulanan: IMT, kategori IMT (rumus LMS dengan tabel UJI palsu, bukan nilai WHO), tanda penyaringan, lingkup akun.
// Jalankan: TZ=Asia/Jakarta node test/cek_sehat.mjs   (harus "SALAH 0")
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".cek_sehat.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
globalThis.__JAM = new Date("2026-12-18T10:00:00+07:00").getTime(); const __D = Date; globalThis.Date = class extends __D { constructor(...a) { super(...(a.length ? a : [globalThis.__JAM])); } static now() { return globalThis.__JAM; } };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export * as SD from "./src/sehat_data.js"; export { S, segarkanTampilan, PERAN_KOL } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
let salah = 0; const cek = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) { salah++; console.log("SALAH", n, "→", JSON.stringify(a), "harap", JSON.stringify(b)); } };
const { L, SD, S, segarkanTampilan, PERAN_KOL } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
globalThis.__JAM = new Date("2026-12-24T10:00:00+07:00").getTime();
const DB = (S.data.cekSehat = {});
S.data.santriEdit = { s1: { nama: "Ahmad", kelas: "8", asrama: "a1", lahir: "2012-06-24", jk: "Laki-laki" }, s2: { nama: "Budi", kelas: "9A", asrama: "a7" } };
S.data.staffEdit = { m1: { nama: "Musyrif", roles: ["musyrif"] } };
S.data.asramaEdit = { a1: { musyrif: "m1" } };
segarkanTampilan();
const SANTRI = L.santriList();
// v21.3 Admin memuat datanya di latar (rekap pimpinan) tetapi tidak memegang layarnya
cek("peran pendengar = pemegang layar + Admin", PERAN_KOL.cekSehat, ["admin", ...SD.PERAN_SEHAT]);
cek("bulanGeser -1 Jan", SD.bulanGeser("2027-01", -1), "2026-12"); cek("bulanGeser +1 Des", SD.bulanGeser("2026-12", 1), "2027-01"); cek("geser -13", SD.bulanGeser("2026-12", -13), "2025-11");
cek("akhirBulan Feb 2028", SD.akhirBulan("2028-02"), "2028-02-29"); cek("akhirBulan Des", SD.akhirBulan("2026-12"), "2026-12-31");
cek("labelBulan", SD.labelBulan("2026-12"), "Desember 2026");
cek("angka koma", SD.angka("42,5"), 42.5); cek("angka kosong", SD.angka(""), null); cek("angka huruf", SD.angka("abc"), null);
cek("imt", Math.round(SD.imtDari(45, 150) * 100) / 100, 20); cek("fmt1", SD.fmt1(SD.imtDari(42.5, 152)), "18,4");
cek("jk L", SD.jkSantri({ jk: "Laki-laki" }), "L"); cek("jk P", SD.jkSantri({ jk: "Perempuan" }), "P"); cek("jk putra", SD.jkSantri({ jk: "putra" }), "L"); cek("jk pria", SD.jkSantri({ jk: "Pria" }), "L"); cek("jk kosong", SD.jkSantri({}), "L"); cek("jk P.", SD.jkSantri({ jk: "P" }), "P");
cek("umur", Math.round(SD.umurBulan("2012-06-24", "2026-12-24")), 174);
// LMS dengan tabel palsu (bukan nilai WHO): L=-1, M=20, S=0.1 → z untuk IMT 20 = 0
const T = { L: [[120, -1, 18, 0.1], [228, -1, 22, 0.1]], P: [[120, -1, 18, 0.1], [228, -1, 22, 0.1]] };
const p = SD.lmsPada("L", 174, T); cek("interpolasi M", Math.round(p.M * 1000) / 1000, 20);
cek("z median", Math.round(SD.zLms(20, p) * 1000) / 1000, 0);
// z untuk L=-1: z = ((x/M)^-1 - 1)/(-S) → x = M/(1 - z*S)
const xz = z => p.M / (1 - z * p.S);
cek("z +2", Math.round(SD.zLms(xz(2), p) * 1e6) / 1e6, 2); cek("z L=0", Math.round(SD.zLms(20 * Math.exp(0.1), { L: 0, M: 20, S: 0.1 }) * 1e6) / 1e6, 1);
const s = L.santriById("s1");
cek("kategori normal", SD.kategoriImt(20, s, "2026-12-24", T).kode, "normal");
cek("kategori kurus", SD.kategoriImt(xz(-2.5), s, "2026-12-24", T).kode, "kurus");
cek("kategori sangat kurus", SD.kategoriImt(xz(-3.2), s, "2026-12-24", T).kode, "sangatKurus");
cek("kategori gemuk", SD.kategoriImt(xz(1.5), s, "2026-12-24", T).kode, "gemuk");
cek("kategori obesitas", SD.kategoriImt(xz(2.5), s, "2026-12-24", T).kode, "obesitas");
cek("tanpa lahir", SD.kategoriImt(20, { jk: "L" }, "2026-12-24", T).kode, null);
cek("tabel WHO siap", SD.tabelSiap(), true); // tabel WHO 2007 sudah diisi dan diverifikasi
cek("di luar umur", SD.kategoriImt(20, { ...s, lahir: "2020-01-01" }, "2026-12-24", T).kode, null);
// tanda
const r = (o) => ({ santri: "s1", bulan: "2026-12", tanggal: "2026-12-20", bb: 40, tb: 150, ...o });
cek("bb turun 2kg", SD.hitungTanda(r({ bb: 40 }), r({ bulan: "2026-11", bb: 42 }), s), ["bbTurun"]);
cek("bb turun 1.9kg <5%", SD.hitungTanda(r({ bb: 40.1 }), r({ bulan: "2026-11", bb: 42 }), s), []);
cek("bb turun 5%", SD.hitungTanda(r({ bb: 28.5 }), r({ bulan: "2026-11", bb: 30 }), s).includes("bbTurun"), true);
cek("td 120/70 kuning", SD.hitungTanda(r({ tdSis: 120, tdDia: 70 }), null, s), ["tdTinggi"]);
cek("td 115/80 kuning", SD.hitungTanda(r({ tdSis: 115, tdDia: 80 }), null, s), ["tdTinggi"]);
cek("td 140/85 merah", SD.hitungTanda(r({ tdSis: 140, tdDia: 85 }), null, s), ["tdSangatTinggi"]);
cek("td 130/90 merah", SD.hitungTanda(r({ tdSis: 130, tdDia: 90 }), null, s), ["tdSangatTinggi"]);
cek("td 85/55 rendah", SD.hitungTanda(r({ tdSis: 85, tdDia: 55 }), null, s), ["tdRendah"]);
cek("td 110/70 aman", SD.hitungTanda(r({ tdSis: 110, tdDia: 70 }), null, s), []);
cek("gds sewaktu 200", SD.hitungTanda(r({ gds: 200, gdsJenis: "sewaktu" }), null, s), ["gdsTinggi"]);
cek("gds sewaktu 199", SD.hitungTanda(r({ gds: 199, gdsJenis: "sewaktu" }), null, s), []);
cek("gds puasa 126", SD.hitungTanda(r({ gds: 126, gdsJenis: "puasa" }), null, s), ["gdsTinggi"]);
cek("gds puasa 110", SD.hitungTanda(r({ gds: 110, gdsJenis: "puasa" }), null, s), ["gdsAgakTinggi"]);
cek("gds puasa 99", SD.hitungTanda(r({ gds: 99, gdsJenis: "puasa" }), null, s), []);
cek("gds 65", SD.hitungTanda(r({ gds: 65 }), null, s), ["gdsRendah"]);
cek("keluhan sama", SD.hitungTanda(r({ keluhan: ["pusing", "tidur"] }), r({ bulan: "2026-11", keluhan: ["tidur"] }), s), ["keluhanUlang"]);
cek("keluhan beda", SD.hitungTanda(r({ keluhan: ["pusing"] }), r({ bulan: "2026-11", keluhan: ["tidur"] }), s), []);
cek("lainnya sama", SD.hitungTanda(r({ keluhan: ["lain"], keluhanLain: "Gatal " }), r({ bulan: "2026-11", keluhan: ["lain"], keluhanLain: "gatal" }), s), ["keluhanUlang"]);
cek("lainnya beda", SD.hitungTanda(r({ keluhan: ["lain"], keluhanLain: "gatal" }), r({ bulan: "2026-11", keluhan: ["lain"], keluhanLain: "pusing" }), s), []);
cek("imt kategori dlm tanda", SD.hitungTanda(r({ bb: xz(-2.5) * 2.25, tb: 150 }), null, s, T), ["imtKurus"]);
// data & lingkup
Object.assign(DB, { "s1_2026-12": r({ bb: 40, tdSis: 145, tdDia: 95 }), "s1_2026-11": r({ bulan: "2026-11", tanggal: "2026-11-10", bb: 42.5 }) }); segarkanTampilan();
cek("tandaCek pakai bulan lalu", SD.tandaCek(SD.cekOf("s1", "2026-12")), ["bbTurun", "tdSangatTinggi"]);
cek("nada", SD.nadaTanda(["tdTinggi"]), "kuning"); cek("nada merah", SD.nadaTanda(["tdTinggi", "bbTurun"]), "merah"); cek("skor", SD.skorTanda(["tdTinggi", "bbTurun"]), 4);
const rk = SD.rekapBulan(SANTRI, "2026-12"); cek("rekap dicek", rk.dicek.length, 1); cek("rekap belum", rk.belum.map(x => x.s.id), ["s2"]); cek("rekap perTanda", rk.perTanda.bbTurun.length, 1); cek("rekap kat tak", rk.kategori.tak, 0); // tabel siap: santri yang dicek punya kategori
const ph = SD.perhatianSehat({ dari: "2026-11-01", sampai: "2026-12-31" }, "all"); cek("perhatian", ph.map(x => [x.sid, x.skor]), [["s1", 6]]);
cek("perhatian pondok 21", SD.perhatianSehat({ dari: "2026-11-01", sampai: "2026-12-31" }, "21"), []);
cek("perhatian rentang nov saja", SD.perhatianSehat({ dari: "2026-11-01", sampai: "2026-11-30" }, "all"), []);
cek("lingkup musyrif", SD.santriLingkupSehat({ id: "m1", roles: ["musyrif"] }).map(x => x.id), ["s1"]);
cek("lingkup wadir 21", SD.santriLingkupSehat({ id: "w", roles: ["wadir_kesantrian"], pondok: "21" }).map(x => x.id), ["s2"]);
cek("lingkup petugas", SD.santriLingkupSehat({ id: "p", roles: ["petugas_kesehatan"] }).length, 2);
cek("lingkup guru", SD.santriLingkupSehat({ id: "g", roles: ["guru_tahfidz"] }).length, 0);
cek("mudir tidak isi", SD.bolehIsiSehat({ id: "md", roles: ["mudir"] }, L.santriById("s1")), false);
cek("musyrif isi lain asrama", SD.bolehIsiSehat({ id: "m1", roles: ["musyrif"] }, L.santriById("s2")), false);
const rs = SD.ringkasSehat({ id: "p", roles: ["petugas_kesehatan"] }); cek("ringkas", [rs.total, rs.dicek, rs.belum, rs.merah.length, rs.sisaHari], [2, 1, 1, 1, 7]);
console.log("SALAH", salah);
