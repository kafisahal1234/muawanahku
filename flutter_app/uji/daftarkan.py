#!/usr/bin/env python3
"""Memasang pendaftaran Firebase ke aplikasi HP. Langkah pemilik ada di PENDAFTARAN.md.

  python3 uji/daftarkan.py google-services.json [GoogleService-Info.plist] [--push-ios] [--ai]

Menulis lib/pendaftaran.dart, android/app/src/main/res/values/firebase.xml, dan alamat balik Google di ios/Runner/Info.plist.
Berkas unduhannya sendiri tidak perlu disimpan di repo."""
import json, pathlib, plistlib, re, sys
from xml.sax.saxutils import escape

PAKET, PROYEK = "com.muawanahqu.app.asli", "muawanahku-15687"


def baca_android(isi):
    d = json.loads(isi)
    info = d["project_info"]
    if info["project_id"] != PROYEK:
        sys.exit(f"Berkas ini milik proyek {info['project_id']}, bukan {PROYEK}.")
    k = next((c for c in d["client"] if c["client_info"]["android_client_info"]["package_name"] == PAKET), None)
    if not k:
        sys.exit(f"Tidak ada aplikasi {PAKET} di berkas ini. Nama paketnya harus sama persis.")
    web = [o["client_id"] for o in k.get("oauth_client", []) + k.get("services", {}).get("appinvite_service", {}).get("other_platform_oauth_client", []) if o.get("client_type") == 3]
    return {"appId": k["client_info"]["mobilesdk_app_id"], "kunci": k["api_key"][0]["current_key"], "server": web[0] if web else "",
            "sidik": any(o.get("client_type") == 1 for o in k.get("oauth_client", [])), "pengirim": info["project_number"], "gudang": info.get("storage_bucket", "")}


def baca_ios(isi):
    d = plistlib.loads(isi)
    if d["PROJECT_ID"] != PROYEK or d["BUNDLE_ID"] != PAKET:
        sys.exit("Berkas iPhone ini bukan untuk aplikasi MuawanahQu.")
    return {"appId": d["GOOGLE_APP_ID"], "kunci": d["API_KEY"], "client": d.get("CLIENT_ID", ""), "balik": d.get("REVERSED_CLIENT_ID", "")}


def tulis_dart(t, a, i, push_ios, ai):
    nilai = {"appIdAndroid": a["appId"], "kunciAndroid": a["kunci"], "googleServer": a["server"], "appIdIos": i.get("appId", ""), "kunciIos": i.get("kunci", ""), "googleIos": i.get("client", "")}
    for k, v in nilai.items():
        t, n = re.subn(rf"(    {k}: )'[^']*'", lambda m: f"{m[1]}'{v}'", t, count=1)
        assert n == 1, k
    for k, v in {"pushIos": push_ios, "ai": ai}.items():
        t, n = re.subn(rf"(    {k}: )(true|false)", lambda m: m[1] + str(v).lower(), t, count=1)
        assert n == 1, k
    return t


def xml_android(a):
    isi = {"google_app_id": a["appId"], "google_api_key": a["kunci"], "gcm_defaultSenderId": a["pengirim"], "project_id": PROYEK}
    return '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n' + "".join(f'    <string name="{k}" translatable="false">{escape(v)}</string>\n' for k, v in isi.items()) + "</resources>\n"


def plist_balik(b, balik):
    d = plistlib.loads(b)
    d["CFBundleURLTypes"] = [x for x in d.get("CFBundleURLTypes", []) if x.get("CFBundleURLName") != "google"] + [{"CFBundleURLName": "google", "CFBundleURLSchemes": [balik]}]
    return plistlib.dumps(d, sort_keys=False)


if __name__ == "__main__":
    akar = pathlib.Path(__file__).resolve().parent.parent
    berkas = [x for x in sys.argv[1:] if not x.startswith("--")]
    if not berkas:
        sys.exit(__doc__)
    a = baca_android(pathlib.Path(berkas[0]).read_text("utf-8"))
    i = baca_ios(pathlib.Path(berkas[1]).read_bytes()) if len(berkas) > 1 else {}
    p = akar / "lib/pendaftaran.dart"
    p.write_text(tulis_dart(p.read_text("utf-8"), a, i, "--push-ios" in sys.argv, "--ai" in sys.argv), "utf-8")
    (akar / "android/app/src/main/res/values/firebase.xml").write_text(xml_android(a), "utf-8")
    if i.get("balik"):
        p = akar / "ios/Runner/Info.plist"
        p.write_bytes(plist_balik(p.read_bytes(), i["balik"]))
    print("Terpasang. Notifikasi: ya. Google:", "ya" if a["server"] and a["sidik"] else "BELUM (nyalakan Google di Authentication dan isi sidik SHA-1, lalu unduh ulang berkasnya)")
