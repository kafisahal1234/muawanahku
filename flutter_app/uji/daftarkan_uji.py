"""Uji daftarkan.py dengan isian rekaan; tidak menulis berkas apa pun."""
import json, pathlib, plistlib, sys, tempfile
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
with tempfile.TemporaryDirectory() as f:
    f = pathlib.Path(f)
    for x in ("android/app/src/main/res/drawable", "android/app/src/main/res/values", "ios/Runner", "ios/Runner.xcodeproj"):
        (f / x).mkdir(parents=True)
    m, info, pbx = f / "android/app/src/main/AndroidManifest.xml", f / "ios/Runner/Info.plist", f / "ios/Runner.xcodeproj/project.pbxproj"
    m.write_text('<manifest>\n    <uses-permission android:name="android.permission.INTERNET"/>\n    <application></application>\n</manifest>')
    info.write_bytes(plistlib.dumps({"CFBundleName": "x"}))
    pbx.write_text("INFOPLIST_FILE = Runner/Info.plist;\n" * 3)
    d.platform(f, None)
    assert not (f / "android/app/src/main/res/values/firebase.xml").exists() and "CFBundleURLTypes" not in plistlib.loads(info.read_bytes())
    for _ in range(2):  # diulang tidak menggandakan apa pun
        d.platform(f, {"android": a, "ios": i, "pushIos": True, "ai": False})
    s = m.read_text()
    assert s.count("POST_NOTIFICATIONS") == 1 and s.count("auto_init") == 1
    x = plistlib.loads(info.read_bytes())
    assert x["CFBundleURLTypes"] == [{"CFBundleURLName": "google", "CFBundleURLSchemes": ["balik.c"]}] and x["FirebaseMessagingAutoInitEnabled"] is False
    assert pbx.read_text().count("CODE_SIGN_ENTITLEMENTS") == 3
print("lulus")
