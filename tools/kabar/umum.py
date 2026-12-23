"""Bersama: membaca salinan kabar umum (mk_publik, memang terbuka untuk tamu). HANYA membaca."""
import hashlib, json, re, urllib.request
VERSI_GAMBAR = "1"  # naikkan bila bentuk gambar pratinjau berubah → semua gambar dibuat ulang
SITUS = "https://login.muawanahqu.com/"
_c = open("src/cloud.js", encoding="utf-8").read()
KUNCI = re.search(r'apiKey: "(AIza[\w-]+)"', _c).group(1)
DB = "https://firestore.googleapis.com/v1/projects/muawanahku-15687/databases/(default)/documents"
ID_AMAN = re.compile(r"^[A-Za-z0-9_-]{3,90}$")

def _nilai(v):
    k, x = next(iter(v.items()))
    if k == "integerValue": return int(x)
    if k == "arrayValue": return [_nilai(i) for i in x.get("values", [])]
    if k == "mapValue": return {a: _nilai(b) for a, b in x.get("fields", {}).items()}
    return x
def _dok(d): return {k: _nilai(v) for k, v in d.get("fields", {}).items()}
def _minta(url, isi=None):
    r = urllib.request.Request(url + ("&" if "?" in url else "?") + "key=" + KUNCI, data=json.dumps(isi).encode() if isi else None, headers={"content-type": "application/json"})
    return json.load(urllib.request.urlopen(r, timeout=40))

def kabar(n):
    """n posting terbaru (terbaru di atas), tanpa poster geser Beranda."""
    q = {"structuredQuery": {"from": [{"collectionId": "mk_publik"}], "orderBy": [{"field": {"fieldPath": "waktu"}, "direction": "DESCENDING"}], "limit": n}}
    l = [_dok(x["document"]) for x in _minta(DB + ":runQuery", q) if "document" in x]
    return [x for x in l if x.get("tipe") != "slide" and not str(x.get("id", "")).startswith("milad-santri-") and x.get("waktu", 0) > 0 and ID_AMAN.match(str(x.get("id", "")))]
def foto(ref): return _dok(_minta(DB + "/mk_publikFoto/" + ref))
def sidik(x):
    s = {k: x.get(k) for k in ("tipe", "judul", "isi", "nama", "ayah", "juz", "label", "tglLabel", "poster", "fotoRef")}
    s["foto1"] = (x.get("fotos") or [None])[0]; s["v"] = VERSI_GAMBAR
    return hashlib.sha1(json.dumps(s, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:10]
