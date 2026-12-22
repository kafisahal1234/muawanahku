// v8.75 Video & artikel terkait: mengumpulkan CALON dari seluruh YouTube (pencarian per perkara, lalu riwayat unggahan
// channel yang paling sering cocok) dan dari situs-situs Islam yang membuka API judulnya (WordPress REST).
// Hanya judul, channel/situs, durasi, jumlah tonton, tanggal, dan tautan. Isi tidak disalin. Tidak menulis ke database:
// hasil dicetak ke log (gzip + base64) lalu dipilih dan diperiksa lewat tools/terkait/pilih.mjs → src/bank/terkait.js.
// Jalan: workflow "Artikel Islami" dengan input panen = video | artikel | semua. Kuota YouTube: ±7.000 dari 10.000 unit per hari.
import { gzipSync } from "zlib";
import { readFileSync } from "fs";
const MODE = process.env.PANEN || "semua", TOKEN = process.env.TOKEN, tidur = ms => new Promise(r => setTimeout(r, ms));
const { cocokBank, kitabJudul } = await import("./mesin.mjs");
const URAI = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#8217": "’", "#8216": "‘", "#8220": "“", "#8221": "”", "#8211": "–", "#8212": "—", "#038": "&", hellip: "…", nbsp: " " };
const urai = s => String(s || "").replace(/<[^>]+>/g, "").replace(/&(#?\w+);/g, (m, n) => URAI[n] ?? (n[0] === "#" ? String.fromCodePoint(+n.slice(1) || 32) : " ")).replace(/\s+/g, " ").trim();
const cetak = (nama, baris) => { const b = gzipSync(baris.join("\n"), { level: 9 }).toString("base64"); console.log(`==${nama} ${baris.length} ${b.length}`); for (let i = 0; i < b.length; i += 6000) console.log("@@" + b.slice(i, i + 6000)); console.log("==AKHIR"); };

// ---------- video ----------
let unit = 0; const BATAS = +(process.env.BATAS || 8200);
async function api(jalur, q, harga) {
  if (unit + harga > BATAS) throw new Error("batas unit");
  for (let k = 0; k < 3; k++) {
    unit += harga;
    const r = await fetch("https://www.googleapis.com/youtube/v3/" + jalur + "?" + new URLSearchParams(q), { headers: { Authorization: "Bearer " + TOKEN, "x-goog-user-project": "muawanahku-15687" } });
    if (r.ok) return r.json(); const t = await r.text(); if (r.status === 403 && /quota/i.test(t)) throw new Error("kuota habis: " + t.slice(0, 160)); if (r.status >= 500 && k < 2) { await tidur(3000); continue; } throw new Error(r.status + " " + t.slice(0, 160));
  }
}
const detik = d => { const m = String(d || "").match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); };
const BUANG = /#?shorts\b|\blive\b.*\d{4}|livestream|streaming|teaser|trailer|\bpromo\b|vlog|prank|lagu|karaoke|cover|lirik|sinetron|film pendek|\bdj\b|tiktok|viral|pilpres|pilkada|capres|prabowo|jokowi|anies|ganjar|khilafah|\bhti\b|syi'?ah|ahmadiyah|dajjal|ya'?juj|zionis|perang dunia|malam pertama|ranjang|jima|hubungan (intim|badan)|bersetubuh|gaya bercinta/i;
if (MODE !== "artikel") {
  const KATA = readFileSync(new URL("./kata_cari.txt", import.meta.url), "utf8").split("\n").map(x => x.trim()).filter(x => x && x[0] !== "#");
  const semua = new Map(), kanal = new Map();
  const masuk = (i, j, c, cn, t) => { if (!i || semua.has(i)) return; j = urai(j); if (!j || BUANG.test(j) || /[\u0600-\u06ff]{12,}/.test(j) && j.replace(/[^a-z]/gi, "").length < 12) return; semua.set(i, { i, j, c, cn: urai(cn), t: Date.parse(t) || 0 }); };
  try { for (const q of KATA) { const r = await api("search", { part: "snippet", type: "video", q, maxResults: 50, relevanceLanguage: "id", regionCode: "ID", safeSearch: "strict", videoEmbeddable: "true" }, 100); for (const x of r.items || []) masuk(x.id.videoId, x.snippet.title, x.snippet.channelId, x.snippet.channelTitle, x.snippet.publishedAt); } } catch (e) { console.log("cari berhenti: " + e.message); }
  console.log("hasil pencarian", semua.size, "unit", unit);
  // channel yang paling sering cocok dengan soal di bank → seluruh riwayat unggahannya dibaca (1 unit per 50 video)
  const cocok = v => { const x = cocokBank(v.j), k = kitabJudul(v.j); return x && x.c >= 0.5 ? x : k ? { id: "kitab:" + k, n: 0.5, c: 0.5 } : null; };
  for (const v of semua.values()) { v.x = cocok(v); if (v.x) kanal.set(v.c, (kanal.get(v.c) || 0) + 1); }
  const ck = [...kanal].sort((a, b) => b[1] - a[1]).slice(0, 250).map(x => x[0]), info = new Map();
  for (let i = 0; i < ck.length; i += 50) { const r = await api("channels", { part: "snippet,statistics", id: ck.slice(i, i + 50).join(","), maxResults: 50 }, 1); for (const x of r.items || []) info.set(x.id, { n: x.snippet.title, p: +x.statistics.subscriberCount || 0, v: +x.statistics.videoCount || 0 }); }
  const baca = ck.filter(c => info.has(c) && info.get(c).p >= 20000 && kanal.get(c) >= 3).slice(0, 45);
  console.log("channel dibaca: " + baca.map(c => `${info.get(c).n} (${kanal.get(c)}, ${info.get(c).p})`).join(" · "));
  const jatah = Math.max(6, Math.floor((BATAS - unit - 220) / Math.max(1, baca.length)));
  let sisa = 0;
  for (const c of baca) { let hal = "", n = 0; const maks = Math.min(90, jatah + sisa); try { for (; n < maks;) { const r = await api("playlistItems", { part: "snippet", playlistId: "UU" + c.slice(2), maxResults: 50, ...(hal ? { pageToken: hal } : {}) }, 1); n++; for (const x of r.items || []) masuk(x.snippet.resourceId.videoId, x.snippet.title, c, info.get(c).n, x.snippet.publishedAt); hal = r.nextPageToken; if (!hal) break; } } catch (e) { console.log(info.get(c).n + ": " + e.message); if (/kuota|batas/.test(e.message)) break; } sisa += jatah - n; if (sisa < 0) sisa = 0; }
  for (const v of semua.values()) if (v.x === undefined) v.x = cocok(v);
  const pilih = [...semua.values()].filter(v => v.x);
  console.log("judul terkumpul", semua.size, "cocok bank", pilih.length, "unit", unit);
  // rincian (durasi, tonton, boleh dipasang) hanya untuk yang paling cocok per soal
  const per = new Map(); for (const v of pilih.sort((a, b) => b.x.n - a.x.n)) { const l = per.get(v.x.id) || per.set(v.x.id, []).get(v.x.id); if (l.length < (/^kitab/.test(v.x.id) ? 120 : 26)) l.push(v); }
  const rinci = [...per.values()].flat(), D = new Map();
  try { for (let i = 0; i < rinci.length; i += 50) { const r = await api("videos", { part: "contentDetails,statistics,status,snippet", id: rinci.slice(i, i + 50).map(x => x.i).join(","), maxResults: 50 }, 1); for (const x of r.items || []) D.set(x.id, x); } } catch (e) { console.log("rincian berhenti: " + e.message); }
  cetak("VIDEO", rinci.filter(v => D.has(v.i)).map(v => { const x = D.get(v.i), d = detik(x.contentDetails.duration); return [v.i, v.j, v.cn, d, +(x.statistics || {}).viewCount || 0, new Date(v.t).toISOString().slice(0, 10), (info.get(v.c) || {}).p || "", x.status && x.status.embeddable === false || x.status && x.status.madeForKids || x.snippet.liveBroadcastContent !== "none" ? "x" : "", v.c].join("\t"); }));
  console.log("unit terpakai", unit);
}

// ---------- artikel ----------
if (MODE !== "video") {
  const UA = { "user-agent": "Mozilla/5.0 (compatible; PembacaJudul/1.0)", accept: "application/json" };
  const SITUS = readFileSync(new URL("./situs.txt", import.meta.url), "utf8").split("\n").map(x => x.trim()).filter(x => x && x[0] !== "#").map(x => x.split("|").map(y => y.trim()));
  const hasil = [], semuaJudul = [];
  const ambil = async (u, ms = 25000) => fetch(u, { headers: UA, signal: AbortSignal.timeout(ms), redirect: "follow" });
  await Promise.all(SITUS.map(async ([id, nama, asal, maksHal]) => {
    let n = 0, total = 0; const mentah = [];
    const coba = async u => { for (let k = 0; ; k++) try { return await ambil(u); } catch (e) { if (k >= 3) throw e; await tidur(2500 * (k + 1)); } };
    try {
      // robots.txt dihormati
      const rb = await coba(asal + "/robots.txt").then(r => (r.ok ? r.text() : "")).catch(() => ""), umum = (rb.split(/user-agent:/i).find(x => /^\s*\*/.test(x)) || "").toLowerCase();
      if (/disallow:\s*\/\s*(\n|$)/.test(umum) || /disallow:\s*\/wp-json/.test(umum)) { console.log(`${id}: robots.txt tidak mengizinkan`); return; }
      for (let h = 1; h <= (+maksHal || 40); h++) {
        const r = await coba(`${asal}/wp-json/wp/v2/posts?per_page=100&page=${h}&_fields=title,link,date&orderby=date`);
        if (!r.ok) { if (h === 1) console.log(`${id}: HTTP ${r.status}`); break; }
        const l = await r.json().catch(() => null); if (!Array.isArray(l) || !l.length) break; n++; total += l.length;
        for (const x of l) mentah.push([urai(x.title && x.title.rendered), x.link, String(x.date).slice(0, 10)]);
        if (+(r.headers.get("x-wp-totalpages") || 1e9) <= h) break; await tidur(900);
      }
      console.log(`${id}: ${total} judul (${n} halaman)`);
    } catch (e) { console.log(`${id}: ${total} judul, berhenti: ${String(e.message).slice(0, 80)}`); }
    semuaJudul.push(...mentah.map(x => [id, ...x]));
  }));
  // dicocokkan setelah semua terkumpul: mencocokkan sambil mengambil membuat sambungan lain habis waktu
  const per = {};
  for (const [id, j, link, tgl] of semuaJudul) { if (!j || BUANG.test(j)) continue; const c = cocokBank(j); if (c && c.c >= 0.5 || kitabJudul(j)) { per[id] = (per[id] || 0) + 1; hasil.push([id, j, link, tgl].join("\t")); } }
  console.log("cocok per situs: " + JSON.stringify(per));
  cetak("ARTIKEL", hasil);
}
process.stdout.write("\n", () => process.exit(0)); // tunggu semua hasil tercetak dulu (process.exit langsung memotong hasil)
