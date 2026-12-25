// v18.2 — "Siapa pengarang Safinah?", "isi kitab Ta'lim apa?", "siapa Imam Nawawi?": dijawab dari data Maktabah sendiri (maktabah_data.js, pengantar_kitab.js).
// Tidak ada keterangan baru di sini. Tokoh yang riwayatnya belum ada di aplikasi dijawab apa adanya, bukan dicarikan soal lain.
import { KITAB, PENGARANG } from "./maktabah_data.js";
import { PENGANTAR } from "./pengantar_kitab.js";
// sebutan sehari-hari tiap kitab (huruf kecil tanpa tanda baca)
const NAMA = {
  safinah: "safinah|safinatun najah|safinatunnajah|safinatun naja", jazariyah: "jazariyah|al jazariyah|jazariyyah|matan jazari", arbain: "arbain|arbain nawawi|arbain nawawiyah|hadits arbain|40 hadits", abisyuja: "abi syuja|abu syuja|taqrib|matan taqrib|ghoyah wat taqrib",
  fathulqarib: "fathul qarib|fathul qorib|fatkhul qorib|fathul qarib al mujib", kasyifah: "kasyifah|kasyifatus saja|kasyifatus syaja", talim: "talim|ta lim|talimul mutaallim|ta limul muta allim|talim mutaalim|talimul mutaalim|taklim mutaalim|taklim", tibyan: "tibyan|at tibyan|attibyan", bulugh: "bulugh|bulughul maram|bulugul marom|bulughul marom",
  riyadh: "riyadh|riyadhus shalihin|riyadhus sholihin|riyadus solihin|riyadhush shalihin|riyadus sholihin", jalalain: "jalalain|tafsir jalalain", ihya: "ihya|ihya ulumiddin|ihya ulumuddin|ihya ulumudin", baiquniyah: "baiquniyah|baiquniyyah|baiquni", waraqat: "waraqat|al waraqat|waroqot", lubb: "lubbul ushul|lubb", nukhbah: "nukhbah|nukhbatul fikar",
  hidayah: "bidayatul hidayah|bidayah hidayah", nashaih: "nashaihul ibad|nasoihul ibad|nashoihul ibad", futuhat: "futuhat|futuhat madaniyyah", adabdunya: "adabud dunya|adabud dunya wad din|adabuddunya", minhajul: "minhajul abidin", nawabigh: "nawabigh|nawabighul kalim", umdah: "umdah|umdatul ahkam", aqidah: "aqidatul awam|akidatul awam",
  ajurumiyah: "ajurumiyah|jurumiyah|jurumiah|ajrumiyah|al ajurumiyah|jurmiyah", tashrif: "amtsilah|amtsilah tashrifiyah|amtsilati tashrif|tashrif", "r-nurulyaqin": "nurul yaqin|nurul yakin", ayyuhal: "ayyuhal walad", hikam: "hikam|al hikam", "r-bajuri": "bajuri|hasyiyah bajuri|al bajuri", "r-iqna": "iqna|al iqna", "r-ianah": "ianah|ianatut thalibin|ianatuth thalibin|i anah", "r-nihayah": "nihayatuz zain|nihayah zain", "r-jaziri": "fiqh ala madzahib arbaah|madzahib arbaah|fiqih empat mazhab", "r-bidayah": "bidayatul mujtahid",
};
const TOKOH = { nawawi: "nawawi|imam nawawi|an nawawi", nawawibanten: "nawawi banten|nawawi al bantani|nawawi albantani|syekh nawawi", ghazali: "ghazali|ghozali|al ghazali|imam ghazali|imam ghozali", ibnuhajar: "ibnu hajar|ibnu hajar al asqalani|ibnu hajar asqalani", jazari: "ibnul jazari|imam jazari", zarnuji: "zarnuji|az zarnuji|syekh zarnuji", ajurrum: "ibnu ajurrum|ibnu ajurum|imam sonhaji|shonhaji", ibnuathaillah: "ibnu athaillah|ibnu atha illah|ibnu atoillah|ibnu athoillah", marzuqi: "marzuqi|ahmad marzuqi", sumair: "salim bin sumair|ibnu sumair", juwaini: "juwaini|imam haramain", mawardi: "mawardi|al mawardi", abusyuja: "abu syuja|abi syuja" };
const bersih = t => String(t || "").toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim(), larik = o => Object.entries(o).flatMap(([k, v]) => v.split("|").map(x => [x, k])).sort((a, b) => b[0].length - a[0].length);
const LN = larik(NAMA), LT = larik(TOKOH), temu = (l, x) => { const h = l.find(([n]) => (" " + x + " ").includes(" " + n + " ")); return h ? h[1] : null; };
const TANYA_PENGARANG = /\b(pengarang\w*|penulis\w*|karangan\w*|karya|dikarang|ditulis|mengarang|menulis|penyusun\w*|muallif)\b/, TANYA_ISI = /\b(isi\w*|membahas|bahas|tentang apa|kitab apa|berisi|mempelajari|apa itu kitab|apa itu)\b/, SIAPA = /\b(siapa\w*|biografi|profil|riwayat hidup|sejarah hidup)\b/;
const BUKAN_SINI = /\b(imam|syekh|syaikh) (syafii|syafi i|malik|maliki|hanafi|abu hanifah|ahmad|hambali|hanbali|bukhari|muslim|tirmidzi|abu dawud|nasai|asyari|maturidi)\b/;
const jawab = (k, g) => { const p = PENGARANG[k.pg], a = PENGANTAR[k.k], karya = KITAB.filter(x => x.pg === k.pg && x.k !== k.k).map(x => x.judul);
  const penulis = p ? `**Pengarangnya**\n${p.nama}${p.wafat ? `, wafat ${p.wafat}` : ""}${p.asal ? ` (${p.asal})` : ""}. ${p.bio || ""}` : "", isi = `**Tentang kitab ini**\n${(a && a.a) || k.isi || ""}${a && a.b ? "\n" + a.b : ""}`;
  return { t: [g ? `**${k.judul} dikarang oleh ${p ? p.nama : "-"}.**` : `**${k.judul}: ${k.isi.replace(/\.+$/, "")}.**`, ...(g ? [penulis, isi] : [isi, penulis]), karya.length ? `**Karya lain di Maktabah**\n${karya.map(x => "- " + x).join("\n")}` : ""].filter(Boolean).join("\n\n"),
    status: "langsung", lanjut: [], lokal: 1, sumber: [{ sb: k.judul, jd: "Keterangan kitab di Maktabah", bab: "", ar: "", arti: "", latin: "", tr: k.isi || "", jn: k.fan, sumber: k.sumber || "", buka: ["maktabahKitab", { k: k.k }] }] }; };
