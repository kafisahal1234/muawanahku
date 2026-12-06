// Alat bantu uji emulator: isi data CONTOH (fiktif) atau baca isi database emulator. Tidak pernah menyentuh proyek asli (demo-mq).
// node db.mjs isi | node db.mjs baca <koleksi>
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDocs, collection } from "firebase/firestore";
import { createHash } from "crypto";
import { readFileSync } from "fs";
const H = (u, p) => createHash("sha256").update(u + ":" + p).digest("hex");
const env = await initializeTestEnvironment({ projectId: "demo-mq", firestore: { host: "127.0.0.1", port: 8085, rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8") } }); // aturan asli repo dipasang ke emulator
const [, , cmd, kol] = process.argv;
await env.withSecurityRulesDisabled(async c => {
  const d = c.firestore();
  if (cmd === "isi") {
    await env.clearFirestore();
    const ak = { admin123: H("admin123", "contoh123"), guru: H("guru", "guru123"), musy: H("musy", "musy123"), lama: H("lama", "lama123") };
    for (const [u, h] of Object.entries(ak)) await setDoc(doc(d, "mk_akun", u), { hash: h, ...(u === "lama" ? { hapus: true } : {}) });
    await setDoc(doc(d, "mk_staffEdit/admin"), { username: "admin123", roles: ["admin"], nama: "Administrator", pendek: "Admin", ajar: [] });
    await setDoc(doc(d, "mk_staffEdit/g1"), { username: "guru", roles: ["guru_tahfidz"], nama: "Ust. Contoh Guru", pendek: "Ust. Guru", ajar: [] });
    await setDoc(doc(d, "mk_staffEdit/m1"), { username: "musy", roles: ["musyrif"], nama: "Ust. Contoh Musyrif", pendek: "Ust. Musyrif", ajar: [] });
    await setDoc(doc(d, "mk_staffEdit/x1"), { username: "lama", roles: ["guru_mapel"], nama: "Ust. Contoh Lama", pendek: "Ust. Lama", ajar: [] });
    await setDoc(doc(d, "mk_asramaEdit/a1"), { musyrif: "m1" });
    const santri = [["s001", "Fulan Contoh", "Fulan", "2012-01-01", "7", "a1"], ["s002", "Budi Contoh", "Budi", "2012-02-02", "7", "a1"], ["s003", "Zaid Contoh", "Zaid", "2011-03-03", "9A", "a7"]];
    for (const [id, nama, panggilan, lahir, kelas, asrama] of santri) await setDoc(doc(d, "mk_santriEdit", id), { nama, panggilan, lahir, kelas, asrama, nis: id, hpWali: "6280000000" + id.slice(-1), alamat: "Alamat contoh " + id, ayah: "Ayah " + panggilan });
    console.log("ISI OK");
  } else {
    const o = {}; (await getDocs(collection(d, kol))).forEach(x => (o[x.id] = x.data())); console.log(JSON.stringify(o));
  }
});
await env.cleanup();
