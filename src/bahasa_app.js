// Kamus Bahasa: layar di dalam layar (kotak cari, daftar A sampai Z, ruang bergambar, kata, latihan). Dipasang src/kamus_bahasa.js.
// Digambar di shadow root supaya gayanya tidak bercampur dengan gaya aplikasi, dan sebaliknya.
import { KATA, K, TEMPAT, ALIH, KUMPUL, isiRuang, asal, adaArab, cari } from "./bahasa_kata.js";
import { BENDA, LATAR } from "./bahasa_gambar.js";
import { GAYA } from "./bahasa_gaya.js";

const KUNCI="mq:kmb-buka",baca=()=>{try{return JSON.parse(localStorage.getItem(KUNCI)||"[]").filter(k=>K[k]);}catch(e){return [];}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const garis=(d,k='')=>`<svg viewBox="0 0 24 24" class="ik ${k}" aria-hidden="true"><path d="${d}"/></svg>`;
const I={balik:garis('M15 4l-8 8 8 8'),maju:garis('M9 4l8 8-8 8'),cari:garis('M4 10.500a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0M15.500 15.500L21 21'),tutup:garis('M5 5l14 14M19 5L5 19')};
const ar=(t,c='')=>`<span class="ar ${c}" dir="rtl" lang="ar">${t}</span>`;
const bentuk=s=>s.map(([d,f,w])=>(f?`<path d="${d}" fill="#fff"/><path d="${d}" fill="${f}" transform="translate(1.4 1.6)"/>`:'')+(w?`<path d="${d}" class="gr" stroke-width="${w}"/>`:'')).join('');
const gambar=k=>{const [w,h,s]=BENDA[k];return `<svg viewBox="-3 -3 ${w+6} ${h+6}" aria-hidden="true">${bentuk(s)}</svg>`;};
function tanda(t,q){q=(q||'').trim().toLowerCase();const i=q?t.toLowerCase().indexOf(q):-1;return i<0?esc(t):esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+q.length))+'</mark>'+esc(t.slice(i+q.length));}

const JNS={benda:'benda',kerja:'kata kerja',sifat:'kata sifat',angka:'angka',waktu:'keterangan waktu',tanya:'kata tanya',ungkapan:'ungkapan',ganti:'kata ganti',hubung:'kata penghubung'};
const urutId=[...KATA].sort((a,b)=>a.id.localeCompare(b.id));

