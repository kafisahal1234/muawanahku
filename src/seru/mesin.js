// Mesin permainan bergerak Games Islami (Lari, Ketapel, Gelembung, Menara): satu kanvas, satu putaran gambar, papan skor, kartu soal, dan petunjuk.
// Sengaja tidak memakai Preact atau bagian lain aplikasi, supaya kode yang sama dipakai di web dan di aplikasi HP (flutter_app/uji/seru.mjs).
// Yang dibutuhkan dari luar lewat `o`: gambar (nama → alamat), soal(n) → [{t, kutip, opsi: [teks], benar, j, s, kunci}], bunyi(nama, i), baca(teks), getar(ms), selesai(hasil), keluar(), rekor, ke, tenang, adik.
import { LETAK } from "./letak.js";
import { GAYA } from "./gaya.js";

export const jepit = (x, a, b) => Math.max(a, Math.min(b, x)), antara = (a, b, t) => a + (b - a) * t, acakAngka = (a, b) => a + Math.random() * (b - a), pilihAcak = l => l[Math.floor(Math.random() * l.length)];
export const halus = t => t * t * (3 - 2 * t);
const el = (tag, kelas, isi) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (isi !== undefined) e.textContent = isi; return e; };
const _gb = {};
const muatGambar = u => _gb[u] || (_gb[u] = new Promise(ya => { const g = new Image(); g.onload = () => ya(g); g.onerror = () => { delete _gb[u]; ya(null); }; g.src = u; }));

