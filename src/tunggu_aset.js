// v5.96: pembungkus layar yang butuh data besar (latar rapor, kop surat): tunggu data siap, baru tampilkan layar.
import { html, SubHeader, Btn } from "./ui.js";
import { useAset } from "./aset_luar.js";
export function TungguAset({ n, judul, Isi, p }) {
  const A = useAset(n);
  if (A && !A.galat) return html`<${Isi} ...${p} />`;
  return html`<${SubHeader} title=${judul} /><div class="wrap">${A && A.galat
    ? html`<div class="empty"><p>${A.galat.message}</p><${Btn} kind="outline" onClick=${A.ulang}>Coba lagi</${Btn}></div>`
    : html`<div class="aset-kerangka" aria-busy="true" aria-label="Memuat"></div>`}</div>`;
}
