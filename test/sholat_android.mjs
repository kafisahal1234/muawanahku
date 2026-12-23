// Jadwal sholat di aplikasi Android (Sholat.java) harus sama dengan src/sholat.js sampai ke menit. Akhirnya harus "SALAH 0".
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { jadwalMenit, WAJIB } from "../src/sholat.js";
const d = mkdtempSync(join(tmpdir(), "sholat-")); let salah = 0, n = 0;
try {
  execFileSync("javac", ["-d", d, "android/app/src/main/java/com/muawanahqu/app/Sholat.java"]);
  for (const th of [2026, 2027, 2028, 2032]) for (const b of execFileSync("java", ["-cp", d, "com.muawanahqu.app.Sholat", String(th)]).toString().trim().split("\n")) {
    const [tgl, ...m] = b.split(" "), w = jadwalMenit(tgl); n++;
    WAJIB.forEach((k, i) => { if (+m[i] !== w[k]) { salah++; if (salah < 6) console.log(tgl, k, m[i], w[k]); } });
  }
} finally { rmSync(d, { recursive: true }); }
console.log(`${n} hari diperiksa · SALAH ${salah}`); process.exit(salah || n < 1400 ? 1 : 0);
