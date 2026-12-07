// v6.21 Pasang aplikasi ke layar utama dari dalam aplikasi (Chrome Android/tablet & PC).
// Di Chrome, menu ⋮ menamai pilihannya "Instal aplikasi" (bukan "Tambahkan ke layar utama"), dan pada sebagian
// tablet tidak muncul — maka aplikasi menangkap tawaran pasang dari browser (beforeinstallprompt) dan menampilkan tombolnya sendiri.
import { useState } from "preact/hooks";
import { html, useApp, Icon } from "./ui.js";
import { segarkanTampilan, toast } from "./store.js";

let _tawar = null, _terpasang = false;
const LS = "mq:pasang-tutup";
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); _tawar = e; segarkanTampilan(); });
  window.addEventListener("appinstalled", () => { _tawar = null; _terpasang = true; segarkanTampilan(); });
}
export const sudahDiLayarUtama = () => { try { return _terpasang || matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true; } catch (e) { return false; } };
export const bisaPasang = () => !!_tawar && !sudahDiLayarUtama();
export async function pasang() {
  if (!_tawar) { toast("Buka menu ⋮ di Chrome → Instal aplikasi (atau Tambahkan ke layar utama).", "info"); return false; }
  const e = _tawar; _tawar = null;
  try { await e.prompt(); const r = await e.userChoice; if (r && r.outcome === "accepted") { toast("Aplikasi dipasang di layar utama"); return true; } }
  catch (x) { }
  segarkanTampilan(); return false;
}
export function KartuPasang() {
  useApp(); const [tutup, setTutup] = useState(() => { try { return Number(localStorage.getItem(LS) || 0) > Date.now(); } catch (e) { return false; } });
  if (tutup || !bisaPasang()) return null;
  const sembunyi = e => { e.stopPropagation(); try { localStorage.setItem(LS, String(Date.now() + 14 * 864e5)); } catch (x) { } setTutup(true); };
  return html`<div class="ajak-notif ajak-pasang" role="button" tabIndex="0" onClick=${() => pasang()}>
    <span class="an-ic"><${Icon} n="download" s=${21} /></span>
    <span class="an-t"><b>Pasang MuawanahQu di layar utama</b><small>Sekali ketuk. Terbuka layar penuh seperti aplikasi biasa, lebih cepat, dan notifikasi lebih lancar.</small></span>
    <button type="button" class="an-x" aria-label="Nanti saja" onClick=${sembunyi}><${Icon} n="x" s=${16} /></button></div>`;
}
