package com.muawanahqu.app;

import java.util.Calendar;
import java.util.GregorianCalendar;
import java.util.TimeZone;

/**
 * Jadwal sholat pondok (Metro, Lampung) memakai hitungan yang SAMA dengan src/sholat.js di aplikasi web (parameter Kemenag RI).
 * Kedua hitungan dibandingkan oleh test/sholat_android.mjs; ubah keduanya bersama-sama.
 */
final class Sholat {
    static final String[] NAMA = {"Subuh", "Zuhur", "Ashar", "Maghrib", "Isya"};
    static final TimeZone WIB = TimeZone.getTimeZone("GMT+07:00");
    private static final double LAT = -5.1131, LNG = 105.3067, ZONA = 7, TINGGI = 50;

    private Sholat() { }

    /** {deklinasi (rad), persamaan waktu (menit)} */
    private static double[] matahari(double jd) {
        double t = (jd - 2451545) / 36525;
        double l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
        double m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
        double e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
        double c = sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) + sin(2 * m) * (0.019993 - 0.000101 * t) + sin(3 * m) * 0.000289;
        double om = 125.04 - 1934.136 * t, lam = l0 + c - 0.00569 - 0.00478 * sin(om);
        double eps = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * cos(om);
        double dek = Math.asin(sin(eps) * sin(lam));
        double y = Math.pow(Math.tan(Math.toRadians(eps / 2)), 2);
        double eqt = 4 * Math.toDegrees(y * sin(2 * l0) - 2 * e * sin(m) + 4 * e * y * sin(m) * cos(2 * l0) - 0.5 * y * y * sin(4 * l0) - 1.25 * e * e * sin(2 * m));
        return new double[]{dek, eqt};
    }

    private static double sin(double d) { return Math.sin(Math.toRadians(d)); }
    private static double cos(double d) { return Math.cos(Math.toRadians(d)); }

    private static double jam(double jd0, Double h0, boolean pagi, double perkiraan) {
        double t = perkiraan;
        for (int i = 0; i < 3; i++) {
            double[] s = matahari(jd0 + (t - ZONA) / 24);
            double transit = 12 + ZONA - LNG / 15 - s[1] / 60;
            if (h0 == null) { t = transit; continue; }
            double c = (sin(h0) - sin(LAT) * Math.sin(s[0])) / (cos(LAT) * Math.cos(s[0]));
            double h = Math.toDegrees(Math.acos(Math.max(-1, Math.min(1, c)))) / 15;
            t = pagi ? transit - h : transit + h;
        }
        return t;
    }

    private static int naik(double j) { return (int) Math.ceil(j * 60 - 1e-6); }

    /** Menit sejak pukul 00.00 WIB, urut seperti NAMA. */
    static int[] menit(int tahun, int bulan, int hari) {
        Calendar k = new GregorianCalendar(TimeZone.getTimeZone("UTC"));
        k.clear();
        k.set(tahun, bulan - 1, hari);
        double jd0 = k.getTimeInMillis() / 864e5 + 2440587.5;
        double zuhur = jam(jd0, null, false, 12);
        double dek = matahari(jd0 + (zuhur - ZONA) / 24)[0];
        double asar = Math.toDegrees(Math.atan(1 / (1 + Math.tan(Math.abs(Math.toRadians(LAT) - dek)))));
        double aman = 2 / 60.0;
        return new int[]{
            naik(jam(jd0, -20.0, true, 4.5) + aman),
            naik(zuhur + 3 / 60.0),
            naik(jam(jd0, asar, false, 15) + aman),
            naik(jam(jd0, -0.8333 - 0.0347 * Math.sqrt(TINGGI), false, 18) + aman),
            naik(jam(jd0, -18.0, false, 19) + aman)
        };
    }

    /** Waktu sholat aktif pertama sesudah saat tertentu: {indeks NAMA, milidetik}; null bila semua dimatikan. */
    static long[] berikut(long sesudah, boolean[] aktif) {
        Calendar k = new GregorianCalendar(WIB);
        k.setTimeInMillis(sesudah);
        k.set(Calendar.HOUR_OF_DAY, 0); k.set(Calendar.MINUTE, 0); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
        for (int h = 0; h < 3; h++) {
            int[] m = menit(k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DAY_OF_MONTH));
            for (int i = 0; i < NAMA.length; i++) {
                long w = k.getTimeInMillis() + m[i] * 60000L;
                if (aktif[i] && w > sesudah) return new long[]{i, w};
            }
            k.add(Calendar.DAY_OF_MONTH, 1);
        }
        return null;
    }

    static String jamTeks(int menit) { return String.format(java.util.Locale.ROOT, "%02d.%02d", menit / 60 % 24, menit % 60); }

    /** Untuk uji: cetak jadwal satu tahun. */
    public static void main(String[] a) {
        Calendar k = new GregorianCalendar(WIB);
        k.clear(); k.set(Integer.parseInt(a[0]), 0, 1, 12, 0);
        int th = k.get(Calendar.YEAR);
        while (k.get(Calendar.YEAR) == th) {
            int b = k.get(Calendar.MONTH) + 1, d = k.get(Calendar.DAY_OF_MONTH);
            StringBuilder s = new StringBuilder(String.format(java.util.Locale.ROOT, "%d-%02d-%02d", th, b, d));
            for (int m : menit(th, b, d)) s.append(' ').append(m);
            System.out.println(s);
            k.add(Calendar.DAY_OF_MONTH, 1);
        }
    }
}
