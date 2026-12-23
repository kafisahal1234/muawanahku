package com.muawanahqu.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AdzanReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        int ke = i.getIntExtra(Adzan.KE, -1);
        long waktu = i.getLongExtra(Adzan.WAKTU, 0), kini = System.currentTimeMillis();
        // alarm yang terlambat lebih dari 20 menit (HP mati) tidak dibunyikan lagi
        if (ke >= 0 && ke < Sholat.NAMA.length && Adzan.aktif(c)[ke] && kini - waktu < 20 * 60000L) Adzan.bunyikan(c, ke);
        Adzan.pasangSesudah(c, Math.max(kini, waktu));
    }
}
