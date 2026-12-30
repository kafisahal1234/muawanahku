#!/usr/bin/env python3
"""Memasang pendaftaran Firebase ke aplikasi HP. Langkah pemilik ada di PENDAFTARAN.md.

  python3 uji/daftarkan.py google-services.json [GoogleService-Info.plist] [--push-ios] [--ai] [--google]
      menulis lib/pendaftaran.dart dan uji/pendaftaran.json; kedua berkas unduhannya tidak perlu disimpan di repo.
  python3 uji/daftarkan.py --platform
      dipanggil siapkan.sh: menyesuaikan folder android/ dan ios/ yang baru dibuat."""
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


def tulis_dart(t, a, i, push_ios, ai, google=True):
    nilai = {"appIdAndroid": a["appId"], "kunciAndroid": a["kunci"], "googleServer": a["server"] if a["sidik"] and google else "", "appIdIos": i.get("appId", ""), "kunciIos": i.get("kunci", ""), "googleIos": i.get("client", "")}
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


IKON = """<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="#FFFFFFFF" android:pathData="M12,2c0.8,2.6 6,4.4 6,8.6c0,1 -0.3,1.8 -0.8,2.4H6.8C6.3,12.4 6,11.6 6,10.6C6,6.4 11.2,4.6 12,2zM4,14h16v8h-5v-3a3,3 0,0 0,-6 0v3H4z" />
</vector>
"""
WARNA = """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="notif">#0B5D3B</color>
    <string name="fcm_fallback_notification_channel_label">Pengingat dan info pondok</string>
</resources>
"""
META = """    <!-- alamat notifikasi HP hanya dibuat sesudah aplikasi didaftarkan dan akun masuk (lib/push.dart) -->
        <meta-data android:name="firebase_messaging_auto_init_enabled" android:value="false"/>
        <meta-data android:name="firebase_analytics_collection_enabled" android:value="false"/>
        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_notif"/>
        <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@color/notif"/>
    </application>"""
HAK_IOS = """<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>aps-environment</key><string>development</string></dict></plist>
"""


def platform(akar, d):
    """d = isi pendaftaran.json, atau None selama aplikasi belum didaftarkan."""
    res = akar / "android/app/src/main/res"
    (res / "drawable/ic_notif.xml").write_text(IKON, "utf-8")
    (res / "values/warna.xml").write_text(WARNA, "utf-8")
    p = akar / "android/app/src/main/AndroidManifest.xml"
    s = p.read_text("utf-8")
    if "messaging_auto_init" not in s:
        s = s.replace("</application>", META, 1).replace("<uses-permission ", '<uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>\n    <uses-permission ', 1)
        assert s.count("POST_NOTIFICATIONS") == 1 and s.count("messaging_auto_init") == 1
        p.write_text(s, "utf-8")
    p = akar / "ios/Runner/Info.plist"
    isi = plistlib.loads(p.read_bytes())
    isi["FirebaseMessagingAutoInitEnabled"] = False
    p.write_bytes(plistlib.dumps(isi, sort_keys=False))
    if not d:
        return
    (res / "values/firebase.xml").write_text(xml_android(d["android"]), "utf-8")
    if d["ios"].get("balik"):
        p.write_bytes(plist_balik(p.read_bytes(), d["ios"]["balik"]))
    if d["pushIos"]:
        (akar / "ios/Runner/Runner.entitlements").write_text(HAK_IOS, "utf-8")
        x = akar / "ios/Runner.xcodeproj/project.pbxproj"
        s = x.read_text("utf-8")
        if "CODE_SIGN_ENTITLEMENTS" not in s:
            x.write_text(s.replace("INFOPLIST_FILE = Runner/Info.plist;", "CODE_SIGN_ENTITLEMENTS = Runner/Runner.entitlements;\n\t\t\t\tINFOPLIST_FILE = Runner/Info.plist;"), "utf-8")


if __name__ == "__main__":
    akar = pathlib.Path(__file__).resolve().parent.parent
    simpan = akar / "uji/pendaftaran.json"
    if "--platform" in sys.argv:
        platform(akar, json.loads(simpan.read_text("utf-8")) if simpan.exists() else None)
        sys.exit()
    berkas = [x for x in sys.argv[1:] if not x.startswith("--")]
    if not berkas:
        sys.exit(__doc__)
    a = baca_android(pathlib.Path(berkas[0]).read_text("utf-8"))
    i = baca_ios(pathlib.Path(berkas[1]).read_bytes()) if len(berkas) > 1 else {}
    p, push_ios, ai = akar / "lib/pendaftaran.dart", "--push-ios" in sys.argv, "--ai" in sys.argv
    p.write_text(tulis_dart(p.read_text("utf-8"), a, i, push_ios, ai, "--google" in sys.argv), "utf-8")
    simpan.write_text(json.dumps({"android": a, "ios": i, "pushIos": push_ios, "ai": ai}, indent=1) + "\n", "utf-8")
    print("Terpasang. Notifikasi: ya. Google:", ("ya" if "--google" in sys.argv else "siap, belum dinyalakan (--google)") if a["server"] and a["sidik"] else "BELUM (nyalakan Google di Authentication dan isi sidik SHA-1, lalu unduh ulang berkasnya)")
