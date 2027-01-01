// Ketapel: tarik bola, bidik balon udara yang membawa jawaban benar. Balonnya melayang, makin lama makin lincah, dan mulai tengah permainan ada awan yang menghalangi.
// Bolanya tidak terbatas; kena balon yang keliru membuat balon itu pergi dan nilainya lebih kecil.
import { jepit, antara, acakAngka, langit, bukit, antreSoal } from "./mesin.js";

const LANGIT = [["#58B2E8", "#C5E9F5", "#F1FAEC"], ["#F2906A", "#FBCB91", "#FFF0CF"], ["#3C8FD0", "#8FD0E8", "#E8F7EE"], ["#1B2A5C", "#4A4E8C", "#A98BB0"]], GR = 620;
export default function Ketapel(M) {
  const { o } = M, ambil = antreSoal(o), JUMLAH = o.jumlah || 8, ke = o.ke || 0; let W = M.W, H = M.H, B = [], A = [], bola = null, q = null, no = 0, benar = 0, run = 0, tarik = null, t = 0, jd = 0, luput = 0, keliru = [], bidik = 0, tunggu = 0, jejak = [];
  const pusat = () => [W / 2, H - Math.max(118, H * .17)], jari = () => jepit(W * .038, 13, 20);
  const baru = () => { q = ambil(); if (!q || no >= JUMLAH) { q = null; B.forEach(b => { b.pergi = 1; }); M.bunyi("lulus"); M.selesai({ benar, dari: no, keliru }); return; } no++; luput = 0; M.sisi(`${no} dari ${JUMLAH}`); M.soal(q); M.bunyi("soal"); M.baca(q.t); const n = q.opsi.length, geser = Math.floor(Math.random() * 6), cepat = .35 + no * .07 + ke * .05 - (o.adik ? .15 : 0);
    B = q.opsi.map((a, i) => ({ i, t: a, w: (geser + i) % 6, fx: (i + .5) / n, fy: .44 + ((i + no) % 2) * .09 + Math.random() * .03, x: W * (i + .5) / n, y: H + 120 + i * 50, a: Math.random() * 6, v: cepat * acakAngka(.8, 1.25), lb: jepit(W / n * .3, 24, 62) / n * n }));
    A = no > 3 + (o.adik ? 2 : 0) ? Array.from({ length: no > 6 ? 2 : 1 }, (_, i) => ({ x: Math.random() * W, y: H * (.66 + i * .05), v: (i ? -1 : 1) * (26 + no * 4 + ke * 2), u: jepit(W * .085, 30, 62) })) : []; };
  const jawab = b => { const ok = b.i === q.benar; if (ok) { const s = luput ? 20 : 50 * Math.min(4, run + 1), jauh = bidik > 1 ? 0 : 20; if (!luput) { benar++; run++; } M.tambah(s + jauh); b.pecah = 1; M.percik(b.x, b.y, 30, ["#FFD452", "#fff", "#F27BA5", "#7BE0A6"], 360, 7); M.naik("+" + (s + jauh), b.x, b.y - 30, "#FFE27A"); M.bunyi("benar", run); M.getar(14); M.guncang(4); M.kabar(jauh && !luput ? "Tepat, sekali bidik!" : "Benar!", "ok", 1400); if (o.jawab) o.jawab(q, !luput); B.forEach(x => { if (x !== b) x.pergi = 1; }); tunggu = 1.5; }
    else { if (!luput) keliru.push(q); luput++; run = 0; b.pergi = 1; M.bunyi("salah"); M.getar(22); M.kabar(`Bukan "${b.t}". Coba balon lain.`, "no", 2000); } };
  const tembak = (dx, dy) => { const [px, py] = pusat(), d = Math.hypot(dx, dy); if (d < 18) return; bola = { x: px + dx, y: py + dy, vx: -dx * 9.4, vy: -dy * 9.4, p: 0 }; bidik++; jejak = []; M.bunyi("lontar"); M.getar(9); };
  const batasi = (x, y) => { const [px, py] = pusat(); let dx = x - px, dy = y - py; const m = Math.min(118, H * .145), d = Math.hypot(dx, dy); if (d > m) { dx *= m / d; dy *= m / d; } return [dx, Math.max(-10, dy)]; };
  const TB = () => jepit(Math.min(W / (q ? q.opsi.length : 3) * .82, H * .2), 80, 190);
  function maju(dt) {
    t += dt; if (tunggu > 0) { tunggu -= dt; if (tunggu <= 0) { bidik = 0; baru(); } }
    const tb = TB(); for (const b of B) { if (b.pergi) { b.y -= dt * 420; continue; } b.a += dt * b.v * 2; const ty = H * b.fy + Math.sin(b.a) * H * .022; b.x = W * b.fx + Math.sin(b.a * .7 + b.i) * Math.min(W * .05 + no * 2, W / B.length * .17); b.y = antara(b.y, ty, 1 - Math.pow(.05, dt)); } B = B.filter(b => !b.pecah && b.y > -200);
    for (const a of A) { a.x += a.v * dt; if (a.x < -a.u) a.x = W + a.u; if (a.x > W + a.u) a.x = -a.u; }
    if (bola) { for (let n = 0; n < 3 && bola; n++) { const d = dt / 3; bola.vy += GR * d; bola.x += bola.vx * d; bola.y += bola.vy * d; bola.p += d * 9; if (bola.x < 10 || bola.x > W - 10) { bola.vx *= -.7; bola.x = jepit(bola.x, 10, W - 10); } const r = jari();
      for (const a of A) { const dx = (bola.x - a.x) / (a.u + r), dy = (bola.y - a.y + a.u * .3) / (a.u * .42 + r); if (dx * dx + dy * dy < 1 && !bola.pantul) { bola.pantul = 1; bola.vy = Math.abs(bola.vy) * .35; bola.vx *= .5; M.percik(bola.x, bola.y, 8, "#fff", 140, 6); M.bunyi("tersandung"); } }
      if (!tunggu || tunggu <= 0) for (const b of B) if (!b.pergi && Math.hypot(bola.x - b.x, bola.y - b.y) < tb * .31 + r) { const x = b; bola = null; jawab(x); break; }
      if (bola && bola.y > H + 40) { bola = null; if (!tunggu || tunggu <= 0) M.bunyi("jejak"); } } if (bola) { jejak.push([bola.x, bola.y]); if (jejak.length > 12) jejak.shift(); } } else if (jejak.length) jejak.shift();
  }
  function gambar(c) {
    const L = LANGIT[ke % LANGIT.length]; langit(c, W, H, L); for (let i = 0; i < 4; i++) M.benda("awan", ((i * 211 + t * (5 + i * 2)) % (W + 260)) - 130, H * (.36 + (i % 3) * .15), 28 + i * 9, .6);
    bukit(c, W, H - 62, 78, "#8CC39A", 120); bukit(c, W, H - 34, 62, "#5FA868", 420, 1.5); c.fillStyle = "#79B94F"; c.beginPath(); c.ellipse(W / 2, H + 46, W * .78, 104, 0, 0, 6.283); c.fill(); M.benda("pohon", W * .07, H - 30, 130); M.benda("rumah", W * .92, H - 34, 104); M.benda("semak", W * .24, H - 8, 36);
    const tb = TB(); for (const b of B) { M.benda("balon" + b.w, b.x, b.y + tb * .58, tb, 1, Math.sin(b.a) * .035); const lebar = Math.min(W / B.length - 8, 190), h = jepit(tb * .36, 34, 56), y = b.y + tb * .6, bx = jepit(b.x, lebar / 2 + 5, W - lebar / 2 - 5); c.fillStyle = "rgba(15,50,45,.18)"; M.kotak(bx - lebar / 2, y + 4, lebar, h, 11); c.fill(); c.fillStyle = "#fff"; M.kotak(bx - lebar / 2, y, lebar, h, 11); c.fill(); M.tulis(b.t, bx, y + h / 2 + 1, lebar - 10, h - 6, 19, "#14302B"); }
    for (const a of A) M.benda("awan", a.x, a.y + a.u * .5, a.u * 1.1);
    const [px, py] = pusat(), r = jari(), tk = Math.max(112, H * .155), d = tarik ? batasi(...tarik) : [0, 0], g = -tk * .36, lb = tk * .24;
    if (tarik && Math.hypot(...d) > 18) { c.fillStyle = "#fff"; let x = px + d[0], y = py + d[1], vx = -d[0] * 9.4, vy = -d[1] * 9.4; const n = o.adik ? 26 : Math.max(9, 20 - no); for (let i = 0; i < n * 3; i++) { vy += GR * .018; x += vx * .018; y += vy * .018; if (x < 10 || x > W - 10) vx *= -.7; if (i % 3 === 0) { c.globalAlpha = 1 - i / (n * 3.4); c.beginPath(); c.arc(x, y, 4.2 - i / (n * 1.4), 0, 6.283); c.fill(); } } c.globalAlpha = 1; }
    const tali = s => { c.strokeStyle = "#8C3B2E"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(px + s * lb, py + g * .1); c.lineTo(px + d[0] + s * 8, py + d[1] + 3); c.stroke(); }; if (!bola || tarik) tali(1); M.benda("ketapel", px, py + tk * .86, tk); if (!bola || tarik) { M.benda("peluru", px + d[0], py + d[1] + r, r * 2); tali(-1); }
    jejak.forEach(([x, y], i) => { c.globalAlpha = i / 26; c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, r * i / 13, 0, 6.283); c.fill(); }); c.globalAlpha = 1; if (bola) M.benda("peluru", bola.x, bola.y + r, r * 2, 1, bola.p);
    if (!tarik && !bola && no === 1 && !bidik && !o.tenang) { const a = (t % 1.6) / 1.6, y = py + 24 + a * 62; c.globalAlpha = 1 - a; c.fillStyle = "#fff"; c.beginPath(); c.arc(px, y, 17, 0, 6.283); c.fill(); c.globalAlpha = 1; }
  }
  tunggu = .01; const mulai = (a, b) => { if (bola || tunggu > 0) return; const [x, y] = pusat(); if (b > H * .6) { tarik = [x, y]; asal = [a, b]; M.bunyi("geser"); } }; let asal = null;
  return { maju, gambar, ukur(w, h) { W = w; H = h; }, tekan: mulai, geser(a, b, turun) { if (!tarik || !turun) return; const [x, y] = pusat(); tarik = [x + a - asal[0], y + b - asal[1]]; }, lepas() { if (!tarik) return; const d = batasi(...tarik); tarik = null; tembak(...d); },
    get keadaan() { return { q, B, no, bola, tunggu }; }, coba(i) { const b = B.find(x => x.i === i); if (b && !(tunggu > 0)) jawab(b); } };
}
Ketapel.nama = "Ketapel"; Ketapel.cara = ["Tarik bolanya ke bawah, lalu lepaskan.", "Kenai balon yang membawa jawaban benar."];
