// v9.9 Satu susunan jawaban untuk semua tempat: Tanya Kitab (bank, kutipan, dan AI), halaman soal fiqih & tajwid, PDF, dan WhatsApp.
// Urutannya selalu: inti jawaban → yang ditanyakan → penjelasan → contoh → pendapat 4 mazhab → praktik di Indonesia → arti istilah.
// Bahan mentahnya teks ringan (**tebal**, "- butir", "1. langkah") supaya riwayat percakapan lama tetap terbaca.
import { MAZHAB } from "./fiqih_peta.js";
import { ISTILAH } from "./fiqih_isi.js";

export const tanpaRujuk = s => String(s || "").replace(/\s*\[S\d+\]/g, "");
const polos = s => tanpaRujuk(s).replace(/\*\*(.+?)\*\*/g, "$1").trim();

// jenis bagian dilihat dari judulnya, supaya boleh/tidak boleh dan langkah langsung terbaca tanpa membaca semuanya
const JENIS = [["istilah", /^(arti )?istilah/i], ["mazhab", /^(pendapat|perbedaan|perbandingan|menurut)\b.*mazhab|^(4|empat) mazhab/i], ["indo", /^(praktik di indonesia|menurut buku kemenag)/i], ["contoh", /^contoh/i], ["simpul", /^(kesimpulan|kesimpulannya|ringkasnya|jadi)\b/i], ["fokus", /^untuk pertanyaan ini/i],
  ["bukan", /^(yang )?(tidak (boleh|sah)\b(?! dan)|dilarang|dihindari|kesalahan yang dihindari|haram\b(?! atau| dan)|jangan)/i], ["ya", /^(yang )?(tetap )?(boleh\b(?! dan| atau| tidak)|dibolehkan|halal\b(?! dan| atau))/i]];
const jenisJudul = j => (JENIS.find(x => x[1].test(j)) || ["biasa"])[0];
const URUT = { fokus: 0, biasa: 1, ya: 1, bukan: 1, contoh: 2, mazhab: 3, indo: 4, simpul: 5, istilah: 6 };

// teks → { inti, bagian: [{ j, jenis, isi: [{ t, no?, anak?, k? }] }] }; k = nama di depan titik dua (mazhab, istilah, lembaga)
// kutipan = potongan kitab tanpa inti (tiap judul nama kitabnya); alir = masih ditulis AI, urutannya jangan dipindah-pindah
export function susunJawab(t, { kutipan, alir } = {}) {
  const baris = String(t || "").replace(/\r/g, "").split("\n"), bagian = []; let inti = "", b = null;
  const buka = j => bagian.push((b = { j, jenis: j ? jenisJudul(j) : "biasa", isi: [] }));
  for (let i = 0; i < baris.length; i++) {
    const raw = baris[i], l = raw.trim(); if (!l || /^(-{3,}|\*{3,})$/.test(l)) continue;
    if (/^\|.*\|$/.test(l)) { const blok = []; while (i < baris.length && /^\|.*\|$/.test(baris[i].trim())) blok.push(baris[i++].trim()); i--; if (!b) buka(""); b.isi.push({ tabel: blok.join("\n") }); continue; }
    const jd = /^#{1,6}\s+(.*)$/.exec(l) || /^\*\*([^*]+)\*\*:?$/.exec(l), judul = jd && jd[1].replace(/\*\*/g, "").replace(/:\s*$/, "").trim();
    if (judul && (inti || kutipan || l[0] === "#") && judul.length < (kutipan ? 160 : 70) && !/[.!]$/.test(judul)) { buka(judul); continue; }
    const btr = /^[-•*]\s+(.*)$/.exec(l), lk = /^(\d+)[.)]\s+(.*)$/.exec(l);
    if (!inti && !kutipan && !bagian.length && !btr && !lk) { inti = l; continue; }
    if (!b) buka("");
    if (btr || lk) b.isi.push({ t: btr ? btr[1] : lk[2], ...(lk ? { no: +lk[1] } : { btr: 1 }), ...(/^\s{2,}/.test(raw) ? { anak: 1 } : {}) });
    else b.isi.push({ t: l });
  }
  if (!inti && !kutipan && bagian.length && !bagian[0].j && bagian[0].isi[0] && bagian[0].isi[0].t && !bagian[0].isi[0].btr) inti = bagian[0].isi.shift().t;
  const utuh = bagian.filter(x => x.isi.length);
  for (const x of utuh) { const bernama = x.isi.every(y => y.t && /^\**[^:.]{2,48}:\**\s/.test(y.t)); if (/^(istilah|mazhab|indo)$/.test(x.jenis) || (x.jenis !== "contoh" && bernama && x.isi.length > 1 && !x.isi.some(y => y.no))) { x.isi = x.isi.map(y => { const m = /^\**([^:]{2,60}?)\**:\**\s+(.*)$/.exec(y.t || ""); return m ? { ...y, k: m[1], t: m[2] } : y; }); if (x.jenis === "biasa" && x.isi.every(y => y.k)) x.jenis = "pasangan"; } }
  return { inti: inti.replace(/^\*\*(.+?)\*\*(?=\s*(\[S\d+\]\s*)*$)/, "$1"), bagian: utuh.map((x, i) => [x, i]).sort((p, q) => (alir ? 0 : (URUT[p[0].jenis] ?? 1) - (URUT[q[0].jenis] ?? 1)) || p[1] - q[1]).map(x => x[0]) };
}

