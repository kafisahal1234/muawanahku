// Gaya permainan bergerak; ditulis di sini (bukan di polish.css) supaya ikut terbawa ke aplikasi HP.
export const GAYA = `
.sr{position:absolute;inset:0;overflow:hidden;background:#BFE3F2;color:#123;font-family:"Plus Jakarta Sans",system-ui,sans-serif;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:none}
.sr-kv{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
.sr button{font:inherit;border:0;cursor:pointer;color:inherit}
.sr-atas{position:absolute;left:0;right:0;top:0;padding:calc(10px + env(safe-area-inset-top)) 12px 0;display:flex;align-items:center;gap:10px;pointer-events:none}
.sr-x{pointer-events:auto;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.92)!important;color:#1B3B36!important;display:grid;place-items:center;flex:none;padding:0}
.sr-skor{font-weight:900;font-size:26px;line-height:1;color:#fff;text-shadow:0 2px 0 rgba(10,45,40,.55),0 0 10px rgba(10,45,40,.35);font-variant-numeric:tabular-nums}
.sr-sisi{margin-left:auto;font-weight:800;font-size:15px;color:#fff;text-shadow:0 1px 0 rgba(10,45,40,.6),0 0 8px rgba(10,45,40,.4)}
.sr-soal{position:absolute;left:10px;right:10px;top:calc(62px + env(safe-area-inset-top));max-width:620px;margin:0 auto;background:#fff;border-radius:20px;padding:12px 12px 12px;box-shadow:0 6px 0 rgba(12,50,44,.16);pointer-events:none}
.sr-soal[hidden]{display:none}
.sr-soal p{margin:0;text-align:center;font-weight:800;font-size:18px;line-height:1.3;color:#14302B;text-wrap:balance}
.sr-soal p.pj{font-size:16px}
.sr blockquote{margin:5px 0 0;text-align:center;font-size:15px;line-height:1.38;color:#2C4A45;font-weight:600}
.sr-opsi{display:grid;gap:7px;margin-top:10px;grid-template-columns:repeat(3,1fr)}
.sr-opsi.n2{grid-template-columns:repeat(2,1fr)}
.sr-opsi button{pointer-events:auto;min-height:48px;padding:6px 6px;border-radius:13px;background:#E6F1EE;color:#14302B;font-weight:800;font-size:15px;line-height:1.18;overflow-wrap:anywhere}
.sr-opsi button.pj{font-size:13px}
.sr-opsi button.kini{background:#FFD45C}
.sr-opsi button.ok{background:#2E9E5B;color:#fff}
.sr-opsi button.no{background:#D6453B;color:#fff}
.sr-kabar{position:absolute;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));width:max-content;max-width:min(92%,540px);transform:translate(-50%,20px);opacity:0;transition:transform .22s,opacity .22s;background:#14302B;color:#fff;padding:12px 17px;border-radius:16px;font-weight:700;font-size:15px;line-height:1.38;text-align:center;pointer-events:none;box-sizing:border-box}
.sr-kabar.on{opacity:1;transform:translate(-50%,0)}
.sr-kabar.ok{background:#1F7F49}.sr-kabar.no{background:#8F2F28}
.sr-lembar{position:absolute;inset:0;display:grid;place-items:center;background:rgba(9,38,34,.52);padding:18px;z-index:3}
.sr-lembar.awal{background:rgba(9,38,34,.28);place-items:end center;padding-bottom:calc(34px + env(safe-area-inset-bottom))}
.sr-kartu{background:#fff;color:#14302B;border-radius:26px;padding:22px 20px 20px;width:min(100%,460px);max-height:100%;overflow:auto;box-sizing:border-box;touch-action:pan-y;animation:sr-muncul .26s cubic-bezier(.2,1.2,.4,1)}
.sr-kartu.kecil{width:min(100%,370px);text-align:center}
.sr-kartu small{display:block;font-weight:800;font-size:14px;color:#1F7A62;margin-bottom:6px}
.sr-kartu h2{margin:0;font-size:22px;line-height:1.25;font-weight:900;color:#14302B}
.sr-kartu.kecil h2{font-size:27px}
.sr-kartu blockquote{text-align:left;margin:9px 0 0}
.sr-kartu ul{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:5px;font-weight:600;font-size:16px;line-height:1.4;color:#35534D}
.sr-rekor{margin:12px 0 0;font-weight:800;color:#8A5B06}
.sr-daftar{display:grid;gap:9px;margin-top:16px}
.sr-daftar button{min-height:54px;padding:10px 15px;border-radius:16px;background:#E6F1EE;font-weight:800;font-size:16px;text-align:left;line-height:1.3;color:#14302B}
.sr-daftar button.ok{background:#2E9E5B;color:#fff}.sr-daftar button.no{background:#D6453B;color:#fff}
.sr-j{margin:13px 0 0;font-size:15px;line-height:1.5;color:#35534D}
.sr .sr-go{display:block;width:100%;min-height:56px;margin-top:17px;border-radius:18px;background:#FFC931;color:#3A2A00;font-weight:900;font-size:19px}
.sr .sr-dua{display:block;width:100%;min-height:48px;margin-top:8px;border-radius:16px;background:transparent;font-weight:800;font-size:16px;color:#35534D}
.sr button:focus-visible{outline:3px solid #14302B;outline-offset:2px}
.sr .sr-alat{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;bottom:calc(16px + env(safe-area-inset-bottom));min-height:50px;padding:8px 16px;border-radius:25px;background:#fff;font-weight:800;font-size:15px;color:#14302B;box-shadow:0 4px 0 rgba(12,50,44,.2)}
.sr .sr-alat[disabled]{opacity:.45}
@keyframes sr-muncul{from{transform:scale(.9);opacity:0}}
@media (prefers-reduced-motion:reduce){.sr-kartu{animation:none}.sr-kabar{transition:none}}
@media (min-width:720px){.sr-soal p{font-size:21px}.sr-opsi button{font-size:17px;min-height:54px}.sr-opsi button.pj{font-size:15px}}
`;
