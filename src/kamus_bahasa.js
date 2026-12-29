// Menu Kamus Bahasa (Indonesia, Arab, Inggris). Isinya di paket "bahasa" (src/bahasa_*.js); berkas ini hanya memasang dan
// menyambungkan tombol kembali HP: selama ada layar dalam yang terbuka, kembali menutupnya dulu, baru keluar dari menu.
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, Kerangka, SubHeader, TahanKembali } from "./ui.js";
import { muatPaket } from "./paket.js";
import { pasangHurufKitab } from "./huruf_kitab.js";

function siapkanGaya() {
  pasangHurufKitab(); if (document.getElementById("mq-kmb")) return;
  const st = document.createElement("style"); st.id = "mq-kmb";
  st.textContent = `@font-face{font-family:"Baloo 2";font-weight:400 800;src:url("huruf/baloo2-latin.woff2?v=1") format("woff2");font-display:swap}
.kmb{position:fixed;inset:0;z-index:25;background:#fff}html[data-tema=gelap] .kmb{background:#152026}html.kmb-buka body:before{background:#B6432D}html.kmb-buka[data-tema=gelap] body:before{background:#7E2C1D}
@media (min-width:1024px) and (hover:hover) and (pointer:fine){.kmb{left:272px}}`;
  document.head.appendChild(st);
}
export function KamusBahasa() {
  const wadah = useRef(null), kamus = useRef(null), [st, setSt] = useState("muat"), [dalam, setDalam] = useState(false), [ke, setKe] = useState(0), [ulang, setUlang] = useState(0);
  useEffect(() => { siapkanGaya(); let hidup = true; setSt("muat");
    muatPaket("bahasa").then(p => { if (!hidup || !wadah.current) return; kamus.current = p.pasangKamus(wadah.current, { keluar: () => nav.back(), dalam: setDalam }); setSt("siap"); }, () => { if (hidup) setSt("gagal"); });
    return () => { hidup = false; if (kamus.current) { kamus.current.lepas(); kamus.current = null; } }; }, [ulang]);
  useEffect(() => { if (st !== "siap") return; const h = document.documentElement, m = document.querySelector('meta[name="theme-color"]'), lama = m && m.content; h.classList.add("kmb-buka"); if (m) m.content = h.dataset.tema === "gelap" ? "#7E2C1D" : "#B6432D";
    return () => { h.classList.remove("kmb-buka"); if (m) m.content = lama; }; }, [st]);
  return html`${st === "siap" ? null : html`<${SubHeader} title="Kamus Bahasa" /><div class="wrap">${st === "muat" ? html`<${Kerangka} n=${5} />` : html`<div class="note red">Kamus belum bisa dimuat. Periksa internet lalu coba lagi.</div><button type="button" class="btn primary full" onClick=${() => setUlang(x => x + 1)}>Coba lagi</button>`}</div>`}
    <div class="kmb" ref=${wadah} data-tanpa-tarik hidden=${st !== "siap"}></div>
    ${dalam ? html`<${TahanKembali} key=${ke} onBack=${() => { setKe(x => x + 1); if (kamus.current) kamus.current.balik(); }} />` : null}`;
}