export function tentangKitab(tanya) {
  const x = bersih(tanya); if (x.split(" ").length > 12) return null;
  const kode = temu(LN, x), kitab = kode && KITAB.find(z => z.k === kode), sebutKitab = /\b(kitab|matan|nazham|nadhom|syarah)\b/.test(x);
  if (kitab && TANYA_PENGARANG.test(x)) return jawab(kitab, true);
  const tokoh = SIAPA.test(x) && !/\b(nabi|rasul\w*)\b/.test(x) ? temu(LT, x) : null, p = tokoh && PENGARANG[tokoh];
  if (p) { const karya = KITAB.filter(z => z.pg === tokoh); if (karya.length) return { t: [`**${p.nama}${p.wafat ? `, wafat ${p.wafat}` : ""}.**`, `**Riwayat singkat**\n${p.asal ? `Tempat: ${p.asal}. ` : ""}${p.bio || ""}`, `**Karyanya di Maktabah**\n${karya.map(z => "- " + z.judul).join("\n")}`].join("\n\n"),
    status: "langsung", lanjut: [], lokal: 1, sumber: [{ sb: "Maktabah", jd: `Pengarang: ${p.nama}`, bab: "", ar: "", arti: "", latin: "", tr: p.bio || "", jn: karya[0].fan, sumber: "", buka: ["maktabahPengarang", { id: tokoh }] }] }; }
  if (kitab && (sebutKitab && TANYA_ISI.test(x) || new RegExp("^(apa itu |tentang |kitab )+" + LN.filter(n => n[1] === kode).map(n => n[0]).join("$|^(apa itu |tentang |kitab )+") + "$").test(x))) return jawab(kitab, false);
  if (SIAPA.test(x) && BUKAN_SINI.test(x) && x.split(" ").length <= 6) return { t: "Riwayat hidup tokoh ini belum ada di kitab yang tersedia di aplikasi. Yang sudah ada baru riwayat singkat para pengarang kitab di Maktabah. Untuk tokoh ini, silakan tanyakan kepada ustadz.", status: "tidak-ada", lanjut: [], sumber: [], lokal: 1 };
  return null;
}