// dua pertanyaan dalam satu kiriman ditulis "### soal" → dijawab sebagai dua lembar jawaban
export function pecahJawab(t) {
  const s = String(t || ""); if (!/^### .*\?\s*$/m.test(s.split("\n")[0])) return [{ t: s }];
  return s.split(/^### /m).filter(x => x.trim()).map(x => { const i = x.indexOf("\n"); return { tanya: x.slice(0, i < 0 ? x.length : i).trim(), t: i < 0 ? "" : x.slice(i).trim() }; });
}

// istilah fiqih yang muncul di jawaban dijelaskan di akhir. Yang artinya bergantung kalimat (salam, wali, adil) dilewati.
const LEWATI = new Set(["salam", "wali", "adil", "qut", "batinkaff", "hail", "illah", "dropship", "abadh", "haiat"]);
const POLA = Object.entries(ISTILAH).filter(([k]) => !LEWATI.has(k)).map(([k, [nama]]) => [k, new RegExp("(^|[^a-z'])" + nama.replace(/\s*[(/].*$/, "").toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![a-z])", "i")]);
export const istilahDalam = (teks, punya = [], maks = 4) => [...new Set([...punya.filter(k => ISTILAH[k]), ...POLA.filter(([, r]) => r.test(teks)).map(x => x[0])])].slice(0, maks);
const bagianIstilah = l => (l.length ? `**Arti istilah**\n${l.map(k => `- ${ISTILAH[k][0]}: ${ISTILAH[k][1]}`).join("\n")}` : "");

// soal di bank / masalah fiqih → teks tersusun. ruj = tanda rujukan inti, lengkap = seluruh pendapat mazhab (halaman soal & PDF)
export const judulIndo = m => (m.bab === "tajwid" ? "Menurut buku Kemenag" : "Praktik di Indonesia"); // rujukan resmi: bacaan dari Lajnah Pentashihan Mushaf, amalan dari NU/Muhammadiyah/MUI
export function teksSoal(m, { ruj = "", lengkap } = {}) {
  const v = m.vonis || {}, mz = MAZHAB.filter(([k]) => v[k] || (lengkap && m.mazhab && m.mazhab[k])), daftar = (l, urut) => l.map((x, i) => `${urut ? i + 1 + "." : "-"} ${x}`).join("\n");
  const inti = m.ringkas || (m.syafii || [])[0] || "", jelas = (m.syafii || []).filter(x => x !== inti);
  const l = [`**${inti}**${ruj ? " " + ruj : ""}`,
    jelas.length ? `**Penjelasan mazhab Syafi'i**\n${jelas.join("\n")}` : "",
    (m.rinci || []).length ? `**Rinciannya**\n${m.rinci.map(([j, t]) => `- ${j.replace(/:/g, ",")}: ${t}`).join("\n")}` : "",
    ...(m.poin || []).map(([j, x, urut]) => `**${j}**\n${daftar(x, urut)}`),
    m.dalil ? `**Dalilnya**\n${m.dalil}` : "",
    (m.contoh || []).length ? `**Contoh**\n${daftar(m.contoh)}` : "",
    mz.length > 1 ? `**Pendapat 4 mazhab**\n${mz.map(([k, n]) => `- ${n}: ${(lengkap && m.mazhab && m.mazhab[k]) || v[k]}`).join("\n")}` : "",
    (m.indo || []).length ? `**${judulIndo(m)}**\n${m.indo.map(([o, x]) => `- ${o}: ${x}`).join("\n")}` : ""].filter(Boolean).join("\n\n");
  const ist = bagianIstilah(istilahDalam(l, m.istilah || []));
  return ist ? l + "\n\n" + ist : l;
}

// jawaban → pesan WhatsApp (tebal *begini*), dengan rujukan kitabnya. rujukan = ["Kitab, fasal", …]
export function teksWa(tanya, t, rujukan, o) {
  const isi = x => (x.tabel ? x.tabel.split("\n").filter(r => !/^\|[\s:|-]+\|$/.test(r)).map(r => "• " + r.replace(/^\||\|$/g, "").split("|").map(c => polos(c)).join(" | ")).join("\n") : (x.no ? x.no + ". " : x.btr || x.k ? "• " : "") + (x.k ? `${polos(x.k)}: ` : "") + polos(x.t));
  const satu = p => { const s = susunJawab(p.t, o); return [`*${p.tanya || tanya}*`, polos(s.inti), ...s.bagian.map(b => `${b.j ? `*${b.j}*\n` : ""}${b.isi.map(isi).filter(Boolean).join("\n")}`)]; };
  return [...pecahJawab(t).flatMap(satu), rujukan.length ? `*Rujukan*\n${rujukan.map((x, i) => `${i + 1}. ${x}`).join("\n")}` : "", "_Tanya Kitab, MuawanahQu. Bukan fatwa, pastikan ke ustadz bila ragu._"].filter(Boolean).join("\n\n");
}
