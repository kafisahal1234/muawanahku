// Jadwal sholat di aplikasi iPhone (Sholat.swift) harus sama dengan src/sholat.js sampai ke menit. Akhirnya harus "SALAH 0". Perlu swiftc (Mac).
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { jadwalMenit, WAJIB } from "../src/sholat.js";
const TAHUN = [2026, 2027, 2028, 2032], d = mkdtempSync(join(tmpdir(), "sholat-")); let salah = 0, n = 0;
try {
  writeFileSync(join(d, "main.swift"), `import Foundation
let k = Sholat.kalender
for t in ${JSON.stringify(TAHUN)} {
    var h = k.date(from: DateComponents(year: t, month: 1, day: 1, hour: 12))!
    while k.component(.year, from: h) == t {
        let c = k.dateComponents([.year, .month, .day], from: h)
        print(String(format: "%d-%02d-%02d", c.year!, c.month!, c.day!), Sholat.menit(pada: h).map(String.init).joined(separator: " "))
        h = k.date(byAdding: .day, value: 1, to: h)!
    }
}
`);
  execFileSync("swiftc", ["-O", "-o", join(d, "sholat"), "ios/MuawanahQu/Sholat.swift", join(d, "main.swift")], { stdio: "inherit" });
  for (const b of execFileSync(join(d, "sholat")).toString().trim().split("\n")) {
    const [tgl, ...m] = b.split(" "), w = jadwalMenit(tgl); n++;
    WAJIB.forEach((k, i) => { if (+m[i] !== w[k]) { salah++; if (salah < 6) console.log(tgl, k, m[i], w[k]); } });
  }
} finally { rmSync(d, { recursive: true }); }
console.log(`${n} hari diperiksa · SALAH ${salah}`); process.exit(salah || n < 1400 ? 1 : 0);
