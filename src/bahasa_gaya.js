// Gaya Kamus Bahasa. Dipakai di dalam shadow root (src/bahasa_app.js), jadi tidak bercampur dengan gaya aplikasi.
export const GAYA = String.raw`*{box-sizing:border-box;margin:0;min-width:0}
#app{color-scheme:light;--tinta:#1B2A33;--sampul:#B6432D;--dasar:#FFFFFF;--teks:#1B2A33;--redup:#50646E;--grs:#D9DFE1;--sorot:#FFE08A;--tanda:#B6432D;--tbl:#1B2A33;--tblt:#FFFFFF;--kertas:#FFFFFF;--w0:#F1F3F3;--w1:#FFF3D3;--w2:#E2CD93;--w3:#BFE3EE;--w4:#7FB069;--w5:#D9A866;--w6:#1B2A33;--w7:#CDE8DF;--w8:#7CBFB4;--w9:#E8AE74;--w10:#CE8F54;--w11:#FFE4A0;--w12:#FFF6E0;--w13:#EBD3A0;--w14:#DD9276;--w15:#C4755A;--w16:#E4EFC4;--w17:#A9CC82;--w18:#DDB98C;--w19:#C39D6D;--w20:#D5DCF3;--w21:#C5CEEA;--w22:#C7B6A2;--w23:#AE9B85;--w24:#EFF2F2;--w25:#CBE7B8;--w26:#FBD3C6;background:var(--dasar);color:var(--teks);font:500 17px/1.4 "Baloo 2",system-ui,sans-serif;-webkit-text-size-adjust:100%;letter-spacing:normal;text-align:left}
#app.gelap{color-scheme:dark;--sampul:#7E2C1D;--dasar:#152026;--teks:#EDF2F3;--redup:#A9BBC2;--grs:#31424B;--sorot:#7A5712;--tanda:#F2A08C;--tbl:#F0AE2C;--tblt:#1B2A33;--kertas:#F6EFDC;--w0:#1E2C33;--w1:#22323A;--w2:#40545E;--w3:#2B4A5C;--w4:#3E6B45;--w5:#6A4E30;--w6:#fff;--w7:#5F918B;--w8:#447772;--w9:#A97749;--w10:#8B5F37;--w11:#A88B4C;--w12:#C9B78C;--w13:#B09C6C;--w14:#9C5C45;--w15:#814835;--w16:#7E9560;--w17:#5F7F48;--w18:#96754E;--w19:#7C5E3C;--w20:#6F7DA6;--w21:#64719A;--w22:#827263;--w23:#6B5C4F;--w24:#22323A;--w25:#3C6A3A;--w26:#7E2C1D}
button,input{font:inherit;color:inherit;border:0;background:none;padding:0;border-radius:0}button{cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent}
ul{list-style:none;padding:0}:focus-visible{outline:3px solid #F0AE2C;outline-offset:1px}[hidden]{display:none!important}
h2,h3{line-height:1.15;font-weight:800;letter-spacing:-.01em}mark{background:var(--sorot);color:inherit}
.ar{font:700 25px/1.55 "Noto Naskh Arabic";white-space:nowrap}.ik{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.gr{fill:none;stroke:var(--tinta);stroke-linecap:round;stroke-linejoin:round}svg{display:block}
#app{height:100%;display:flex;flex-direction:column}
/* sampul: selalu ada kotak cari */
header{background:var(--sampul);color:#fff;padding:calc(8px + env(safe-area-inset-top,0px)) 14px 16px;flex:none}
header h1{font-size:33px;line-height:1.02;font-weight:800;letter-spacing:-.02em}header .bh{font-size:17px;margin:2px 0 12px}
.atas{display:flex;align-items:center;min-height:44px}.atas button{display:flex;align-items:center;gap:4px;min-height:44px;padding-right:12px;margin-left:-6px}
.cr{display:flex;align-items:center;gap:10px;background:var(--kertas);color:#1B2A33;height:56px;padding-left:15px;border-radius:5px;flex:1}
.cr:focus-within{outline:3px solid #F0AE2C}.cr input{flex:1;height:56px;font-size:19px;outline:0}.cr input::placeholder{color:#566A74;opacity:1}.cr button{width:48px;height:48px;display:grid;place-items:center}
.dalam header{display:flex;align-items:center;gap:4px;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 8px 6px}.dalam header h1,.dalam header .bh,.dalam #ket{display:none}.dalam .atas button{width:44px;padding:0;margin:0;justify-content:center}.dalam .cr,.dalam .cr input{height:50px}
#kiri,#isi{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain}#kiri{display:none;position:relative}.kir #kiri{display:block}.kir #isi{display:none}
/* baris kamus: Indonesia, Inggris, Arab */
.brs{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,.95fr) minmax(0,.93fr);align-items:center;gap:0 10px;width:100%;min-height:54px;padding:3px 16px;border-bottom:1px solid var(--grs)}
.brs .id{font-weight:700;font-size:18px;line-height:1.2}.brs small{display:block;font-weight:500;font-size:14px;color:var(--redup)}.brs small .ar{font-size:17px}.brs .en{color:var(--redup);line-height:1.2}.brs .ar{text-align:right;white-space:normal;line-height:1.4}
.jdk,.cara,.ket{padding:14px 16px 6px;color:var(--redup);font-size:16px}.cara b{color:var(--teks)}
.kolom{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,.95fr) minmax(0,.93fr);gap:10px;padding:0 16px;border-bottom:2px solid var(--teks);position:sticky;top:0;background:var(--dasar);z-index:3}.kolom>:last-child{justify-content:flex-end}.kolom>*{min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--redup);font-size:16px}.kolom button[aria-pressed=true]{color:var(--teks);box-shadow:inset 0 -5px #F0AE2C}
.abjad{display:flex}.abjad ul{flex:1}.abjad nav{width:30px;position:sticky;top:46px;align-self:flex-start;height:calc(var(--tg,100vh) - 116px);display:flex;flex-direction:column;background:var(--w0)}.abjad nav button{flex:1;text-align:center;font-weight:700;font-size:13px;line-height:1;min-height:0}.abjad nav .ar{font-size:16px;line-height:1}
.abjad .brs{padding-right:12px}.kolom.abj{padding-right:42px}
.hrf{font-size:27px;font-weight:800;line-height:1;padding:16px 16px 0;color:var(--tanda)}.hrf .ar{font-size:30px;line-height:1.2}
.utama{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:2px 16px;width:100%;padding:16px;background:var(--w1);border-bottom:2px solid var(--teks)}
.gbr{display:grid;place-items:center}.utama .gbr{width:72px;height:92px}.gbr svg{width:100%;height:100%}.utama .tk{display:flex;flex-direction:column;grid-column:2}.utama>.tk:first-child{grid-column:1/3}
.utama .id{font-size:28px;font-weight:800;line-height:1.1}.utama .en{font-size:19px}.utama .lat{color:var(--redup)}.utama>.ar{font-size:44px;line-height:1.5}
.utama .ct{grid-column:1/4;border-top:1px solid var(--w2);margin-top:12px;padding-top:8px;display:flex;flex-direction:column}.utama .ct .ar{font-size:26px;text-align:right}
.kosong{padding:28px 16px}.kosong h2{font-size:23px;margin-bottom:6px;overflow-wrap:anywhere}.ok{font-weight:700;margin-top:18px}
.tbl{background:var(--tbl);color:var(--tblt);font-weight:700;font-size:18px;min-height:52px;padding:0 22px;border-radius:5px;margin-top:16px}.tbl.garis{background:none;color:var(--teks);border:2px solid currentColor}
.tautan{font-weight:700;min-height:44px;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px;white-space:nowrap}
/* halaman awal */
.brj{display:flex;justify-content:space-between;align-items:center;padding:8px 16px 0}.awal h2{font-size:21px}.semua{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:54px;padding:0 16px;font-weight:700;font-size:18px}
.kota{background:var(--w3);padding-top:20px}.kota h2{padding:0 16px}
.jln{display:grid;grid-template-columns:1fr 1fr;align-items:end;gap:10px;padding:14px 12px 0;background:linear-gradient(transparent calc(100% - 31px),var(--w4) 0)}
.jln.dua{background:linear-gradient(transparent calc(100% - 31px),var(--w5) 0)}.jln.dua,.jln{border-bottom:2.600px solid var(--tinta)}
.gdg{display:flex;flex-direction:column;align-items:center}.gdg svg{width:100%;max-width:172px;height:138px}.papan{background:#fff;color:var(--tinta);border:2.600px solid var(--tinta);padding:0 12px;display:flex;align-items:center;gap:10px;margin:-3px 0 9px;min-height:42px;position:relative}.papan b{font-size:18px}.papan .ar{font-size:23px;line-height:1.5}
.nyusul{padding:12px 16px 16px;font-size:16px;background:var(--w5);color:var(--w6)}
.lainnya{padding-top:20px}.lainnya h2{padding:0 16px 6px}.lainnya button{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:14px;width:100%;min-height:58px;padding:4px 16px;border-bottom:1px solid var(--grs);font-weight:700;font-size:18px}.lainnya .qr{grid-template-columns:76px 1fr auto}.lainnya .qr .gbr{height:62px}
.cat{padding:18px 16px 26px;font-size:15px;color:var(--redup)}
/* ruang */
.rgk{padding-top:12px}.rgk h2{font-size:27px;padding:0 16px;display:flex;align-items:center;gap:12px}.rgk h2 .ar{font-size:27px;line-height:1.4}
.tab{display:flex;flex-wrap:wrap;padding:0 16px;gap:0 20px;border-bottom:2px solid var(--teks)}.tab button{min-height:46px;font-weight:600;color:var(--redup)}.tab [aria-current=true]{color:var(--teks);box-shadow:inset 0 -5px #F0AE2C;font-weight:700}
.alat{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 16px}.pilih{display:flex}.pilih button{min-height:44px;padding:0 11px;border:2px solid var(--teks);margin-right:-2px;font-weight:600;font-size:16px}.pilih [aria-pressed=true]{background:var(--teks);color:var(--dasar)}
.adegan{position:relative;width:100%;aspect-ratio:390/540;overflow:hidden}.latar{position:absolute;inset:0;width:100%;height:100%}.dd{fill:var(--dd)}.dado{fill:var(--dado)}.lt{fill:var(--lantai)}.nat,.ubin{fill:none;stroke:var(--nat);stroke-width:1.600}.ubin{stroke:var(--ubin)}
.tulisan{position:absolute;left:15%;top:22%;color:#F4F7F2;pointer-events:none}.tulisan .ar{font-size:38px}
.nada-pondok{--dd:var(--w7);--dado:var(--w8);--lantai:var(--w9);--nat:var(--w10)}
.nada-rumah{--dd:var(--w11);--dado:var(--w12);--ubin:var(--w13);--lantai:var(--w14);--nat:var(--w15)}
.nada-sekolah{--dd:var(--w16);--dado:var(--w17);--lantai:var(--w18);--nat:var(--w19)}
.nada-kantor{--dd:var(--w20);--dado:var(--dd);--ubin:var(--w21);--lantai:var(--w22);--nat:var(--w23)}
.bd{position:absolute;pointer-events:none}.bd svg{width:100%}.bdk{position:absolute}.tunjuk{outline:4px dashed #B6432D;outline-offset:2px}
.lbl{position:absolute;transform:translate(-50%,-50%) rotate(-1.200deg);background:#fff;color:var(--tinta);border:2px solid var(--tinta);padding:0 8px;box-shadow:1.500px 2px 0 rgba(27,42,51,.35);line-height:1}
.lbl .ar{font-size:21px;line-height:1.52;display:block}.lbl .lt{font-weight:700;font-size:15.500px;line-height:1.7;display:block;white-space:nowrap}
.lbl.baru{animation:tempel .3s ease-out}@keyframes tempel{from{transform:translate(-50%,-90%) rotate(6deg) scale(1.3);opacity:0}}
.sisi{padding-bottom:26px}.sisi h3{padding:12px 16px 4px;font-size:20px}.sisi .tbl{margin-left:16px}
/* kata */
.pentas{position:relative;background:linear-gradient(var(--dd) 0 calc(100% - 46px),var(--tinta) 0 calc(100% - 43.500px),var(--lantai) 0);height:264px;display:flex;align-items:center;justify-content:center;gap:20px;padding:20px 16px 24px}
.bsr{height:100%;aspect-ratio:var(--r);max-width:46%;display:grid;align-items:end}.bsr svg{width:100%;max-height:220px}
.lb{background:#fff;color:var(--tinta);border:2.600px solid var(--tinta);box-shadow:3px 4px 0 rgba(27,42,51,.3);padding:0 18px 9px;text-align:center;transform:rotate(-1.200deg);display:inline-block}.lb .ar{display:block;font-size:52px;line-height:1.6}.lb .lat{font-size:18px;line-height:1.1;display:block}.lb.sendiri .ar{font-size:72px}.lb.sendiri{padding-inline:28px}
.tali{position:relative;display:flex;justify-content:center;gap:22px;width:100%;padding-top:22px}.tali::before{content:"";position:absolute;left:-16px;right:-16px;top:12px;border-top:2.600px solid var(--tinta)}
.jpt{display:flex;flex-direction:column;align-items:center;position:relative}.jpt::before{content:"";position:absolute;top:-19px;width:9px;height:26px;background:#D08F4A;border:2px solid var(--tinta);z-index:1}.jpt em{order:2;font-style:normal;font-weight:700;margin-top:10px;color:var(--tinta);font-size:16px}.tali .lb{padding:4px 12px 8px}.tali .lb .ar{font-size:38px}.tiga{gap:10px}.tiga .lb{padding-inline:7px}.tiga .lb .ar{font-size:32px}.tiga .lat{font-size:15.500px}
.badan{padding:16px 0 20px}.badan>h2{font-size:38px;padding:0 16px;letter-spacing:-.02em}.ing{padding:0 16px 14px;font-size:22px}.ing span{display:block;font-size:16px;color:var(--redup)}.pk{margin-top:-4px;padding:0 16px 14px;font-size:17px}.pk .ar{font-size:21px}
.klm{padding:12px 16px 14px;border-top:1px solid var(--grs)}.klm .ar{display:block;text-align:right;font-size:29px;line-height:1.7;white-space:normal}.redup{color:var(--redup)}
details{border-top:1px solid var(--grs)}summary{list-style:none;display:flex;justify-content:space-between;align-items:center;min-height:54px;padding:0 16px;font-weight:700;font-size:18px;cursor:pointer}summary::-webkit-details-marker{display:none}details[open]>summary .ik{transform:rotate(90deg)}
details>div{padding:0 16px 14px}details .kms{margin:0 -16px}.dua{display:flex;justify-content:space-between;align-items:center}.dua small{display:block;color:var(--redup);font-size:15px}.dua .ar{font-size:30px}.sub{font-weight:700;margin-top:10px}
.ayat{font:400 25px/2.1 "LPMQ";letter-spacing:0;display:block;text-align:right}.blok{display:block;text-align:right}.blok .ar{font-size:29px}
.badan h3{padding:18px 16px 10px;font-size:20px;border-top:1px solid var(--grs)}.tet{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));background:linear-gradient(var(--dd) 0 96px,var(--tinta) 0 98.500px,transparent 0)}.tet button{display:flex;flex-direction:column;align-items:center;text-align:center;min-height:44px;line-height:1.2;font-size:16px}.tet .gbr{height:96px;width:100%;padding:12px 8px 0;align-items:end}.tet svg{max-height:84px}.tet .ar{font-size:21px;margin-top:6px;white-space:normal;line-height:1.4}
.sblh{display:flex;justify-content:space-between;margin-top:18px;border-top:2px solid var(--teks);padding:0 10px}.sblh button{display:flex;align-items:center;gap:6px;min-height:52px;font-weight:700}
/* latihan */
.uji{min-height:100%;background:linear-gradient(var(--dasar) 50%,var(--lantai) 0);display:flex;flex-direction:column}.tanya{display:grid;grid-template-columns:1fr auto;align-items:center;padding:10px 20px 12px 16px;gap:0 12px;font-weight:600;font-size:18px;line-height:1.25}.tanya .lb{grid-row:1/3;grid-column:2;padding:0 18px 2px}.tanya .lb .ar{font-size:38px}.hit{color:var(--redup);font-size:16px;font-weight:500}
.balas{position:sticky;bottom:0;background:var(--w24);min-height:72px;padding:9px 16px calc(9px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:2.600px solid var(--tinta);line-height:1.3;margin-top:auto}.balas .tbl{margin:0;flex:none}.balas .ar{font-size:22px;line-height:1.4}
.balas.betul{background:var(--w25)}.balas.bukan{background:var(--w26)}
.plh{background:none}.uji .tanya{background:var(--dasar)}.plh .tanya{display:flex;flex-direction:column;text-align:center;padding:26px 16px;gap:14px}.plh .tanya .lb{padding:0 28px 10px}.plh .tanya .lb .ar{font-size:66px}.ops{display:grid;gap:10px;padding:0 16px 24px}.ops button{min-height:62px;border:2px solid var(--teks);padding:6px 16px;font-weight:700;font-size:20px;display:flex;justify-content:space-between;align-items:center;border-radius:5px}.ops small{font-weight:500;color:var(--redup);font-size:17px}.ops .betul{background:var(--w25)}.ops .bukan{background:var(--w26);text-decoration:line-through}
.habis{padding:24px 0}.habis h2,.habis>p{padding:0 16px}.habis h2{font-size:29px}.habis p{margin:6px 0 14px}.habis .tbl{margin-left:16px}
@media(max-width:359px){.pilih button{padding:0 8px}}
#app:not(.lebar) .adegan{max-width:460px;margin:auto}
/* PC pondok: kamus di kiri tetap terbuka, tempat dan kata di kanan */
#app.lebar{display:grid;grid-template:auto minmax(0,1fr)/392px minmax(0,1fr)}#app.lebar header,#app.lebar.dalam header{display:block;padding:10px 16px 18px}#app.lebar.dalam header h1,#app.lebar.dalam header .bh{display:block}#app.lebar.dalam #ket{display:inline}#app.lebar.dalam .atas button{width:auto;justify-content:flex-start;margin-left:-6px}#app.lebar.dalam .cr,#app.lebar.dalam .cr input{height:54px}#app.lebar #kiri{display:block!important;border-right:2.600px solid var(--tinta)}#app.lebar #isi{display:block!important;grid-row:1/3;grid-column:2}#app.lebar .akhir{display:none}#app.lebar .abjad nav{height:calc(var(--tg,100vh) - 240px)}#app.lebar .awal .kota{padding-top:30px}#app.lebar .awal h2,#app.lebar .kota h2{font-size:27px}#app.lebar .jln{padding-inline:7%}#app.lebar .gdg svg{height:200px;max-width:250px}#app.lebar .rgi{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(280px,1fr);align-items:start}#app.lebar .rgi .adegan{width:min(100%,calc((var(--tg,100vh) - 152px)*.722));justify-self:center}#app.lebar .rgi.polos{grid-template-columns:minmax(0,640px)}#app.lebar .kt{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);min-height:100%}#app.lebar .pentas{height:auto;min-height:100%;flex-direction:column;padding:40px 24px 90px;background:linear-gradient(var(--dd) 0 calc(100% - 130px),var(--tinta) 0 calc(100% - 127.500px),var(--lantai) 0);justify-content:flex-end}#app.lebar .bsr{height:auto;width:min(230px,calc(330px*var(--r)));max-width:80%}#app.lebar .bsr svg{max-height:330px}#app.lebar .pentas .lb:not(.tali .lb){order:-1}#app.lebar .tali{margin-bottom:auto;margin-top:60px;zoom:1.3}#app.lebar .sendiri{margin-bottom:auto;margin-top:80px}#app.lebar .badan{padding-top:26px}#app.lebar .uji .adegan{width:min(100%,calc((var(--tg,100vh) - 164px)*.722));margin:0 auto}#app.lebar .uji{background:var(--dasar)}#app.lebar .plh,#app.lebar .habis{max-width:560px;margin:auto}#app.lebar .uji .tanya{max-width:560px;width:100%;margin:0 auto}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}

/* kata yang tidak muat dengan huruf besar */
.lb.pjg .ar{font-size:32px}.lb.pjg.sendiri .ar{font-size:44px}.lb.pjg .lat{font-size:16px}
.tiga .lb.pjg{padding-inline:5px}.tiga .lb.pjg .ar{font-size:25px}.tiga .lb.pjg .lat{font-size:13.5px}
.lainnya .klp{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));border-top:1px solid var(--grs)}.lainnya .klp button{display:block;min-height:64px;padding:8px 16px;line-height:1.2}.lainnya .klp small{display:block;font-weight:500;font-size:15px;color:var(--redup);margin-top:2px}
.rak{padding-top:14px}.rak .tet{margin-bottom:14px}.cek{padding:14px 16px 0;font-size:15px;color:var(--redup)}
#app.lebar .pentas{position:sticky;top:0;align-self:start;height:var(--tg,100vh);min-height:0}
#isi{padding-bottom:env(safe-area-inset-bottom,0px)}#app.lebar .rgi.polos .rak{padding-inline:16px}
`;
