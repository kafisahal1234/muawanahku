// Bundel Cloud Functions: functions/src/index.js (+ tools/notif/mesin.mjs + inti.js + logic aplikasi) → functions/lib/index.js
// Dipanggil otomatis sebelum deploy (firebase.json → predeploy).
import { build } from "esbuild";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url));
// inti.js memakai kode aplikasi (logic.js dkk.) yang mengharapkan lingkungan browser; jam server = WIB
const SHIM = `process.env.TZ = "Asia/Jakarta"; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };`;
await build({
  entryPoints: [join(DIR, "src/index.js")], bundle: true, platform: "node", target: "node22", format: "esm",
  outfile: join(DIR, "lib/index.js"), banner: { js: SHIM }, logLevel: "warning",
  external: ["firebase-functions", "firebase-functions/*", "firebase-admin", "firebase-admin/*", "google-auth-library"],
});
console.log("Bundel fungsi siap: functions/lib/index.js");