/** memasang satu permainan di dalam `host`; mengembalikan { tutup, jeda } */
export function pasang(host, buat, o) {
  if (!document.getElementById("seru-gaya")) { const s = el("style"); s.id = "seru-gaya"; s.textContent = GAYA; document.head.appendChild(s); }
  const akar = el("div", "sr" + (o.adik ? " adik" : "")), kv = el("canvas", "sr-kv"), c = kv.getContext("2d"); host.appendChild(akar); akar.appendChild(kv);
  const atas = el("div", "sr-atas"), tutupB = el("button", "sr-x"), skorE = el("output", "sr-skor", "0"), sisiE = el("span", "sr-sisi"); tutupB.type = "button"; tutupB.setAttribute("aria-label", "Berhenti bermain"); tutupB.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'; atas.append(tutupB, skorE, sisiE); akar.appendChild(atas);
  const soalE = el("div", "sr-soal"); soalE.hidden = true; soalE.setAttribute("aria-live", "polite"); akar.appendChild(soalE); const kabarE = el("div", "sr-kabar"); kabarE.setAttribute("role", "status"); akar.appendChild(kabarE);
  let W = 0, H = 0, D = 1, lalu = 0, hidup = true, jeda = true, raf = 0, skor = 0, tampilSkor = 0, guncang = 0, P = [], jdKabar = 0, lembar = null, lari = null, G = null;
  const M = {
    c, o, akar, soalE, get W() { return W; }, get H() { return H; }, get skor() { return skor; }, gb: {},
    bunyi: (n, i) => { try { o.bunyi && o.bunyi(n, i || 0); } catch (e) { } }, getar: n => { try { o.getar && o.getar(n); } catch (e) { } }, baca: t => { try { o.baca && o.baca(t); } catch (e) { } },
    tambah(n) { skor = Math.max(0, skor + n); }, sisi(t) { if (sisiE.textContent !== t) sisiE.textContent = t; },
    /** benda dari lembar gambar 3D; (x, y) = tengah bawah, t = tinggi dalam piksel */
    benda(n, x, y, t, a = 1, putar = 0, lebar = 1) { const L = LETAK[n], g = M.gb.benda; if (!g || !L || t < 1) return; const w = t * L[2] / L[3] * lebar; if (x + w / 2 < 0 || x - w / 2 > W) return; if (a < 1) c.globalAlpha = a; if (putar) { c.save(); c.translate(x, y - t / 2); c.rotate(putar); c.drawImage(g, L[0], L[1], L[2], L[3], -w / 2, -t / 2, w, t); c.restore(); } else c.drawImage(g, L[0], L[1], L[2], L[3], x - w / 2, y - t, w, t); if (a < 1) c.globalAlpha = 1; },
    tinggi: n => (LETAK[n] || [0, 0, 1, 1, 1])[4],
    kotak(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); },
    /** teks di tengah kotak, mengecil dan turun baris sendiri */
    tulis(t, x, y, w, h, besar, warna, tebal = 800) { let u = Math.max(8, besar), b; for (; u > 7; u--) { c.font = `${tebal} ${u}px "Plus Jakarta Sans", system-ui, sans-serif`; b = []; let k = ""; for (const s of String(t).split(" ")) { const n = k ? k + " " + s : s; if (c.measureText(n).width > w && k) { b.push(k); k = s; } else k = n; } b.push(k); if (b.length * u * 1.16 <= h && b.every(s => c.measureText(s).width <= w)) break; } c.fillStyle = warna; c.textAlign = "center"; c.textBaseline = "middle"; b.forEach((s, i) => c.fillText(s, x, y + (i - (b.length - 1) / 2) * u * 1.16)); },
    /** percikan: benda kecil yang terlempar lalu memudar */
    percik(x, y, n, warna, kuat = 260, besar = 5) { if (o.tenang) n = Math.min(n, 4); for (let i = 0; i < n && P.length < 160; i++) { const a = Math.random() * 6.283, v = kuat * acakAngka(.35, 1); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - kuat * .3, u: 0, l: acakAngka(.45, .95), r: besar * acakAngka(.6, 1.3), w: Array.isArray(warna) ? pilihAcak(warna) : warna }); } },
    naik(t, x, y, warna = "#fff") { P.push({ x, y, vx: 0, vy: -70, u: 0, l: 1, t, w: warna }); },
    guncang(n) { if (!o.tenang) guncang = Math.max(guncang, n); },
    kabar(t, jenis = "", lama = 1500) { clearTimeout(jdKabar); kabarE.className = "sr-kabar " + jenis; kabarE.textContent = t; void kabarE.offsetWidth; kabarE.classList.add("on"); jdKabar = setTimeout(() => kabarE.classList.remove("on"), lama); },
    /** kartu soal di atas permainan; onPilih(i) bila jawabannya ditekan */
    soal(q, onPilih) {
      soalE.textContent = ""; if (!q) { soalE.hidden = true; return; } soalE.hidden = false; const p = el("p", q.t.length + (q.kutip || "").length > 70 ? "pj" : "", q.t); soalE.appendChild(p); if (q.kutip) soalE.appendChild(el("blockquote", "", q.kutip));
      if (onPilih) { const r = el("div", "sr-opsi n" + q.opsi.length); q.opsi.forEach((t, i) => { const b = el("button", t.length > 22 ? "pj" : "", t); b.type = "button"; b.addEventListener("pointerdown", e => e.stopPropagation()); b.addEventListener("click", () => onPilih(i)); r.appendChild(b); }); soalE.appendChild(r); }
    },
    tandai(i, kelas) { const b = soalE.querySelectorAll(".sr-opsi button")[i]; if (b) b.classList.add(kelas); }, sorot(i) { soalE.querySelectorAll(".sr-opsi button").forEach((b, n) => b.classList.toggle("kini", n === i)); },
    /** soal yang menghentikan permainan sebentar; hasilnya benar atau tidak */
    tanya(q, kepala) { return new Promise(ya => {
      jeda = true; const l = lembar = el("div", "sr-lembar"), k = el("div", "sr-kartu"); k.appendChild(el("small", "", kepala)); k.appendChild(el("h2", "", q.t)); if (q.kutip) k.appendChild(el("blockquote", "", q.kutip)); const r = el("div", "sr-daftar"); M.baca(q.t); let sudah = false;
      q.opsi.forEach((t, i) => { const b = el("button", "", t); b.type = "button"; b.onclick = () => { if (sudah) return; sudah = true; const ok = i === q.benar; b.classList.add(ok ? "ok" : "no"); r.children[q.benar].classList.add("ok"); M.bunyi(ok ? "benar" : "salah"); M.getar(ok ? 14 : 24); if (o.jawab) o.jawab(q, ok); if (q.j) k.appendChild(el("p", "sr-j", q.j)); const n = el("button", "sr-go", "Lanjut"); n.type = "button"; n.onclick = () => { l.remove(); lembar = null; lanjut(); ya(ok); }; k.appendChild(n); n.focus({ preventScroll: true }); k.scrollTop = k.scrollHeight; }; r.appendChild(b); });
      k.appendChild(r); l.appendChild(k); akar.appendChild(l); }); },
    selesai(x) { if (!hidup || M.tamat) return; M.tamat = true; M.soal(null); setTimeout(() => { if (hidup) { jeda = true; o.selesai({ skor: Math.round(skor), ...x }); } }, x.tunggu || 900); },
  };
  const ukur = () => { const r = akar.getBoundingClientRect(); W = Math.max(200, r.width); H = Math.max(260, r.height); D = Math.min(2, window.devicePixelRatio || 1); kv.width = Math.round(W * D); kv.height = Math.round(H * D); if (G && G.ukur) G.ukur(W, H); if (G && jeda) gambar(); };
  const gambar = () => { c.setTransform(D, 0, 0, D, 0, 0); if (guncang > .2) c.translate(acakAngka(-guncang, guncang), acakAngka(-guncang, guncang)); G.gambar(c);
    for (const p of P) { const a = 1 - p.u / p.l; c.globalAlpha = jepit(a * 1.6, 0, 1); if (p.t) { c.font = '900 22px "Plus Jakarta Sans", system-ui, sans-serif'; c.textAlign = "center"; c.lineWidth = 4; c.strokeStyle = "rgba(15,40,35,.55)"; c.strokeText(p.t, p.x, p.y); c.fillStyle = p.w; c.fillText(p.t, p.x, p.y); } else { c.fillStyle = p.w; c.beginPath(); c.arc(p.x, p.y, p.r * (.4 + a * .6), 0, 6.283); c.fill(); } } c.globalAlpha = 1; };
  const putar = t => { if (!hidup) return; raf = requestAnimationFrame(putar); const dt = Math.min(.04, (t - lalu) / 1000 || 0); lalu = t; if (jeda) return; G.maju(dt); for (const p of P) { p.u += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.t) p.vy += 520 * dt; } P = P.filter(p => p.u < p.l); guncang *= Math.pow(.002, dt);
    if (tampilSkor !== skor) { tampilSkor += Math.ceil(Math.abs(skor - tampilSkor) * .2) * Math.sign(skor - tampilSkor); if (Math.abs(skor - tampilSkor) < 1) tampilSkor = skor; skorE.textContent = Math.round(tampilSkor).toLocaleString("id-ID"); } gambar(); };
  const lanjut = () => { jeda = false; lalu = performance.now(); };
  const titik = e => { const r = kv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  kv.addEventListener("pointerdown", e => { if (jeda) return; try { kv.setPointerCapture(e.pointerId); } catch (x) { } lari = e.pointerId; if (G.tekan) G.tekan(...titik(e)); }); kv.addEventListener("pointermove", e => { if (!jeda && G.geser && (lari === e.pointerId || e.pointerType === "mouse")) G.geser(...titik(e), lari === e.pointerId); });
  const lepas = e => { if (lari !== e.pointerId) return; lari = null; if (!jeda && G.lepas) G.lepas(...titik(e)); }; kv.addEventListener("pointerup", lepas); kv.addEventListener("pointercancel", lepas);
  const tombol = e => { if (jeda || e.ctrlKey || e.metaKey || e.altKey || !G.tombol) return; if (G.tombol(e.key)) e.preventDefault(); }; window.addEventListener("keydown", tombol);
  const sembunyi = () => { if (document.hidden && !jeda && !M.tamat) berhentiSebentar(); }; document.addEventListener("visibilitychange", sembunyi);
  function berhentiSebentar() { if (lembar || M.tamat) return; jeda = true; const l = lembar = el("div", "sr-lembar"), k = el("div", "sr-kartu kecil"); k.appendChild(el("h2", "", "Istirahat dulu?")); const a = el("button", "sr-go", "Lanjut main"), b = el("button", "sr-dua", "Selesai"); a.type = b.type = "button"; a.onclick = () => { l.remove(); lembar = null; lanjut(); }; b.onclick = () => o.keluar(); k.append(a, b); l.appendChild(k); akar.appendChild(l); a.focus({ preventScroll: true }); }
  tutupB.onclick = () => { if (lembar && !lembar.dataset.awal) return; if (lembar) o.keluar(); else berhentiSebentar(); };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(ukur) : null; if (ro) ro.observe(akar); else window.addEventListener("resize", ukur);
  M.siap = Promise.all([muatGambar(o.gambar("main")).then(g => { M.gb.benda = g; }), ...(buat.gambar || []).map(n => muatGambar(o.gambar(n)).then(g => { M.gb[n] = g; }))]).then(() => {
    if (!hidup) return; ukur(); G = buat(M); ukur(); gambar(); if (o.langsung) { lanjut(); raf = requestAnimationFrame(putar); return; }
    const l = lembar = el("div", "sr-lembar awal"), k = el("div", "sr-kartu kecil"); l.dataset.awal = "1"; k.appendChild(el("h2", "", buat.nama)); const u = el("ul"); for (const t of buat.cara) u.appendChild(el("li", "", t)); k.appendChild(u); if (o.rekor) k.appendChild(el("p", "sr-rekor", `Rekormu ${o.rekor.toLocaleString("id-ID")}`)); const a = el("button", "sr-go", "Mulai"); a.type = "button"; a.onclick = () => { M.bunyi("mulai"); l.remove(); lembar = null; lanjut(); }; k.appendChild(a); l.appendChild(k); akar.appendChild(l); a.focus({ preventScroll: true }); raf = requestAnimationFrame(putar);
  });
  return { M, get G() { return G; }, tutup() { hidup = false; cancelAnimationFrame(raf); clearTimeout(jdKabar); if (ro) ro.disconnect(); else window.removeEventListener("resize", ukur); window.removeEventListener("keydown", tombol); document.removeEventListener("visibilitychange", sembunyi); akar.remove(); } };
}
/** langit bertingkat warna, sekali dihitung per ukuran */
export function langit(c, W, H, w) { const g = c.createLinearGradient(0, 0, 0, H); w.forEach((x, i) => g.addColorStop(i / (w.length - 1), x)); c.fillStyle = g; c.fillRect(-8, -8, W + 16, H + 16); }
/** bukit lembut di kejauhan */
export function bukit(c, W, y, t, warna, geser, n = 1) { c.fillStyle = warna; c.beginPath(); c.moveTo(-10, y + 4); for (let x = -10; x <= W + 10; x += 12) { const a = (x + geser) * .0062 * n; c.lineTo(x, y - t * (.45 + .32 * Math.sin(a) + .2 * Math.sin(a * 2.3 + 1.7))); } c.lineTo(W + 10, y + 4); c.fill(); }
/** persediaan soal: diambil satu per satu, minta lagi bila habis */
export function antreSoal(o) { let l = []; return () => { if (!l.length) l = (o.soal(12) || []).slice(); return l.shift() || null; }; }
