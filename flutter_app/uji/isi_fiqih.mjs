// Isi menu Fiqih untuk aplikasi HP: topik, soal beserta jawaban tersusun dan dalilnya, istilah, dan bekal pencarian soal.
// Jawaban, dalil, dan indeksnya dihitung fungsi web yang sama, jadi isinya persis sama dengan web.
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";
register("./buka_modul.mjs", import.meta.url);

export async function isiFiqih({ akar, muat, json, tulis }) {
  const src = path.join(akar, "src"), baca = f => fs.readFileSync(path.join(src, f), "utf8");
  const P = await muat("paham"), T = await muat("tanya_kitab"), F = await muat("fiqih_peta"), { halamanDari } = await muat("maktabah_isi"), { KITAB, kitabById } = await muat("maktabah_data"), B = await muat("bank_tanya");
  const S = await muat("susun_jawab"), { keEbook } = await muat("rujuk_ebook"), { TEPAT } = await muat("rujuk_tepat"), { labelKitab } = F, { SUB_TAJWID } = { SUB_TAJWID: ["Nun, mim, dan dengung", "Panjang bacaan (mad)", "Makhraj dan sifat", "Tebal dan tipis", "Berhenti dan memulai", "Idgham antarhuruf", "Dasar tajwid"] };
  if (!F.MASALAH.some(m => m.bank)) F.pasangBank((await muat("bank/semua")).BANK);
  const { MASALAH, BAB_FQ, KELOMPOK_FQ, ISTILAH, KITAB_FQ, MAZHAB } = F;
  // isi kitab untuk dalil
  const kitab = {}, dzikir = json("aset_dzikir/dzikir.json");
  for (const m of KITAB) { if (m.src === "paket") { const x = Object.values(await muat("kitab_" + m.k)); kitab[m.k] = x.find(y => y && y.id === m.k) || x[0]; } else if (m.src === "teks") kitab[m.k] = json(`aset_kitab/${m.teks}.json`); }
  const isi = { kitab, dzikir }, halaman = {}, hal = k => (halaman[k] = halaman[k] || halamanDari(kitabById(k), k === "arbain" ? dzikir : kitab[k]));
  const kutip = d => ({ sb: kitabById(d.k).judul, jd: d.judul, k: d.k, n: d.n, b: d.b, ar: d.ar, tr: d.tr, ...(d.sumber ? { sumber: d.sumber } : {}) });
  const ruj = (l, id) => (l || []).map(r => { const e = keEbook(r); if (!e) return null; const t = TEPAT[`${id}|${r[0]}|${r[1]}`]; return { sb: e.sb, jd: e.jd || "", k: e.k, n: t ? t[0] : e.n, ...(t ? { p: t[1] } : {}) }; }).filter(Boolean);
  // tabel di dalam src/fiqih.js yang tidak diekspor
  const f = baca("fiqih.js"), ambil = (nama, akhir) => { const a = f.indexOf(`const ${nama} = `) + `const ${nama} = `.length, z = f.indexOf(akhir, a); return f.slice(a, z + 1); };
  const { RENTANG_KASYIFAH } = await muat("kasyifah_peta"), KSF = (b, a) => (RENTANG_KASYIFAH[b] ? [["kasyifah", "Kasyifatus Saja", a || RENTANG_KASYIFAH[b][0], RENTANG_KASYIFAH[b][1]]] : []);
  const BAB_FASAL = new Function("KSF", "return " + ambil("BAB_FASAL", "};"))(KSF), BAB_TEKS = new Function("return " + ambil("BAB_TEKS", "};"))(), { KITAB_TEKS } = await muat("kitab_teks");
  const kosong = [], perBab = {};
  const ringkas = MASALAH.map(m => {
    const dasar = m.bank ? B.dasarMasalah(m, isi) : [], luas = m.bank ? B.luasMasalah(m, isi, dasar) : [], v = S.vonisInti(m.ringkas || (m.syafii || [])[0] || "");
    if (m.bank && !dasar.length) kosong.push(m.id);
    const j = { s: S.susunJawab(S.teksSoal(m, { lengkap: 1 })), dasar: dasar.map(kutip), luas: luas.map(kutip) };
    if (m.kutip) j.kutip = { ar: m.kutip.ar, tr: m.kutip.arti, ruj: m.kutip.ref ? ruj([m.kutip.ref], m.id) : [] };
    if (m.rujukSyafii) j.ruj = ruj(m.rujukSyafii, m.id);
    if (m.mazhab) { j.mazhab = m.mazhab; j.banding = ruj(m.rujukBanding, m.id); }
    if (m.vonis) j.vonis = m.vonis;
    if (m.indo && m.indo.length) j.indo = m.indo;
    if (m.tj) j.tj = m.tj;
    j.kait = T.terkaitBank(m, 4).map(x => x.id);
    (perBab[m.bab] = perBab[m.bab] || {})[m.id] = j;
    return { id: m.id, bab: m.bab, sub: m.sub || "", t: m.t, r: m.ringkas || "", ...(m.beda ? { beda: 1 } : {}), ...(v ? { v: [v.nada, v.t] } : {}), ...(m.istilah ? { ist: m.istilah } : {}), ...(m.bank ? { bank: 1 } : {}), kt: B.kitabMasalah(m) };
  });
  const bab = BAB_FQ.map(b => ({ id: b.id, judul: b.judul, ar: b.ar, ket: b.ket || "",
    fasal: (BAB_FASAL[b.id] || []).map(([k, nama, a, z]) => ({ k, nama, l: hal(k).filter(x => x.n >= a && x.n <= z && !x.ke).map(x => [x.n, x.judul]) })),
    teks: (BAB_TEKS[b.id] || []).map(([k, j]) => { const t = KITAB_TEKS[kitabById(k).teks], x = t.bagian.find(y => y[0] === j), n = x ? x[2] : (t.fasal.find(y => y[0] === j) || [])[1]; return n == null ? null : [k, j, n]; }).filter(Boolean),
    baca: ruj(b.syafii), banding: ruj(b.banding), pokok: (b.pokok || []).map(([t, l]) => [t, ruj(l)]).filter(x => x[1].length) }));
  for (const [id, x] of Object.entries(perBab)) tulis("jawab-" + id, x);
  tulis("fiqih", { bab, kelompok: KELOMPOK_FQ, soal: ringkas, istilah: ISTILAH, mazhab: MAZHAB, peran: Object.values(KITAB_FQ).filter(x => x.peran).map(x => [x.pendek, x.peran, x.warna, x.k || ""]), subTajwid: SUB_TAJWID });
  // bekal pencarian soal: kosa kata, ejaan, dan indeks
  const ix = T.indeksTanya(), m2 = x => Object.fromEntries(x);
  tulis("tanya", { kenal: [...P._kenal.keys()].join(" "), urut: [...P._kenal.values()], nama: [...P._nama].join(" "), gaul: m2(P.GAUL), ejaan: P.EJAAN.map(([r, g]) => [r.source, g]), tetap: m2(P.TETAP), awal: [P.AWAL_P.source, P.AWAL_T.source, P.AWAL_K.source],
    henti: [...P.HENTI].join(" "), ringan: [...P.RINGAN].join(" "), ungkap: m2(P._ungkap), varian: m2(P.VARIAN), bagian: m2(P.BAGIAN), beda: P.BEDA, aspek: P.ASPEK.map(([k, r]) => [k, r.source]), sin: Object.fromEntries([...T._sin].map(([k, s]) => [k, [...s]])),
    soal: ix.l.map(e => ({ id: e.m.id, x: [...e.persis], n: [...e.inti], f: e.f.map(m2), s: m2(e.soal), a: m2(e.semua), p: [...e.asp], i: [...e.isi], ...(e.m.mazhab ? { mz: 1 } : {}) })) });
  // acuan uji Flutter: pertanyaan contoh dijawab ulang dengan bank yang sama, supaya bertambahnya soal tidak dianggap galat
  const fa = path.join(akar, "flutter_app/test/acuan_tanya.json"), ac = JSON.parse(fs.readFileSync(fa, "utf8"));
  ac.dasar = Object.fromEntries(Object.keys(ac.dasar).map(w => [w, P.dasar(w)]));
  ac.tanya = ac.tanya.map(([t, k]) => { const l = T.cariTanya(t, 5, k === 1); return [t, k, P.perbaiki(t, k === 1).teks, l.map(x => [x.m.id, +x.s.toFixed(4)]), [T.cocokDekat(l[0]), T.cocokTegas(l[0]), T.cocokTepat(l), T.cocokKira(l)].map(x => (x ? 1 : 0))]; });
  fs.writeFileSync(fa, JSON.stringify(ac));
  return { ringkas, kosong, cariTanya: T.cariTanya, T, P };
}
