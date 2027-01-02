// Isi Petualangan, Cerita, Pilah, Tangga Juara, tantangan 7 hari, praktik ibadah, dan misi nyata untuk HP. Teksnya persis dari web.
import fs from "node:fs";
import path from "node:path";
export async function isiPetualang({ akar, muat, tulis }) {
  const { PETA, CERITA, PILAH, TANTANGAN, TOKOH, dialog } = await muat("petualang_isi"), { MODUL, susunLangkah, MISI_NYATA } = await muat("praktik_isi"), S = await muat("kitab_safinah");
  const safinah = Object.values(S).find(x => x && x.fasal), fs1 = n => safinah.fasal.find(f => f.n === n);
  // tujuan tombol "pelajari": nama layar di HP
  const buka = b => {
    if (!b) return null; const [l, x = {}] = b;
    if (l === "kitabFasal") return ["fasal", { k: x.k, n: x.n }];
    if (l === "maktabahBaca") return ["kitab", { k: x.k, n: x.n, ...(x.pas && x.pas.no ? { no: x.pas.no } : {}) }];
    if (l === "quranAyat") return ["ayat", { s: x.s, a: x.a }];
    if (l === "quran" || l === "sholat") return [l, {}];
    if (l === "dzikirBaca") return x.k === "doa" ? ["doa", { k: x.s, i: x.i }] : ["asma", {}];
    if (l === "kuisPraktik") return ["praktik", { id: x.id }];
    throw new Error("tujuan belum dikenal: " + l);
  };
  const sumber = s => (Array.isArray(s) ? s : [s]).map(x => ({ t: x.t, buka: buka(x.buka) }));
  const langkah = x => ({ ...x, ...(x.k === "adegan" ? { d: dialog(x), x: undefined } : {}), ...(x.b && x.k === "tindak" ? { b: [x.b[0], buka([x.b[1], x.b[2]])] } : {}) });
  const satu = p => ({ ...p, s: sumber(p.s || []), l: p.l && p.l.map(langkah) });
  const at = fs.readFileSync(path.join(akar, "src/arena_tangga.js"), "utf8"), a0 = at.indexOf("export const BABAK = ") + 21, babak = (0, eval)(at.slice(a0, at.indexOf("];", a0) + 1));
  const kenal = new Set(["ajar", "buka", "pilih", "pilah", "urut", "adegan", "peraga", "wudhu", "matahari", "sujud", "tulis", "tiru", "tindak"]);
  for (const p of [...PETA, ...CERITA]) for (const x of p.l) if (!kenal.has(x.k)) throw new Error(`langkah ${x.k} di ${p.id}`);
  if (PETA.length !== 14 || PILAH.length < 8 || CERITA.length < 10 || babak.flatMap(b => b.l).length !== 30) throw new Error("isi petualang kurang");
  const isi = {
    peta: PETA.map(satu), cerita: CERITA.map(satu), pilah: PILAH.map(satu), babak, tokoh: Object.fromEntries(Object.entries(TOKOH).map(([k, v]) => [k, v[0]])),
    tantangan: TANTANGAN.map(t => ({ ...t, s: sumber(t.s)[0], buka: t.buka ? [t.buka[0], buka([t.buka[1], t.buka[2]])] : null })),
    praktik: MODUL.map(m => ({ ...m, langkah: susunLangkah(m, fs1(m.fasal)), tertib: undefined })), misi: MISI_NYATA.map(x => ({ ...x, buka: buka(x.buka) })),
  };
  return { byte: tulis("petualang", isi), cerita: CERITA.length };
}
