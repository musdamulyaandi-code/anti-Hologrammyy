package com.antihologram.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Typeface;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Layar utama (Home) saat ANTI-HOLOGRAM dipilih sebagai launcher.
 * Setiap kali tombol Home ditekan, aktivitas ini langsung membuka ANTI-HOLOGRAM (MainActivity),
 * sehingga hanya ada satu salinan aplikasi yang berjalan.
 * Pengaman: kalau ANTI-HOLOGRAM gagal terbuka berkali-kali, tampil tombol darurat
 * (buka lagi atau ganti launcher) supaya HP tidak terjebak.
 */
public class HomeActivity extends Activity {
    static final String PREFS = "ah_launcher";
    private LinearLayout panel;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        int pad = dp(28);
        panel.setPadding(pad, pad, pad, pad);
        panel.setBackgroundColor(0xFFFDF0E4);

        TextView title = new TextView(this);
        title.setText("ANTI-HOLOGRAM");
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        title.setTypeface(Typeface.create("serif-monospace", Typeface.BOLD));
        title.setTextColor(0xFF3A2C27);
        title.setGravity(Gravity.CENTER);
        panel.addView(title);

        TextView note = new TextView(this);
        note.setText("Aplikasi belum bisa terbuka. Coba buka lagi, atau kembali ke launcher bawaan.");
        note.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        note.setTextColor(0xFF7A6558);
        note.setGravity(Gravity.CENTER);
        note.setPadding(0, dp(10), 0, dp(18));
        panel.addView(note);

        Button open = new Button(this);
        open.setText("Buka ANTI-HOLOGRAM");
        open.setOnClickListener(v -> {
            clearGuard(this);
            launchMain(false);
        });
        panel.addView(open);

        Button other = new Button(this);
        other.setText("Ganti launcher");
        other.setOnClickListener(v -> AhWidgetPlugin.openHomeSettings(this));
        panel.addView(other);

        panel.setVisibility(View.INVISIBLE);
        setContentView(panel);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (crashLooping(this)) {
            panel.setVisibility(View.VISIBLE);
            return;
        }
        panel.setVisibility(View.INVISIBLE);
        // Home ditekan saat ANTI-HOLOGRAM sedang tampil -> kembali ke halaman Fokus paling atas.
        boolean reset = SystemClock.elapsedRealtime() - MainActivity.lastPausedAt < 1500L;
        launchMain(reset);
    }

    private void launchMain(boolean reset) {
        Intent i = new Intent(this, MainActivity.class);
        i.setAction(Intent.ACTION_MAIN);
        i.putExtra(AhWidgetPlugin.EXTRA_HOME, true);
        i.putExtra(AhWidgetPlugin.EXTRA_HOME_RESET, reset);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(i);
            overridePendingTransition(0, 0);
        } catch (Exception e) {
            panel.setVisibility(View.VISIBLE);
        }
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    // ---------------------------------------------------------------- pengaman gagal-buka berulang

    /** Dicatat setiap kali MainActivity dibuat (ditulis langsung, tahan crash). */
    static void noteMainStart(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        p.edit()
                .putLong("s3", p.getLong("s2", 0L))
                .putLong("s2", p.getLong("s1", 0L))
                .putLong("s1", now)
                .commit();
    }

    /** Tiga kali dibuat dalam 30 detik padahal sekarang tidak berjalan: kemungkinan crash berulang. */
    static boolean crashLooping(Context c) {
        if (MainActivity.alive) return false;
        long s3 = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong("s3", 0L);
        return s3 > 0 && System.currentTimeMillis() - s3 < 30_000L;
    }

    static void clearGuard(Context c) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().commit();
    }
}
