// v8.70 Huruf pembaca kitab ikut aplikasi (dulu dari Google Fonts). Huruf yang selesai diunduh setelah halaman tampil membuat
// semua baris berganti ukuran = layar "goyang", dan tanpa internet huruf naskh tidak ada. Kini berkasnya di hosting sendiri
// (aset_huruf/, SIL OFL), tersimpan di HP lewat service worker, dan halaman kitab baru digambar setelah hurufnya siap.
import { useState, useEffect } from "preact/hooks";
import { pasangHuruf } from "./quran.js";

const V = "1"; // naikkan bila berkas di aset_huruf/ diganti (sama dengan HURUFV di build.py)
const KEL = { naskh: ["Noto Naskh Arabic", "naskh"], amiri: ["Amiri", "amiri"], lpmq: ["LPMQ", ""], doa: ["Amiri", "amiri"] }; // doa: doa dan dzikir, cukup tebal biasa
export function pasangHurufKitab() {
  pasangHuruf();
  if (document.getElementById("mq-huruf-kitab")) return;
  const st = document.createElement("style"); st.id = "mq-huruf-kitab";
  st.textContent = [KEL.naskh, KEL.amiri].map(([nama, f]) => [400, 700].map(w => `@font-face{font-family:"${nama}";font-weight:${w};src:url("huruf/${f}-${w}.woff2?v=${V}") format("woff2");font-display:swap;unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200E,U+2010-2011,U+204F,U+2E41}`).join("")).join("");
  document.head.appendChild(st);
}
const _siap = {}, _janji = {};
export function siapkanHurufKitab(id = "naskh") {
  pasangHurufKitab();
  if (_janji[id]) return _janji[id];
  const nama = (KEL[id] || KEL.naskh)[0], bobot = id === "lpmq" || id === "doa" ? [400] : [400, 700];
  if (!document.fonts || !document.fonts.load) { _siap[id] = true; return Promise.resolve(true); }
  _janji[id] = Promise.all(bobot.map(w => document.fonts.load(`${w} 18px "${nama}"`, "بسم الله"))).then(r => { _siap[id] = r.every(x => x.length > 0); if (!_siap[id]) delete _janji[id]; return _siap[id]; }, () => { delete _janji[id]; return false; });
  return _janji[id];
}
// "tunggu" → belum boleh menggambar; "siap" → huruf pilihan; "cadangan" → pakai huruf Kemenag (tetap sampai kitab dibuka lagi)
export function useHurufKitab(id) {
  const [st, setSt] = useState(() => (_siap[id] ? id + ":siap" : ""));
  useEffect(() => {
    if (_siap[id]) { setSt(id + ":siap"); return; }
    let hidup = true; const ubah = v => { if (hidup) { hidup = false; setSt(id + ":" + v); } };
    const t = setTimeout(() => ubah("cadangan"), 1500);
    siapkanHurufKitab(id).then(ok => ubah(ok ? "siap" : "cadangan"));
    return () => { hidup = false; clearTimeout(t); };
  }, [id]);
  return _siap[id] && !st ? "siap" : st.startsWith(id + ":") ? st.slice(id.length + 1) : "tunggu";
}
