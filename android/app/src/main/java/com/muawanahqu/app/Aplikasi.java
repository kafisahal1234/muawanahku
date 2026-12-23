package com.muawanahqu.app;

import android.app.Application;

/** Setiap aplikasi dibuka, alarm adzan berikutnya dipastikan terpasang. */
public class Aplikasi extends Application {
    @Override public void onCreate() {
        super.onCreate();
        Adzan.siapkanSaluran(this);
        Adzan.pasang(this);
    }
}
