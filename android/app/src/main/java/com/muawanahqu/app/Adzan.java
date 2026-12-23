package com.muawanahqu.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

/** Alarm waktu sholat: hanya satu alarm terpasang (waktu berikutnya); setelah berbunyi, alarm sesudahnya dipasang. */
final class Adzan {
    /** Saluran notifikasi tidak bisa berganti suara setelah dibuat: naikkan angkanya bila berkas suara diganti. */
    static final String SALURAN = "adzan1";
    static final String KE = "ke", WAKTU = "waktu";
    private static final int ID = 501;

    private Adzan() { }

    static SharedPreferences simpanan(Context c) { return c.getSharedPreferences("adzan", Context.MODE_PRIVATE); }

    static boolean[] aktif(Context c) {
        SharedPreferences s = simpanan(c);
        boolean[] a = new boolean[Sholat.NAMA.length];
        for (int i = 0; i < a.length; i++) a[i] = s.getBoolean(Sholat.NAMA[i], true);
        return a;
    }

    static Uri suara(Context c) { return Uri.parse("android.resource://" + c.getPackageName() + "/" + R.raw.adzan); }

    static AudioAttributes atributSuara() {
        return new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
    }

    static void siapkanSaluran(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationChannel n = new NotificationChannel(SALURAN, "Adzan", NotificationManager.IMPORTANCE_HIGH);
        n.setDescription("Berbunyi saat masuk waktu sholat");
        n.setSound(suara(c), atributSuara());
        n.enableVibration(true);
        n.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        c.getSystemService(NotificationManager.class).createNotificationChannel(n);
    }

    static boolean bolehTepat(Context c) {
        return Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    static void pasang(Context c) { pasangSesudah(c, System.currentTimeMillis()); }

    static void pasangSesudah(Context c, long sesudah) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        long[] b = Sholat.berikut(sesudah, aktif(c));
        Intent i = new Intent(c, AdzanReceiver.class);
        if (b != null) i.putExtra(KE, (int) b[0]).putExtra(WAKTU, b[1]);
        PendingIntent p = PendingIntent.getBroadcast(c, 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (b == null) { am.cancel(p); return; }
        if (bolehTepat(c)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, b[1], p);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, b[1], p); // tanpa izin alarm tepat: bisa mundur beberapa menit
    }

    static void bunyikan(Context c, int ke) {
        siapkanSaluran(c);
        PendingIntent buka = PendingIntent.getActivity(c, 2, new Intent(c, com.google.androidbrowserhelper.trusted.LauncherActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder n = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, SALURAN)
            : new Notification.Builder(c).setSound(suara(c), atributSuara()).setPriority(Notification.PRIORITY_HIGH);
        n.setSmallIcon(R.drawable.ic_notif).setColor(c.getColor(R.color.hijau)).setContentTitle("Waktu " + Sholat.NAMA[ke] + " telah tiba")
            .setContentText("Metro, Lampung dan sekitarnya").setCategory(Notification.CATEGORY_ALARM)
            .setVisibility(Notification.VISIBILITY_PUBLIC).setAutoCancel(true).setContentIntent(buka);
        if (Build.VERSION.SDK_INT >= 26) n.setTimeoutAfter(30 * 60000L);
        c.getSystemService(NotificationManager.class).notify(ID, n.build());
    }

    static void hentikan(Context c) { c.getSystemService(NotificationManager.class).cancel(ID); }
}
