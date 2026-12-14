package com.antihologram.app;

import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** Kapan aplikasi terakhir berhenti tampil (dipakai HomeActivity). */
    static volatile long lastPausedAt = 0L;
    /** Apakah aplikasi sedang berjalan (dipakai pengaman launcher). */
    static volatile boolean alive = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        HomeActivity.noteMainStart(this);
        registerPlugin(AhWidgetPlugin.class);
        registerOptional("com.antihologram.app.AhLitePlugin"); // hanya ada di edisi LIFE OS
        super.onCreate(savedInstanceState);
        alive = true;

        // Ukuran tampilan (LIFE OS) memakai lebar viewport dari tag meta; pastikan WebView menghormati tag itu.
        // Dengan meta bawaan (width=device-width) tampilannya sama seperti sebelumnya.
        try {
            WebView web = getBridge() != null ? getBridge().getWebView() : null;
            if (web != null) web.getSettings().setUseWideViewPort(true);
        } catch (Exception ignored) {
        }

        // Tombol Back: tutup jendela/laci di aplikasi dulu. Kalau tidak ada yang ditutup:
        // sebagai launcher tetap di sini; sebagai aplikasi biasa pindah ke belakang (tidak ditutup).
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                onBack();
            }
        });
    }

    /** Plugin khusus edisi: didaftarkan kalau kelasnya ikut dibangun. */
    @SuppressWarnings("unchecked")
    private void registerOptional(String className) {
        try {
            registerPlugin((Class<? extends com.getcapacitor.Plugin>) Class.forName(className));
        } catch (Throwable ignored) {
        }
    }

    private void onBack() {
        WebView wv = getBridge() != null ? getBridge().getWebView() : null;
        if (wv == null) {
            leave();
            return;
        }
        wv.evaluateJavascript(
                "(function(){try{return window.AH_back&&window.AH_back()?'1':'0'}catch(e){return '0'}})()",
                value -> {
                    if (!"\"1\"".equals(value)) leave();
                });
    }

    private void leave() {
        if (!AhWidgetPlugin.isDefaultHome(this)) moveTaskToBack(true);
    }

    @Override
    public void onPause() {
        super.onPause();
        lastPausedAt = SystemClock.elapsedRealtime();
    }

    @Override
    public void onDestroy() {
        alive = false;
        super.onDestroy();
    }
}
