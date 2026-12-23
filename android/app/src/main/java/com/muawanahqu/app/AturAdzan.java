package com.muawanahqu.app;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;

import java.util.Calendar;
import java.util.GregorianCalendar;

/** Pengaturan adzan: nyala/mati per waktu, coba bunyi, dan izin yang masih kurang. */
public class AturAdzan extends Activity {
    private LinearLayout isi;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        ScrollView gulir = new ScrollView(this);
        gulir.setFillViewport(true);
        gulir.setClipToPadding(false);
        isi = new LinearLayout(this);
        isi.setOrientation(LinearLayout.VERTICAL);
        isi.setPadding(dp(16), dp(16), dp(16), dp(16));   // tetap ada walau sistem sudah mengurus tepi layar sendiri
        gulir.addView(isi);
        gulir.setOnApplyWindowInsetsListener((v, w) -> {
            v.setPadding(w.getSystemWindowInsetLeft(), w.getSystemWindowInsetTop(), w.getSystemWindowInsetRight(), w.getSystemWindowInsetBottom());
            return w;
        });
        setContentView(gulir);
        boolean gelap = (getResources().getConfiguration().uiMode & 0x30) == 0x20;
        if (!gelap) gulir.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));
        getWindow().setStatusBarColor(getColor(R.color.latar));
        getWindow().setNavigationBarColor(getColor(R.color.latar));
    }

    @Override protected void onResume() { super.onResume(); Adzan.pasang(this); gambar(); }

    @Override public void onRequestPermissionsResult(int kode, String[] izin, int[] hasil) {
        super.onRequestPermissionsResult(kode, izin, hasil);
        // sudah pernah ditolak: sistem tidak menampilkan pertanyaan lagi, buka pengaturannya
        if (hasil.length > 0 && hasil[0] != PackageManager.PERMISSION_GRANTED && !shouldShowRequestPermissionRationale(izin[0])) bukaNotifikasi();
        gambar();
    }

    private void gambar() {
        isi.removeAllViews();
        teks(isi, "Adzan", 26, R.color.tulisan, true, 0);
        teks(isi, "Berbunyi saat masuk waktu sholat di Metro, Lampung, juga ketika aplikasi ditutup.", 15, R.color.redup, false, 4);

        boolean notif = getSystemService(NotificationManager.class).areNotificationsEnabled();
        if (!notif) peringatan("Notifikasi belum diizinkan, jadi adzan belum bisa berbunyi.", "Izinkan notifikasi", v -> {
            if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1); else bukaNotifikasi();
        });
        if (Build.VERSION.SDK_INT >= 31 && !Adzan.bolehTepat(this)) peringatan("Izin alarm belum ada, jadi adzan bisa terlambat beberapa menit.", "Izinkan alarm",
            v -> buka(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()))));

        LinearLayout kartu = kartu();
        Calendar k = new GregorianCalendar(Sholat.WIB);
        int[] m = Sholat.menit(k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DAY_OF_MONTH));
        boolean[] aktif = Adzan.aktif(this);
        for (int i = 0; i < Sholat.NAMA.length; i++) {
            final String nama = Sholat.NAMA[i];
            LinearLayout baris = new LinearLayout(this);
            baris.setGravity(Gravity.CENTER_VERTICAL);
            baris.setMinimumHeight(dp(56));
            TextView jam = teks(baris, Sholat.jamTeks(m[i]), 18, R.color.redup, false, 0);
            jam.setMinWidth(dp(72));
            Switch s = new Switch(this);
            s.setText(nama);
            s.setTextSize(17);
            s.setTextColor(getColor(R.color.tulisan));
            s.setChecked(aktif[i]);
            s.setOnCheckedChangeListener((v, nyala) -> { Adzan.simpanan(this).edit().putBoolean(nama, nyala).apply(); Adzan.pasang(this); });
            baris.addView(s, new LinearLayout.LayoutParams(0, dp(56), 1));
            kartu.addView(baris);
        }

        Button coba = tombol(isi, "Coba bunyikan", 16, true);
        coba.setEnabled(notif);
        coba.setOnClickListener(v -> Adzan.bunyikan(this, 0));
        tombol(isi, "Hentikan bunyi", 8, false).setOnClickListener(v -> Adzan.hentikan(this));
        teks(isi, "Volume mengikuti volume alarm HP.", 14, R.color.redup, false, 12);
    }

    private void bukaNotifikasi() {
        buka(Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())
            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
    }

    private void buka(Intent i) { try { startActivity(i); } catch (RuntimeException e) { startActivity(new Intent(Settings.ACTION_SETTINGS)); } }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    private LinearLayout kartu() {
        LinearLayout k = new LinearLayout(this);
        k.setOrientation(LinearLayout.VERTICAL);
        k.setBackgroundResource(R.drawable.kartu);
        k.setPadding(dp(16), dp(8), dp(16), dp(8));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.topMargin = dp(16);
        isi.addView(k, p);
        return k;
    }

    private TextView teks(LinearLayout ke, String t, int sp, int warna, boolean tebal, int atas) {
        TextView v = new TextView(this);
        v.setText(t);
        v.setTextSize(sp);
        v.setTextColor(getColor(warna));
        if (tebal) v.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
        p.topMargin = dp(atas);
        ke.addView(v, p);
        return v;
    }

    private Button tombol(LinearLayout ke, String t, int atas, boolean utama) {
        Button b = new Button(this);
        b.setText(t);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTextColor(getColorStateList(utama ? R.color.tombol_teks : R.color.tombol_kedua_teks));
        b.setBackgroundResource(utama ? R.drawable.tombol : R.drawable.tombol_kedua);
        b.setStateListAnimator(null);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(52));
        p.topMargin = dp(atas);
        ke.addView(b, p);
        return b;
    }

    private void peringatan(String t, String aksi, View.OnClickListener l) {
        LinearLayout k = kartu();
        teks(k, t, 15, R.color.peringatan, false, 8);
        tombol(k, aksi, 8, true).setOnClickListener(l);
    }
}
