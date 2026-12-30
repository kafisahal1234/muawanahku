"""Uji daftarkan.py dengan isian rekaan; tidak menulis berkas apa pun."""
import json, pathlib, plistlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import daftarkan as d

akar = pathlib.Path(__file__).resolve().parent.parent
a = d.baca_android(json.dumps({"project_info": {"project_id": d.PROYEK, "project_number": "1"}, "client": [
    {"client_info": {"mobilesdk_app_id": "1:1:android:lain", "android_client_info": {"package_name": "lain"}}, "api_key": [{"current_key": "x"}]},
    {"client_info": {"mobilesdk_app_id": "1:1:android:a", "android_client_info": {"package_name": d.PAKET}}, "api_key": [{"current_key": "kunci-contoh"}], "oauth_client": [{"client_id": "hp", "client_type": 1}, {"client_id": "web", "client_type": 3}]}]}))
assert (a["appId"], a["server"], a["sidik"]) == ("1:1:android:a", "web", True)
i = d.baca_ios(plistlib.dumps({"PROJECT_ID": d.PROYEK, "BUNDLE_ID": d.PAKET, "GOOGLE_APP_ID": "1:1:ios:a", "API_KEY": "k", "CLIENT_ID": "c", "REVERSED_CLIENT_ID": "balik.c"}))
t = d.tulis_dart((akar / "lib/pendaftaran.dart").read_text("utf-8"), a, i, True, False)
assert "appIdAndroid: '1:1:android:a'" in t and "googleServer: 'web'" in t and "pushIos: true" in t and "ai: false" in t
assert '<string name="google_app_id" translatable="false">1:1:android:a</string>' in d.xml_android(a)
p = d.plist_balik(d.plist_balik((akar / "ios/Runner/Info.plist").read_bytes(), "x"), "balik.c")
assert plistlib.loads(p)["CFBundleURLTypes"] == [{"CFBundleURLName": "google", "CFBundleURLSchemes": ["balik.c"]}]
print("lulus")
