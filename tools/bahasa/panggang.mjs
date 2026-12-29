// Mengubah garis lurus menjadi garis tangan: sudut dipertahankan, sisanya digeser sedikit.
import chromium from "/home/user/tools/node_modules/@sparticuz/chromium/build/index.js"; import { chromium as pw } from "/home/user/tools/node_modules/playwright-core/index.mjs";
import {O,L} from './lukis.mjs'; import fs from 'fs';
const b=await pw.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true});const p=await b.newPage();await p.setContent('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const r=await p.evaluate(({O,L})=>{
 const svg=document.querySelector('svg');let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647-.5};
 function goyang(d,sw){ if(!d)return '';
  const subs=d.match(/M[^M]*/g);let out='',cx=0,cy=0;
  // sub-jalur mutlak (M besar) saja
  for(const s of subs){const e=document.createElementNS('http://www.w3.org/2000/svg','path');e.setAttribute('d',s);svg.append(e);const n=e.getTotalLength();const tutup=/z\s*$/i.test(s);
   if(n<2){e.remove();continue}
   const st=Math.min(1,n/12),P=[];for(let t=0;t<=n;t+=st){const q=e.getPointAtLength(t);P.push([q.x,q.y])}const z=e.getPointAtLength(n);P.push([z.x,z.y]);e.remove();
   const sudut=[0];const k=2;for(let i=k;i<P.length-k;i++){const a=Math.atan2(P[i][1]-P[i-k][1],P[i][0]-P[i-k][0]),c=Math.atan2(P[i+k][1]-P[i][1],P[i+k][0]-P[i][0]);let g=Math.abs(a-c);if(g>Math.PI)g=2*Math.PI-g;if(g>.55&&i-sudut[sudut.length-1]>k)sudut.push(i)}sudut.push(P.length-1);
   const amp=Math.min(.75,n/70)*(sw>3?.7:1);let seg='';
   const f=x=>Math.round(x*10)/10;const jit=(q,m)=>[q[0]+rnd()*2*amp*m,q[1]+rnd()*2*amp*m];
   const pojok=sudut.map(i=>jit(P[i],.7)); if(tutup)pojok[pojok.length-1]=pojok[0];
   seg=`M${f(pojok[0][0])} ${f(pojok[0][1])}`;
   for(let j=0;j<sudut.length-1;j++){const i0=sudut[j],i1=sudut[j+1],len=(i1-i0)*st;const A=P[i0],B=P[i1],M=P[(i0+i1)>>1];const lengkung=Math.hypot(M[0]-(A[0]+B[0])/2,M[1]-(A[1]+B[1])/2)>len*.04;const m=Math.max(lengkung?(len>12?6:3):1,Math.round(len/13));const Q=[pojok[j]];for(let u=1;u<m;u++)Q.push(jit(P[Math.round(i0+(i1-i0)*u/m)],.8));Q.push(pojok[j+1]);
    for(let u=0;u<Q.length-1;u++){const p0=Q[u-1]||Q[u],p1=Q[u],p2=Q[u+1],p3=Q[u+2]||p2;
     if(Q.length===2)seg+=`L${f(p2[0])} ${f(p2[1])}`;else seg+=`C${f(p1[0]+(p2[0]-p0[0])/6)} ${f(p1[1]+(p2[1]-p0[1])/6)} ${f(p2[0]-(p3[0]-p1[0])/6)} ${f(p2[1]-(p3[1]-p1[1])/6)} ${f(p2[0])} ${f(p2[1])}`;}}
   out+=seg+(tutup?'z':'');}
  return out;}
 const o={};for(const k in O)o[k]=[O[k][0],O[k][1],O[k][2].filter(s=>s[1]||s[2]).map(s=>[goyang(s[0],s[2]),s[1],s[2]]).filter(s=>s[0])];
 const l={};for(const k in L)l[k]=L[k].map(s=>[goyang(s[0],s[2]),s[1],s[2]]).filter(s=>s[0]);
 return {o,l};
},{O,L});
fs.writeFileSync('gambar.js','/* Gambar buatan sendiri. [lebar, tinggi, [garis, warna, tebal]] */\nconst BENDA='+JSON.stringify(r.o).replace(/\],"/g,'],\n"')+';\nconst LATAR='+JSON.stringify(r.l)+';\n');
console.log(fs.statSync('gambar.js').size>>10,'KB');
const h=`<body style="margin:0;background:#DCECF1;font:14px sans-serif"><style>div{display:inline-block;margin:10px;text-align:center}</style><script>${fs.readFileSync('gambar.js')}
const bt=(s)=>s.map(([d,f,w])=>(f?'<path d="'+d+'" fill="#fff" /><path d="'+d+'" fill="'+f+'" transform="translate(1.4 1.6)"/>':'')+(w?'<path d="'+d+'" fill="none" stroke="#1B2A33" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>':'')).join('');
document.write(Object.entries(BENDA).map(([k,[w,h,s]])=>'<div><svg width="'+(w+6)*1.35+'" viewBox="-3 -3 '+(w+6)+' '+(h+6)+'">'+bt(s)+'</svg><br>'+k+'</div>').join(''))</script>`;
const q=await b.newPage({viewport:{width:1500,height:900},deviceScaleFactor:1.3});await q.setContent(h);await q.screenshot({path:'lembar.png',fullPage:true});await b.close();
