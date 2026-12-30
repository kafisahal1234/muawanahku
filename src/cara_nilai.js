// v25.3 halaman "Cara nilai dihitung" (permintaan pengguna 31 Des 2026: supaya orang tua, guru, dan musyrif tidak bingung). Isinya di src/aturan_nilai.js.
// Dibuka dari tombol "?" (LAYAR_CARA di bantuan_layar.js), dari rincian nilai, dari Yang baru, dan dari Bantuan. Yang tampil lebih dulu bagian sesuai peran akun.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader } from "./ui.js";
import { me } from "./common.js";
import * as A from "./aturan_nilai.js";

const Butir = ({ x: [j, l, c] }) => html`<section class="cn-b"><h3>${j}</h3>${l.map(t => html`<p key=${t}>${t}</p>`)}${c ? html`<p class="cn-c"><b>Contoh</b>${c}</p>` : null}</section>`;
export function CaraNilai() {
  useApp(); const u = nav.user, wali = u.kind === "wali", punya = A.bagianUntuk(u, wali ? null : (me() || {}).roles), lain = wali ? [] : Object.keys(A.BAGIAN).filter(k => !punya.includes(k)), [buka, setBuka] = useState("");
  const Bagian = ({ k }) => { const b = A.BAGIAN[k](); return html`<div class="cn-k">${wali ? null : html`<h2>${b.t}</h2>`}${b.l.map(x => html`<${Butir} x=${x} key=${x[0]} />`)}</div>`; };
  return html`<${SubHeader} title="Cara nilai dihitung" sub=${wali ? "Penjelasan singkat untuk orang tua" : "Kehadiran, Mutaba'ah, dan nilai mapel"} /><div class="wrap cn">
    <div class="cn-k">${A.pembuka(wali).map(t => html`<p class="cn-p" key=${t}>${t}</p>`)}
      <ul class="rcn-l">${A.daftarNilai().map(([t, v, w]) => html`<li key=${t}><i class=${w}></i><span>${t}</span><b class=${/^\d/.test(v) ? "" : "cn-t"}>${v}</b></li>`)}</ul><${Butir} x=${A.umum(wali)} /></div>
    ${punya.map(k => html`<${Bagian} k=${k} key=${k} />`)}
    ${lain.length ? html`<h2 class="cn-l">Bagian lain</h2>${lain.map(k => html`<div key=${k}><button type="button" class="cn-o" aria-expanded=${buka === k} onClick=${() => setBuka(buka === k ? "" : k)}><b>${A.BAGIAN[k]().t}</b><${Icon} n=${buka === k ? "up" : "down"} s=${18} /></button>${buka === k ? html`<${Bagian} k=${k} />` : null}</div>`)}` : null}
    <p class="cn-e">${A.penutup(wali)}</p></div>`;
}
