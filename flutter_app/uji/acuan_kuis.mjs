// Membuat test/acuan_kuis.json dari fungsi kuis web yang asli (dijalankan sekali saat kuis web berubah, bukan di CI).
import fs from "node:fs";
import { register } from "node:module";
globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
globalThis.window = globalThis; const P = new Proxy(function () { }, { get: (o, k) => (k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : P), apply: () => P, construct: () => P, set: () => true, has: () => true });
globalThis.document = P; globalThis.matchMedia = () => ({ matches: false }); globalThis.addEventListener = globalThis.dispatchEvent = () => { }; globalThis.location = { protocol: "https:", hostname: "x", origin: "x" };
for (const k of ["ADEGANV", "ASETV", "BUILD", "MUKA", "PAKET", "SUARAV"]) globalThis[`__${k}__`] = "1";
register("data:text/javascript," + encodeURIComponent(`const K="data:text/javascript,"+encodeURIComponent("export const useState=()=>[],useEffect=()=>{},useRef=()=>({}),useMemo=()=>{},useCallback=()=>{},useLayoutEffect=()=>{},createContext=()=>({}),useContext=()=>{},h=()=>{},render=()=>{},Fragment=0,Component=class{},createPortal=()=>{},options={},memo=x=>x,useReducer=()=>[],createElement=()=>{},cloneElement=()=>{},toChildArray=()=>[]; export default function f(){return null}");
export async function resolve(s,k,l){ if(/^(preact|htm)/.test(s)) return {url:K,shortCircuit:true}; return l(s,k); }`));
const muat = f => import(new URL(`../../src/${f}.js`, import.meta.url).href);
const { susunSoal, TEMA } = await muat("kuis_level"), { soalSeru } = await muat("seru_soal"), H = (await muat("harian_data")).HARIAN;
H.kuis = (await muat("kuis_soal")).KUIS; { const { SOAL, PASANG, KB, BANK_KUIS } = await muat("kuis_bank"); H.bank = { soal: SOAL, pasang: PASANG, kitab: KB, tema: BANK_KUIS }; }
const rp = x => !x ? "" : x.gb ? "gb:" + x.gb : x.bg ? "bg:" + x.bg.join() : x.hit ? "hit:" + x.hit.join() : x.campur ? "campur:" + x.campur.join() : x.pola ? "pola:" + x.pola.map(y => y.join()).join(";") : "";
const op = o => [o.t || "", o.ar || "", o.ark || "", ...(rp(o) ? [rp(o)] : [])].join("~");
const cap = q => [q.k, q.kunci, q.t, q.ar || "", q.lt || "", q.kutip || "", q.j || "", q.s || "", q.k === "p" ? q.benar : q.k === "b" ? (q.y ? 1 : 0) : 0, (q.opsi || []).map(op).join("|"), q.k === "u" ? q.o.join("|") : "", q.k === "m" ? q.o.map(x => x.join("=")).join("|") : "", (q.tampil || []).join("|"), (q.kanan || []).join("|"), rp(q.gb)].join("#");
const sidik = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const level = [], contoh = {};
for (const t of TEMA) for (let l = 1; l <= 5; l++) for (const b of [7, 20261228, 1234567890]) { const c = susunSoal(H, t.id, l, b, "anak").map(cap); level.push([t.id, l, b, ...c.map(sidik)]); if (b === 7) contoh[t.id + l] = c; }
for (const g of ["anak", "remaja", "dewasa"]) level.push(["campur", 0, 5, g, ...susunSoal(H, "campur", 0, 5, g).map(cap).map(sidik)]);
const seru = ["anak", "remaja", "dewasa"].flatMap(m => [1, 3, 5].map(t => [m, t, ...soalSeru(H, m, t, 12, 77 + t).map(q => sidik([q.t, q.kutip || "", q.opsi.join("|"), q.benar, q.j, q.s, q.kunci, q.tema].join("#")))]));
fs.writeFileSync(new URL("../test/acuan_kuis.json", import.meta.url), JSON.stringify({ level, contoh, seru }));
console.log(level.length, seru.length); process.exit();
