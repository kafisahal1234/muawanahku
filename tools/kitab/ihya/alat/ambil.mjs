import fs from "fs";const m=await import("../../../../src/kitab_ihya.js");const a=+process.argv[2];const o={},j={};
for(const f of m.IHYA.fasal)if(f.n>=a)f.isi.forEach((b,i)=>{o[f.n+"."+i]=b.ar||b.s.join(" ");});
fs.mkdirSync(process.argv[3]+"/pola",{recursive:true});
fs.writeFileSync(process.argv[3]+"/teks.json",JSON.stringify(o));
fs.writeFileSync(process.argv[3]+"/pola/jadi.json",JSON.stringify({jadi:Object.fromEntries(Object.entries(o).map(([k,v])=>[k,[v,""]]))}));
