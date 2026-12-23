// v9.49 sidik teks → nama berkas rekaman suara orang di kuis (dipakai aplikasi dan tools/suara)
export const sidikKata = t => { const s = String(t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + (b % 46656).toString(36); };