export function pasangKamus(host,{keluar,dalam}){
const akar=host.shadowRoot||host.attachShadow({mode:"open"});
akar.innerHTML=`<style>${GAYA}</style><div id="app"><header><div class="atas"><button id="balik" data-a="balik">${I.balik}<span id="ket">MuawanahQu</span></button></div><h1>Kamus Bahasa</h1><p class="bh">Indonesia, Arab, Inggris</p>
<label class="cr">${I.cari}<input id="q" type="text" placeholder="Cari kata apa saja" aria-label="Cari kata" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button id="hapus" data-a="hapus" aria-label="Hapus tulisan" hidden>${I.tutup}</button></label></header>
<section id="kiri" aria-label="Daftar kata"></section><main id="isi"></main></div>`;
const $=(s,e=akar)=>e.querySelector(s),$$=(s,e=akar)=>[...e.querySelectorAll(s)];
const S={q:'',kiri:false,v:'awal',t:'pondok',r:'kamar',k:null,bhs:'ar',daftar:false,L:null,jejak:[],kumpul:null,urut:'id'};
/* kata yang dibuka tercatat sendiri di HP ini; dipakai di "Terakhir dibuka" dan latihan */
const dibuka=baca();
const catat=k=>{const i=dibuka.indexOf(k);if(i>=0)dibuka.splice(i,1);dibuka.unshift(k);dibuka.length=Math.min(dibuka.length,30);try{localStorage.setItem(KUNCI,JSON.stringify(dibuka));}catch(e){}};
const isi=$('#isi'),kiri=$('#kiri'),app=$('#app'),kotak=$('#q'),lebar=()=>app.classList.contains('lebar');
/* satu baris kamus: dipakai di hasil, daftar, ruang, dan halaman awal */
function baris(w,o={}){
  const ket=o.alias?`<small>juga ${tanda(o.alias,S.q)}</small>`:o.lewat==='ar'&&!adaArab(S.q)?`<small>${tanda(w.lat,S.q)}</small>`:o.lewat==='bentuk'?`<small>dari ${ar(w.jm||w.ub||w.pr)}</small>`:'';
  return `<li><button class="brs" data-a="kata" data-k="${w.k}"><span class="id">${tanda(w.id,S.q)}${ket}</span><span class="en">${tanda(w.en,S.q)}</span>${ar(w.ar)}</button></li>`;}
const kepalaKolom=(aktif)=>`<div class="kolom${aktif?' abj':''}" role="group" aria-label="Urutkan menurut bahasa">${[['id','Indonesia'],['en','Inggris'],['ar','Arab']].map(([u,n])=>aktif?`<button data-a="urut" data-u="${u}" aria-pressed="${S.urut===u}">${n}</button>`:`<span>${n}</span>`).join('')}</div>`;

/* ---------- kiri: hasil pencarian atau daftar A sampai Z ---------- */
function gbrKiri(){
  const q=S.q.trim();
  if(q){const h=cari(q);
    if(!h.isi.length){kiri.innerHTML=`<div class="kosong"><h2>“${esc(q)}” belum ada di kamus</h2><p>Coba kata lain yang artinya dekat. Kamus ini berisi ${KATA.length.toLocaleString("id-ID")} kata dan masih ditambah.</p></div>`;return;}
    const [a,...x]=h.isi;const w=a.w;
    const utama=h.mirip?'':`<button class="utama" data-a="kata" data-k="${w.k}">${w.g?`<span class="gbr">${gambar(w.g)}</span>`:''}<span class="tk"><span class="id">${tanda(w.id,q)}</span><span class="en">${tanda(w.en,q)}</span><span class="lat">${tanda(w.lat,q)}</span></span>${ar(w.ar)}${w.ct?`<span class="ct">${ar(w.ct[0])}<span>${w.ct[1]}</span></span>`:''}</button>`;
    const i=urutId.indexOf(w);const dekat=urutId.slice(Math.max(0,i-2),i+4).filter(y=>!h.isi.some(z=>z.w===y));
    kiri.innerHTML=`${h.mirip?`<p class="jdk">Tidak ada “${esc(q)}”. Mungkin maksudmu:</p>`:''}${utama}<ul class="kms">${(h.mirip?h.isi:x).map(r=>baris(r.w,r)).join('')}</ul>${dekat.length&&h.isi.length<7&&!h.mirip?`<p class="jdk">Kata di dekatnya</p><ul class="kms">${dekat.map(y=>baris(y)).join('')}</ul>`:''}`;
    kiri.scrollTop=0;return;}
  if(S.kiri==='cari'&&!lebar()){kiri.innerHTML=`${dibuka.length?`<p class="jdk">Terakhir dibuka</p><ul class="kms">${dibuka.slice(0,5).map(k=>baris(K[k])).join('')}</ul>`:''}<p class="cara">Tulis dalam bahasa Indonesia, Arab, atau Inggris. Kata Arab boleh ditulis dengan huruf biasa, misalnya <b>miftah</b>.</p>`;return;}
  const kunci=w=>S.urut==='ar'?w._ar:S.urut==='en'?w._en:w.id;const u=[...KATA].sort((a,b)=>kunci(a).localeCompare(kunci(b),S.urut==='ar'?'ar':'id'));
  let h='',huruf=[];const b=u.map(w=>{const c=kunci(w)[0].toLowerCase();let j='';if(c!==h){h=c;huruf.push(c);j=`<li class="hrf" data-h="${c}">${S.urut==='ar'?ar(c):c.toUpperCase()}</li>`;}return j+baris(w);}).join('');
  kiri.innerHTML=`${kepalaKolom(true)}<div class="abjad"><ul class="kms">${b}</ul><nav aria-label="Lompat ke huruf">${huruf.map(c=>`<button data-a="huruf" data-h="${c}">${S.urut==='ar'?ar(c):c.toUpperCase()}</button>`).join('')}</nav></div>`;
}

/* ---------- ruang ---------- */
const nada=(t,r)=>`nada-${t}`;
function adegan(U,t,mode){
  const L=S.L;
  const bd=Object.entries(U.letak).map(([g,[x,y,s]])=>{const [w,h]=BENDA[g];return `<span class="bd" style="left:${(x-3*s)/3.9}%;top:${(y-3*s)/5.4}%;width:${(w+6)*s/3.9}%">${gambar(g)}</span>`;}).join('');
  const lb=Object.entries(U.letak).map(([g,[x,y,s,lx,ly]])=>{const k=ALIH[g]||g,w=K[k],[bw,bh]=BENDA[g];const W=Math.max(bw*s,48),H=Math.max(bh*s,48),cx=x+bw*s/2,cy=y+bh*s/2;
    const tampil=mode!=='uji'||L.jadi.includes(k);const bhs=mode==='uji'?'ar':S.bhs;
    return `<button class="bdk ${mode==='uji'&&L.tunjuk===k?'tunjuk':''}" data-a="${mode==='uji'?'tebak':'kata'}" data-k="${k}" aria-label="${mode==='uji'?'benda':w.id}" style="left:${(cx-W/2)/3.9}%;top:${(cy-H/2)/5.4}%;width:${W/3.9}%;height:${H/5.4}%"></button>${tampil?`<button tabindex="-1" class="lbl ${mode==='uji'&&L.baru===k?'baru':''}" data-a="${mode==='uji'?'tebak':'kata'}" data-k="${k}" style="left:${lx/3.9}%;top:${ly/5.4}%">${bhs==='ar'?ar(w.ar):`<span class="lt">${bhs==='en'?w.en.replace(/^to /,''):w.id}</span>`}</button>`:''}`;}).join('');
  return `<div class="adegan ${nada(t)}" style="--n:${mode==='uji'?1:0}"><svg viewBox="0 0 390 540" class="latar" aria-hidden="true"><path class="dd" d="M0 0h390v400H0z"/>${TEMBOK[t]}<path class="lt" d="M0 388h390v152H0z"/><path class="nat" d="M0 420h390M0 462h390M0 510h390M48 388L-30 540M118 388L78 540M195 388v152M272 388L312 540M342 388L420 540"/><path class="gr" stroke-width="2.6" d="M0 388q98-1.500 195 0t195 0"/>${bentuk(LATAR[t==='pondok'?'kamar':t==='rumah'?'dapur':t==='sekolah'?'kelas':'kantor'])}</svg>${bd}${t==='sekolah'?`<span class="tulisan">${ar('مَا هٰذَا؟')}</span>`:''}${lb}</div>`;
}
const TEMBOK={
 pondok:'<path class="dado" d="M0 262h390v126H0z"/><path class="gr" stroke-width="2.200" d="M0 262q130 2 200 0t190 0"/>',
 rumah:'<path class="dado" d="M0 182h390v206H0z"/><path class="ubin" d="M0 182h390M0 216h390M0 250h390M0 284h390M0 318h390M0 352h390M34 182v206M68 182v206M102 182v206M136 182v206M170 182v206M204 182v206M238 182v206M272 182v206M306 182v206M340 182v206M374 182v206"/><path class="gr" stroke-width="2.200" d="M0 182q130 2 200 0t190 0"/>',
 sekolah:'<path class="dado" d="M0 292h390v96H0z"/><path class="gr" stroke-width="2.200" d="M0 292q130 2 200 0t190 0"/>',
 kantor:'<path class="ubin" d="M60 0v388M130 0v388M200 0v388M270 0v388M340 0v388"/>'};

/* ---------- kanan ---------- */
function gbrIsi(){
  const V={awal:vAwal,ruang:vRuang,kata:vKata,kumpul:vKumpul,uji:vUji,pilih:vPilih}[S.v];isi.innerHTML=V();isi.scrollTop=0;app.dataset.v=S.v;
}
const vAwal=()=>`<div class="awal">
  <section class="akhir">${dibuka.length?`<div class="brj"><h2>Terakhir dibuka</h2><button class="tautan" data-a="latihAkhir">Latih kata ini</button></div><ul class="kms">${dibuka.slice(0,3).map(k=>baris(K[k])).join('')}</ul>`:''}
  <button class="semua" data-a="daftar">Semua kata dari A sampai Z${I.maju}</button></section>
  <section class="kota"><h2>Cari menurut tempat</h2>
  <div class="jln">${['pondok','rumah'].map(gedung).join('')}</div><div class="jln dua">${['sekolah','kantor'].map(gedung).join('')}</div></section>
  <section class="lainnya"><h2>Cari menurut kelompok</h2><button class="qr" data-a="kumpul" data-c="quran"><span class="gbr">${gambar('bquran')}</span><span>Kata dalam Al-Qur'an</span>${I.maju}</button><div class="klp">${Object.entries(KUMPUL).filter(([c])=>c!=='quran').map(([c,x])=>`<button data-a="kumpul" data-c="${c}">${x.nama}<small>${x.isi.length} kata</small></button>`).join('')}</div></section>
  <p class="cat">Kata, harakat, dan kalimatnya disusun dengan bantuan AI dan belum diperiksa guru bahasa. Ayat dan terjemahnya dari Kemenag.</p></div>`;
const gedung=t=>`<button class="gdg" data-a="tempat" data-t="${t}">${gambar(TEMPAT[t].gb)}<span class="papan">${ar(TEMPAT[t].ar)}<b>${TEMPAT[t].nama}</b></span></button>`;
const rak=(l,t)=>l.reduce((o,k,i)=>{i%4?o[o.length-1].push(k):o.push([k]);return o;},[]).map(b=>`<div class="tet nada-${t}">${b.map(k=>`<button data-a="kata" data-k="${k}"><span class="gbr">${gambar(K[k].g)}</span>${ar(K[k].ar)}<span>${K[k].id}</span></button>`).join('')}</div>`).join('');
function vRuang(){const T=TEMPAT[S.t],U=T.ruang[S.r],ada=!!U.letak,gbr=ada&&!S.daftar;const semua=isiRuang(U).map(k=>K[k]);
  const drw=ada?[...new Set(Object.keys(U.letak).map(k=>ALIH[k]||k))]:[];const lain=gbr?semua.filter(w=>!drw.includes(w.k)):semua;const brg=ada?[]:lain.filter(w=>w.g),sisa=ada?lain:lain.filter(w=>!w.g);
  return `<div class="rg"><div class="rgk"><h2>${T.nama} ${ar(T.ar)}</h2><nav class="tab" aria-label="Ruang di ${T.nama}">${Object.entries(T.ruang).map(([r,x])=>`<button data-a="ruang" data-r="${r}" aria-current="${r===S.r}">${x.nama}</button>`).join('')}</nav>
  ${ada?`<div class="alat">${S.daftar?'<span></span>':`<div class="pilih" role="group" aria-label="Bahasa label">${[['ar','Arab'],['en','Inggris'],['id','Indonesia']].map(([b,n])=>`<button data-a="bhs" data-b="${b}" aria-pressed="${S.bhs===b}">${n}</button>`).join('')}</div>`}<button class="tautan" data-a="ubah">${S.daftar?'Lihat gambar':'Lihat daftar'}</button></div>`:''}</div>
  <div class="rgi${gbr?'':' polos'}">${gbr?adegan(U,S.t):''}<div class="sisi">${gbr?`<p class="ket">Sentuh bendanya untuk membuka arti dan kalimatnya.</p><h3>Kata lain di ${U.nama.toLowerCase()}</h3>`:''}${brg.length?`<div class="rak">${rak(brg.map(w=>w.k),S.t)}</div>`:''}<ul class="kms">${sisa.map(w=>baris(w)).join('')}</ul>${ada?`<button class="tbl" data-a="uji">Latihan di ${U.nama.toLowerCase()} ini</button>`:''}</div></div></div>`;}
const vKumpul=()=>{const C=KUMPUL[S.kumpul];return `<div class="rg"><div class="rgk"><h2>${C.nama}</h2></div><div class="sisi">${kepalaKolom()}<ul class="kms">${C.isi.map(k=>baris(K[k])).join('')}</ul></div></div>`;};
function vKata(){const w=K[S.k],a=asal(w.k),t=a?a.t:'pondok';
  const pjg=[w.ar,w.ub,w.am,w.pr].some(x=>x&&x.replace(/[\u064B-\u0652\u0670]/g,'').length>7)?'pjg':'';const label=(x,l,c='')=>`<span class="lb ${c} ${pjg}">${ar(x)}<span class="lat">${l}</span></span>`;
  const pentas=w.g?`<span class="bsr" style="--r:${BENDA[w.g][0]/BENDA[w.g][1]}">${gambar(w.g)}</span>${label(w.ar,w.lat)}`
   :w.jns==='kerja'?`<div class="tali tiga">${[[w.ar,w.lat,'sudah'],[w.ub,w.ul,'sedang'],[w.am,w.al,'perintah']].filter(([x])=>x).map(([x,l,n])=>`<span class="jpt"><em>${n}</em>${label(x,l)}</span>`).join('')}</div>`
   :w.jns==='sifat'?`<div class="tali">${[[w.ar,w.lat,'mudzakkar'],[w.pr,w.pl,'muannats']].map(([x,l,n])=>`<span class="jpt"><em>${n}</em>${label(x,l)}</span>`).join('')}</div>`:label(w.ar,w.lat,'sendiri');
  const kel=w.kel?`<p class="sub">Satu akar kata</p><ul class="kms">${w.kel.map(k=>baris(K[k])).join('')}</ul>`:'';
  const f=(w.jm?`<p class="dua"><span>kalau banyak<small>${w.jl}</small></span>${ar(w.jm)}</p>`:'')+(w.ak?`<p class="dua"><span>huruf asal</span>${ar(w.ak)}</p>`:'')+kel;
  const qk=(w.qr?`<span class="ayat" dir="rtl">${w.qr[0]}</span><p>${w.qr[1]}</p><p class="redup">${w.qr[2]}</p>`:'')+(w.kt?`<span class="blok">${ar(w.kt[0])}</span><p>${w.kt[1]}</p>`:'');
  const U=a&&TEMPAT[a.t].ruang[a.r];const tet=U&&w.jns==='benda'?isiRuang(U).filter(k=>k!==w.k&&K[k].g).slice(0,4):[];
  const kum=Object.values(KUMPUL).find(c=>c!==KUMPUL.quran&&c.isi.includes(w.k))||(KUMPUL.quran.isi.includes(w.k)?KUMPUL.quran:null);const sdr=tet.length>1||!kum?[]:(j=>[1,2,3].map(z=>kum.isi[(j+z)%kum.isi.length]))(kum.isi.indexOf(w.k));
  const i=urutId.indexOf(w),p=urutId[i-1],n=urutId[i+1];
  return `<article class="kt"><div class="pentas nada-${t}">${pentas}</div>
  <div class="badan"><h2>${w.id}</h2><p class="ing">${w.en}<span>${JNS[w.jns]}${w.lain?`, juga: ${w.lain.join(', ')}`:''}</span></p>${w.pk?`<p class="pk">${esc(w.pk).replace(/[\u0600-\u06FF]+/g,x=>ar(x))}</p>`:''}
  ${w.ct?`<div class="klm">${ar(w.ct[0])}<p>${w.ct[1]}</p><p class="redup">${w.ct[2]}</p></div>`:''}
  ${f?`<details><summary>Bentuk lain${I.maju}</summary><div>${f}</div></details>`:''}${qk?`<details><summary>${w.qr&&w.kt?"Di Al-Qur'an dan kitab":w.qr?"Di Al-Qur'an":'Di kitab'}${I.maju}</summary><div>${qk}</div></details>`:''}
  ${w.bd?`<h3>Bedakan dengan</h3><ul class="kms">${w.bd.map(k=>baris(K[k])).join('')}</ul>`:''}
  ${tet.length>1?`<h3>Di ${U.nama.toLowerCase()} juga ada</h3>${rak(tet,a.t)}`:''}
  ${sdr.length&&!w.bd?`<h3>${kum.nama} lainnya</h3><ul class="kms">${sdr.map(k=>baris(K[k])).join('')}</ul>`:''}
  ${w.cek?'':'<p class="cek">Kata ini belum diperiksa guru bahasa.</p>'}
  <nav class="sblh" aria-label="Kata sebelum dan sesudahnya">${p?`<button data-a="kata" data-k="${p.k}">${I.balik}${p.id}</button>`:'<span></span>'}${n?`<button data-a="kata" data-k="${n.k}">${n.id}${I.maju}</button>`:''}</nav></div></article>`;}

/* ---------- latihan ---------- */
function mulaiUji(){const U=TEMPAT[S.t].ruang[S.r];let k=[...new Set(Object.keys(U.letak).map(x=>ALIH[x]||x))];const sulit=S.L&&S.L.ruang===S.r?S.L.sulit:[],lama=S.L&&S.L.ruang===S.r?S.L.isi:[];
  const isiU=[...new Set([...sulit,...dibuka.filter(x=>k.includes(x)&&!lama.includes(x)),...k.filter(x=>!lama.includes(x)),...k])].slice(0,5);S.L={ruang:S.r,isi:isiU,i:0,jadi:[],salah:0,sulit:[],balas:null};S.v='uji';}
function vUji(){const L=S.L,k=L.isi[L.i];if(!k)return vHabis('Latihan ruang ini lagi','uji');const w=K[k],b=L.balas;
  return `<div class="uji nada-${S.t}"><div class="tanya"><p>Sentuh benda yang namanya ini</p><span class="lb">${ar(w.ar)}</span><p class="hit">${L.i+1} dari ${L.isi.length}</p></div>${adegan(TEMPAT[S.t].ruang[S.r],S.t,'uji')}
  <div class="balas ${b?b.j:''}" role="status">${!b?'<p>Cari bendanya di gambar.</p>':b.j==='betul'?`<p><b>Betul.</b> ${ar(w.ar)} artinya ${w.id}.</p><button class="tbl" data-a="lanjut">Lanjut</button>`:`<p><b>Bukan.</b> Yang kamu sentuh ${K[b.k].id}, ${ar(K[b.k].ar)}. ${L.salah>1?'Lihat benda yang ditandai.':'Coba lagi.'}</p>`}</div></div>`;}
function mulaiPilih(){const s=dibuka.slice(0,5);for(const k of ['jendela','lampu','baca','besar'])if(s.length<5&&!s.includes(k))s.push(k);S.L={isi:s,i:0,sulit:[],balas:null,salah:0};S.v='pilih';}
function vPilih(){const L=S.L,k=L.isi[L.i];if(!k)return vHabis('Lima kata lagi','latihAkhir');const w=K[k],b=L.balas;
  const sm=KATA.filter(x=>x.k!==k&&x.jns===w.jns&&x.ar!==w.ar&&x.id!==w.id),n0=(KATA.indexOf(w)*3+L.i*5)%sm.length,o=[k,sm[n0].k,sm[(n0+1+(L.i%2))%sm.length].k].sort();
  return `<div class="uji plh"><div class="tanya"><p>Apa artinya?</p><span class="lb">${ar(w.ar)}<span class="lat">${w.lat}</span></span><p class="hit">${L.i+1} dari ${L.isi.length}</p></div><div class="ops">${o.map(x=>`<button data-a="jawab" data-k="${x}" class="${b&&b.k===x?b.j:''}" ${b&&b.j==='betul'?'disabled':''}>${K[x].id}<small>${K[x].en}</small></button>`).join('')}</div>
  <div class="balas ${b?b.j:''}" role="status">${!b?'<p>Kata ini dari yang terakhir kamu buka.</p>':b.j==='betul'?`<p><b>Betul.</b> ${ar(w.ar)} artinya ${w.id}.</p><button class="tbl" data-a="lanjut">Lanjut</button>`:`<p><b>Bukan.</b> ${K[b.k].id} itu ${ar(K[b.k].ar)}. Coba lagi.</p>`}</div></div>`;}
const vHabis=(t,a)=>`<div class="habis"><h2>Selesai, ${S.L.isi.length} kata.</h2><p>${S.L.sulit.length?`Yang masih tertukar: <b>${S.L.sulit.map(k=>K[k].id).join(', ')}</b>. Kata itu muncul lebih dulu di latihan berikutnya.`:'Tidak ada yang tertukar.'}</p><ul class="kms">${S.L.isi.map(k=>baris(K[k])).join('')}</ul><button class="tbl" data-a="${a}">${t}</button><button class="tbl garis" data-a="balik">Kembali ke kamus</button></div>`;

/* ---------- gerak ---------- */
function segar(o={}){
  app.classList.toggle('kir',!!S.kiri);app.classList.toggle('dalam',S.v!=='awal'||!!S.kiri);
  $('#balik').setAttribute('aria-label',S.v==='awal'&&!S.kiri?'Kembali ke MuawanahQu':'Kembali');$('#ket').textContent=S.v==='awal'&&!S.kiri?'MuawanahQu':'Kembali';$('#hapus').hidden=!S.q;
  if(kotak.value!==S.q)kotak.value=S.q;if(!o.isiSaja)gbrKiri();if(!o.kiriSaja)gbrIsi();dalam(S.v!=='awal'||!!S.kiri);}
const simpan=()=>S.jejak.push({v:S.v,t:S.t,r:S.r,k:S.k,kumpul:S.kumpul,kiri:S.kiri,q:S.q,y:isi.scrollTop,z:kiri.scrollTop});
function balik(){const j=S.jejak.pop();if(S.kiri&&!j){S.kiri=false;S.q='';}else if(j){Object.assign(S,j);}else{S.v='awal';S.kiri=false;S.q='';}segar();isi.scrollTop=j?j.y:0;kiri.scrollTop=j?j.z:0;}
app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const {a,k}=b.dataset;
  if(a==='kata'){simpan();S.k=k;S.v='kata';S.kiri=false;catat(k);if(lebar())segar({isiSaja:true});else{S.q='';segar({isiSaja:true});}}
  else if(a==='balik'){if(S.v==='awal'&&!S.kiri)keluar();else balik();}
  else if(a==='hapus'){S.q='';if(!lebar())S.kiri='cari';segar({kiriSaja:true});kotak.focus();}
  else if(a==='daftar'){simpan();S.q='';S.kiri='daftar';segar();kiri.scrollTop=0;}
  else if(a==='urut'){S.urut=b.dataset.u;gbrKiri();}
  else if(a==='huruf'){const h=$$('.hrf',kiri).find(x=>x.dataset.h===b.dataset.h);kiri.scrollTop+=h.getBoundingClientRect().top-kiri.getBoundingClientRect().top-46;}
  else if(a==='tempat'){simpan();S.t=b.dataset.t;S.r=Object.keys(TEMPAT[S.t].ruang)[0];S.v='ruang';S.daftar=false;segar({isiSaja:true});}
  else if(a==='ruang'){S.r=b.dataset.r;gbrIsi();}
  else if(a==='bhs'){S.bhs=b.dataset.b;const y=isi.scrollTop;gbrIsi();isi.scrollTop=y;}
  else if(a==='ubah'){S.daftar=!S.daftar;gbrIsi();}
  else if(a==='kumpul'){simpan();S.kumpul=b.dataset.c;S.v='kumpul';segar({isiSaja:true});}
  else if(a==='uji'){if(S.v!=='uji')simpan();mulaiUji();segar({isiSaja:true});}
  else if(a==='latihAkhir'){if(S.v!=='pilih')simpan();mulaiPilih();segar({isiSaja:true});}
  else if(a==='tebak'||a==='jawab'){const L=S.L,t=L.isi[L.i];if(L.balas&&L.balas.j==='betul')return;if(a==='tebak'&&L.jadi.includes(k))return;
    if(k===t){L.balas={j:'betul',k};if(L.jadi)L.jadi.push(k);L.baru=k;L.tunjuk=null;}else{L.salah++;if(!L.sulit.includes(t))L.sulit.push(t);L.balas={j:'bukan',k};if(L.salah>1)L.tunjuk=t;}const y=isi.scrollTop;gbrIsi();isi.scrollTop=y;L.baru=null;}
  else if(a==='lanjut'){const L=S.L;L.i++;L.balas=null;L.salah=0;L.tunjuk=null;gbrIsi();}
});
kotak.addEventListener('focus',()=>{if(!lebar()&&!S.kiri){simpan();S.jejak[S.jejak.length-1].kiri=false;S.kiri='cari';segar({kiriSaja:true});}});
kotak.addEventListener('input',()=>{S.q=kotak.value;if(!lebar())S.kiri='cari';segar({kiriSaja:true});});
kotak.addEventListener('keydown',e=>{if(e.key==='Enter'){const r=$('[data-a=kata]',kiri);if(r){kotak.blur();r.click();}}});
/* lebar layar dan tema mengikuti aplikasi */
const ukur=()=>{const b=host.clientWidth>=860,ganti=b!==lebar();app.classList.toggle('lebar',b);app.style.setProperty('--tg',host.clientHeight+'px');return ganti;};
const tema=()=>app.classList.toggle('gelap',document.documentElement.dataset.tema==='gelap');
const ro=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>{if(ukur()){S.kiri=false;segar();}}),mo=new MutationObserver(tema);
const tekan=e=>{if(e.key==='/'&&!/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'')&&akar.activeElement!==kotak){e.preventDefault();kotak.focus();}};
ukur();tema();segar();if(ro)ro.observe(host);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-tema']});document.addEventListener('keydown',tekan);
return{balik,lepas(){if(ro)ro.disconnect();mo.disconnect();document.removeEventListener('keydown',tekan);}};
}
