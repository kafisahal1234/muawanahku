package com.muawanahqu.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** HP dinyalakan ulang, jam diubah, atau aplikasi diperbarui: alarm hilang, jadi dipasang lagi. */
public class PasangUlang extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { Adzan.pasang(c); }
}
