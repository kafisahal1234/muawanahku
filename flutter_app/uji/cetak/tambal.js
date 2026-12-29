// Fungsi JavaScript baru yang dipakai vendor/pdf*.mjs tetapi belum ada di WebView HP lama. Harus dimuat sebelum keduanya.
const tambah = (o, isi) => { if (o) for (const k of Reflect.ownKeys(isi)) if (!(k in o)) Object.defineProperty(o, k, { value: isi[k], writable: true, configurable: true }); };
if (typeof globalThis.Iterator !== "function") {
  const I = function Iterator() { };
  I.prototype = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
  globalThis.Iterator = I;
}
tambah(Iterator.prototype, {
  *map(f) { let i = 0; for (const x of this) yield f(x, i++); },
  *filter(f) { let i = 0; for (const x of this) if (f(x, i++)) yield x; },
  *take(n) { if (n <= 0) return; for (const x of this) { yield x; if (--n <= 0) return; } },
  *drop(n) { for (const x of this) { if (n-- > 0) continue; yield x; } },
  *flatMap(f) { let i = 0; for (const x of this) yield* f(x, i++); },
  some(f) { let i = 0; for (const x of this) if (f(x, i++)) return true; return false; },
  every(f) { let i = 0; for (const x of this) if (!f(x, i++)) return false; return true; },
  find(f) { let i = 0; for (const x of this) if (f(x, i++)) return x; },
  forEach(f) { let i = 0; for (const x of this) f(x, i++); },
  reduce(f, ...a) { let i = 0, h = a[0], ada = a.length > 0; for (const x of this) { if (ada) h = f(h, x, i); else { h = x; ada = true; } i++; } return h; },
  toArray() { return [...this]; },
});
tambah(Promise, {
  withResolvers() { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; },
  try(f, ...a) { return new Promise(ok => ok(f(...a))); },
});
const sisip = {
  getOrInsert(k, v) { if (!this.has(k)) this.set(k, v); return this.get(k); },
  getOrInsertComputed(k, f) { if (!this.has(k)) this.set(k, f(k)); return this.get(k); },
};
tambah(Map.prototype, sisip); tambah(WeakMap.prototype, sisip);
tambah(Array.prototype, {
  findLast(f) { for (let i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return this[i]; },
  findLastIndex(f) { for (let i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return i; return -1; },
});
tambah(Math, { sumPrecise(l) { let n = 0; for (const x of l) n += x; return n; } });
tambah(URL, { parse(u, d) { try { return new URL(u, d); } catch (e) { return null; } } });
tambah(Uint8Array, { fromBase64(t) { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; } });
tambah(Uint8Array.prototype, {
  toBase64() { let s = ""; for (let i = 0; i < this.length; i += 0x8000) s += String.fromCharCode.apply(null, this.subarray(i, i + 0x8000)); return btoa(s); },
  toHex() { return Array.from(this, x => x.toString(16).padStart(2, "0")).join(""); },
});
if (globalThis.AbortSignal) tambah(AbortSignal, { any(l) { const c = new AbortController(); for (const s of l) { if (s.aborted) { c.abort(s.reason); break; } s.addEventListener("abort", () => c.abort(s.reason), { once: true }); } return c.signal; } });
if (globalThis.ReadableStream) tambah(ReadableStream.prototype, { [Symbol.asyncIterator]: async function* () { const r = this.getReader(); try { for (;;) { const { done, value } = await r.read(); if (done) return; yield value; } } finally { r.releaseLock(); } } });
const pindah = function (n = this.byteLength) { const b = new ArrayBuffer(n); new Uint8Array(b).set(new Uint8Array(this, 0, Math.min(n, this.byteLength))); return b; };
tambah(ArrayBuffer.prototype, { transfer: pindah, transferToFixedLength: pindah });
tambah(Array.prototype, {
  toSpliced(...a) { const l = [...this]; l.splice(...a); return l; },
  toSorted(f) { return [...this].sort(f); },
  toReversed() { return [...this].reverse(); },
});
tambah(Set.prototype, {
  intersection(o) { return new Set([...this].filter(x => o.has(x))); },
  union(o) { return new Set([...this, ...o.keys()]); },
  difference(o) { return new Set([...this].filter(x => !o.has(x))); },
});
for (const K of [globalThis.Response, globalThis.Blob]) if (K) tambah(K.prototype, { async bytes() { return new Uint8Array(await this.arrayBuffer()); } });
