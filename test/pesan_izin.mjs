// v25.4 pesan WhatsApp pengajuan izin wali: kalimat, nomor Kesantrian yang dituju, Sakit di kolom alasan. Harus "SALAH 0".
// Jalankan: TZ=Asia/Jakarta node test/pesan_izin.mjs   (--teks mencetak contoh pesannya; data contoh)
import { build } from "esbuild";
import { readFileSync, mkdirSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".pesan_izin.mjs"); mkdirSync(join(DIR, "out"), { recursive: true });
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };`;
await build({ stdin: { contents: `export * as L from "./src/logic.js"; export * as P from "./src/pesan_izin.js"; export { S, segarkanTampilan } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
const { L, P, S, segarkanTampilan } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
const seed = JSON.parse(readFileSync(join(DIR, "contoh", "seed.json"), "utf8")); S.data.santriEdit = seed.santriEdit; S.data.staffEdit = seed.staffEdit; segarkanTampilan();
let salah = 0; const cek = (apa, a, b = true) => { const ok = JSON.stringify(a) === JSON.stringify(b); console.log(ok ? "ok   " : "SALAH", apa, ok ? "" : JSON.stringify(a) + " harus " + JSON.stringify(b)); if (!ok) salah++; };

const st = (id, o) => ({ id, roles: ["wadir_kesantrian"], pendek: "Ust. " + id, hp: "081200000000", ...o });
const siapa = (l, p) => (P.pilihKesantrian(l, p) || {}).id || null, a29 = st("A", { pondok: "29" }), b21 = st("B", { pondok: "21" }), umum = st("U", {});
cek("santri 29 ke Kesantrian 29, santri 21 ke Kesantrian 21", [siapa([umum, b21, a29], "29"), siapa([umum, b21, a29], "21")], ["A", "B"]);
cek("tanpa nomor: pindah ke yang memegang semua pondok, tidak ke pondok lain", [siapa([{ ...a29, hp: "" }, b21, umum], "29"), siapa([{ ...a29, hp: "" }, b21], "29")], ["U", null]);
cek("nomor yang disembunyikan dari wali tidak dipakai", siapa([{ ...a29, tampilWali: false }], "29"), null);
cek("dua Kesantrian satu pondok: yang pertama yang nomornya ada", siapa([{ ...a29, id: "A0", hp: "" }, a29, { ...a29, id: "A2" }], "29"), "A");
cek("sebutan mengikuti data", ["Ust. Yudistira", "Ustdzh. Khanza", "Ustadzah Aminah", "Yudistira"].map(x => P.sebutan({ pendek: x })).map(x => [x.sapa, x.nama]),
  [["Ustadz", "Ustadz Yudistira"], ["Ustadzah", "Ustadzah Khanza"], ["Ustadzah", "Ustadzah Aminah"], ["Bapak/Ibu", "Bapak/Ibu Yudistira"]]);

cek("sakit disimpan di alasan", [P.tulisAlasan("sakit", " demam\n tinggi "), P.tulisAlasan("biasa", "Acara keluarga"), P.tulisAlasan("sakit", "x".repeat(400)).length], ["Sakit: demam tinggi", "Acara keluarga", 300]);
cek("dibaca lagi", ["Sakit: demam", "sakit : demam", "Acara keluarga", "Sakit gigi", ""].map(P.bacaAlasan), [{ sebab: "sakit", isi: "demam" }, { sebab: "sakit", isi: "demam" }, { sebab: "biasa", isi: "Acara keluarga" }, { sebab: "biasa", isi: "Sakit gigi" }, { sebab: "biasa", isi: "" }]);
cek("surat: diputuskan sakit memuat sakitnya, diputuskan izin biasa tidak membocorkannya", [P.alasanUntukSurat("Sakit: demam", "sakit"), P.alasanUntukSurat("Sakit: demam", "biasa"), P.alasanUntukSurat("Acara keluarga", "sakit")], ["demam", "Sakit", "Acara keluarga"]);

const asr = L.ASRAMA.find(a => L.santriAsrama(a.id).some(x => x.kelas === "8")), s = { id: "x", nama: "Hasan Hakim", kelas: "8", asrama: asr.id }, kes = st("K", { pendek: "Ust. Yudistira", pondok: "29" });
const dasar = { jenis: "Perpulangan", sebab: "biasa", keluar: "2027-01-08T16:00", kembali: "2027-01-10T17:00", alasan: "acara keluarga", penjemput: "Bapak Ahmad (ayah)" };
const CONTOH = { "Pulang, izin biasa": dasar, "Pulang, sakit": { ...dasar, sebab: "sakit", alasan: "demam sejak kemarin" }, "Keluar": { ...dasar, jenis: "Keluar", keluar: "2027-01-09T08:00", kembali: "2027-01-09T11:00", alasan: "membuat paspor" }, "Jenguk": { ...dasar, jenis: "Jenguk", keluar: "2027-01-10T09:00", alasan: "mengantar kebutuhan ananda" } };
const T = Object.fromEntries(Object.entries(CONTOH).map(([k, f]) => [k, P.pesanIzin({ s, kes, f })]));
Object.entries(T).forEach(([k, t]) => { cek(k + ": urut salam, tujuan, doa, data, rincian, terima kasih, salam", ["Assalamu'alaikum", "Kepada Yth. Ustadz Yudistira\nKesantrian Pondok 29", "Semoga Ustadz senantiasa", `*Hasan Hakim* (Kelas 8, Asrama ${asr.nama})`, "\n*", "Jazakumullahu khairan katsiran", "Wassalamu'alaikum", "Hormat kami,\nOrang tua/wali ananda Hasan Hakim"].map(x => t.indexOf(x)).every((x, i, l) => x >= 0 && (!i || x > l[i - 1])));
  cek(k + ": tanpa emoji, undefined, baris kosong ganda", /\p{Extended_Pictographic}|undefined|null|NaN|\n{3}|sekeluarga/u.test(t), false); if (process.argv.includes("--teks")) console.log(`\n===== ${k} =====\n${t}\n`); });
cek("waktu", [T["Pulang, izin biasa"].includes("*Pulang:* Jumat, 8 Januari 2027 pukul 16.00\n*Kembali:* Ahad, 10 Januari 2027 pukul 17.00\n*Keperluan:* Acara keluarga\n*Penjemput:* Bapak Ahmad (ayah)")]  , [true]);
cek("jenguk tanpa kembali dan penjemput", /Kembali:|Penjemput:|kembali ke pondok/.test(T.Jenguk), false);
cek("sakit: menyebut sakitnya dan memohon doa", /karena sakit[\s\S]*\*Sakit:\* Demam sejak kemarin[\s\S]*mohon doa Ustadz/.test(T["Pulang, sakit"]));
{ const t = P.pesanIzin({ s: { ...s, asrama: "", kelas: "9A" }, kes, f: { ...dasar, penjemput: " " } }); cek("yang kosong tidak ditulis, pondok mengikuti kelas", [t.includes("(Kelas 9A)"), t.includes("Penjemput"), t.includes("Pondok 21")], [true, false, true]); }
console.log("SALAH " + salah); process.exit(salah ? 1 : 0);
