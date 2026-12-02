package com.antihologram.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;

/** Widget layar utama ANTI-HOLOGRAM: status, hitung mundur fokus, dan tombol aksi cepat. */
public class AhWidgetProvider extends AppWidgetProvider {
    public static final String PREFS = "ah_widget";
    public static final String EXTRA_AKSI = "ah_aksi";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        RemoteViews views = build(context);
        for (int id : ids) manager.updateAppWidget(id, views);
        scheduleExpiry(context);
    }

    /** Dipanggil dari aplikasi setiap kali status berubah. */
    public static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, AhWidgetProvider.class));
        if (ids != null && ids.length > 0) manager.updateAppWidget(ids, build(context));
        scheduleExpiry(context);
    }

    private static PendingIntent open(Context context, String aksi, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction("com.antihologram.app.AKSI_" + aksi + "_" + requestCode);
        intent.putExtra(EXTRA_AKSI, aksi);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, requestCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static RemoteViews build(Context context) {
        SharedPreferences p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String title = p.getString("title", "🎯 ANTI-HOLOGRAM siap");
        String body = p.getString("body", "Buka aplikasi sekali untuk memuat status.");
        String aksi = p.getString("aksi", "fokus");
        long endMs = p.getLong("endMs", 0L);
        long now = System.currentTimeMillis();
        boolean running = endMs > now;

        if (endMs > 0 && !running) {
            title = "⏰ Waktu fokus habis";
            body = (body == null || body.isEmpty() ? "Sesi fokus" : body) + " — saatnya lapor.";
            aksi = "lapor";
        }

        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.ah_widget);
        v.setTextViewText(R.id.ah_title, title);
        v.setTextViewText(R.id.ah_body, body == null ? "" : body);
        v.setViewVisibility(R.id.ah_body, body == null || body.isEmpty() ? View.GONE : View.VISIBLE);

        if (running && Build.VERSION.SDK_INT >= 24) {
            long base = SystemClock.elapsedRealtime() + (endMs - now);
            v.setChronometer(R.id.ah_chrono, base, null, true);
            v.setChronometerCountDown(R.id.ah_chrono, true);
            v.setViewVisibility(R.id.ah_chrono, View.VISIBLE);
        } else {
            v.setChronometer(R.id.ah_chrono, SystemClock.elapsedRealtime(), null, false);
            v.setViewVisibility(R.id.ah_chrono, View.GONE);
        }

        v.setOnClickPendingIntent(R.id.ah_root, open(context, aksi, 10));
        v.setOnClickPendingIntent(R.id.ah_btn_posisi, open(context, "posisi", 11));
        v.setOnClickPendingIntent(R.id.ah_btn_fokus, open(context, "fokus", 12));
        v.setOnClickPendingIntent(R.id.ah_btn_tangkap, open(context, "tangkap", 13));
        return v;
    }

    /** Saat hitung mundur habis, widget memperbarui dirinya sendiri walau aplikasi ditutup. */
    static void scheduleExpiry(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        int[] ids = AppWidgetManager.getInstance(context)
                .getAppWidgetIds(new ComponentName(context, AhWidgetProvider.class));
        Intent intent = new Intent(context, AhWidgetProvider.class);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        PendingIntent pi = PendingIntent.getBroadcast(context, 20, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);

        long endMs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong("endMs", 0L);
        if (ids == null || ids.length == 0 || endMs <= System.currentTimeMillis()) return;
        long at = endMs + 1000;
        try {
            if (Build.VERSION.SDK_INT >= 23) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setExact(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }
}
