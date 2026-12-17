// v7.7 Cari & unduh foto bebas lisensi dari Wikimedia Commons (API resmi) untuk sampul Artikel Islami.
// Hanya lisensi bebas (domain publik, CC0, CC BY, CC BY-SA) — nama fotografer & lisensi dicatat untuk dicantumkan.
// Jalan di GitHub Actions (foto_unduh.yml mode commons): node tools/artikel/foto_commons.mjs
import { mkdirSync, writeFileSync } from "fs";
const UA = "MuawanahQu/1.0 (https://muawanahku.santripay.com; aplikasi pondok pesantren) Node.js";
const CARI = JSON.parse(process.env.CARI || "{}");
const BEBAS = /^(public domain|pd|cc0|cc by|cc-by|cc by-sa|cc-by-sa)/i;
const api = async q => (await fetch("https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ format: "json", origin: "*", ...q }), { headers: { "user-agent": UA } })).json();
const bersih = s => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
mkdirSync("foto", { recursive: true });
const hasil = [];
for (const [kat, kueri] of Object.entries(CARI)) for (const q of kueri) {
  const j = q.startsWith("File:") ? await api({ action: "query", titles: q, prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: "960" })
    : await api({ action: "query", generator: "search", gsrsearch: q + " filetype:bitmap", gsrnamespace: "6", gsrlimit: "8", prop: "imageinfo", iiprop: "url|extmetadata|size", iiurlwidth: "960" });
  for (const p of Object.values((j.query || {}).pages || {})) {
    const ii = (p.imageinfo || [])[0]; if (!ii || ii.width < 900) continue;
    const m = ii.extmetadata || {}, lis = bersih((m.LicenseShortName || {}).value);
    if (!BEBAS.test(lis)) continue;
    const id = "c" + p.pageid, r = await fetch(ii.thumburl, { headers: { "user-agent": UA } });
    if (!r.ok) continue;
    writeFileSync(`foto/${id}.jpg`, Buffer.from(await r.arrayBuffer()));
    hasil.push({ id, kat, q, judul: p.title, lis, oleh: bersih((m.Artist || {}).value).slice(0, 80), url: ii.descriptionurl });
    console.log(`${kat} | ${id} | ${lis} | ${p.title}`);
  }
}
writeFileSync("foto/daftar.json", JSON.stringify(hasil, null, 1));
