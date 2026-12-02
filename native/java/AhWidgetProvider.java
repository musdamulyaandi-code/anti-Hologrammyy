package com.antihologram.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/**
 * Widget layar utama ANTI-HOLOGRAM.
 * Ukuran kecil: kartu ringkas. Ukuran besar (kira-kira 4x4): Kokpit dengan cincin hitung mundur.
 * Status dikirim aplikasi (AhWidgetPlugin.update) dan disimpan sebagai JSON.
 */
public class AhWidgetProvider extends AppWidgetProvider {
    public static final String PREFS = "ah_widget";
    public static final String KEY_STATE = "state";
    public static final String EXTRA_AKSI = "ah_aksi";

    private static final float COCKPIT_MIN_W = 240f;
    private static final float COCKPIT_MIN_H = 240f;

    private static final int GREEN = 0xFF4F8A62;
    private static final int TRACK = 0xFFDCE8D7;
    private static final int TICK = 0xFFCFA985;
    private static final int ROSE = 0xFFC2566A;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        Model m = model(context);
        for (int id : ids) manager.updateAppWidget(id, viewsFor(context, manager, id, m));
        scheduleTick(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle newOptions) {
        manager.updateAppWidget(id, viewsFor(context, manager, id, model(context)));
    }

    /** Dipanggil dari aplikasi: simpan status terbaru lalu gambar ulang semua widget. */
    public static void saveState(Context context, String json) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_STATE, json).apply();
        refreshAll(context);
    }

    public static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, AhWidgetProvider.class));
        if (ids != null && ids.length > 0) {
            Model m = model(context);
            for (int id : ids) manager.updateAppWidget(id, viewsFor(context, manager, id, m));
        }
        scheduleTick(context);
    }

    // ------------------------------------------------------------------ status

    static final class Model {
        String phase, chip, title, body, tapAksi, target, time, label, big;
        long startMs, endMs;
        int done, total;
        boolean running;
        float fraction;
        final String[] btnText = new String[3];
        final String[] btnAksi = new String[3];
        final String[] btnTone = new String[3];
    }

    static JSONObject state(Context context) {
        String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_STATE, null);
        if (raw == null) return new JSONObject();
        try {
            return new JSONObject(raw);
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    private static void button(Model m, int i, String text, String aksi, String tone) {
        m.btnText[i] = text;
        m.btnAksi[i] = aksi;
        m.btnTone[i] = tone;
    }

    static Model model(Context context) {
        JSONObject s = state(context);
        long now = System.currentTimeMillis();
        Model m = new Model();
        m.phase = s.optString("phase", "idle");
        m.chip = s.optString("chip", "● Komitmen");
        m.title = s.optString("title", "🎯 ANTI-HOLOGRAM siap");
        m.body = s.optString("body", "Buka aplikasi sekali untuk memuat status.");
        m.tapAksi = s.optString("aksi", "fokus");
        m.target = s.optString("target", "Tulis satu aksi kecil, lalu mulai.");
        m.time = s.optString("time", "");
        m.label = s.optString("label", "siap mulai");
        m.big = s.optString("big", "⏱️");
        m.startMs = s.optLong("startMs", 0L);
        m.endMs = s.optLong("endMs", 0L);
        m.done = Math.max(0, s.optInt("done", 0));
        m.total = Math.max(0, s.optInt("total", 0));
        for (int i = 0; i < 3; i++) {
            button(m, i, s.optString("b" + (i + 1) + "t", ""), s.optString("b" + (i + 1) + "a", ""),
                    s.optString("b" + (i + 1) + "c", "plain"));
        }
        if (m.btnText[0].isEmpty() && m.btnText[1].isEmpty() && m.btnText[2].isEmpty()) {
            button(m, 0, "📍 Posisi", "posisi", "plain");
            button(m, 1, "⏱️ Mulai", "fokus", "green");
            button(m, 2, "⚡ Tangkap", "tangkap", "plain");
        }

        boolean fokus = "fokus".equals(m.phase);
        m.running = fokus && m.endMs > now;
        if (fokus && !m.running) {
            // Waktu habis saat aplikasi tertutup: widget langsung mengajak lapor.
            m.phase = "lapor";
            m.chip = "● Laporan";
            m.title = "⏰ Waktu fokus habis";
            m.body = (m.target.isEmpty() ? "Sesi fokus" : m.target) + " — saatnya lapor.";
            m.tapAksi = "lapor";
            m.label = "waktu habis";
            m.big = "LAPOR";
            button(m, 0, "✅ Jalan", "q-jalan", "green");
            button(m, 1, "◐ Sebagian", "q-sebagian", "amber");
            button(m, 2, "✂️ Kepotong", "q-kepotong", "rose");
            m.fraction = 0f;
        } else if (m.running) {
            long total = Math.max(1L, m.endMs - m.startMs);
            m.fraction = Math.max(0f, Math.min(1f, (m.endMs - now) / (float) total));
        } else {
            m.fraction = "idle".equals(m.phase) ? 1f : 0f;
        }
        return m;
    }

    // ------------------------------------------------------------------ tampilan

    static RemoteViews viewsFor(Context context, AppWidgetManager manager, int id, Model m) {
        RemoteViews compact = compact(context, m);
        RemoteViews cockpit = cockpit(context, m);
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> map = new HashMap<>();
            map.put(new SizeF(110f, 80f), compact);
            map.put(new SizeF(COCKPIT_MIN_W, COCKPIT_MIN_H), cockpit);
            return new RemoteViews(map);
        }
        Bundle o = manager.getAppWidgetOptions(id);
        int w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        return (w >= COCKPIT_MIN_W && h >= COCKPIT_MIN_H) ? cockpit : compact;
    }

    private static void chrono(RemoteViews v, int id, Model m) {
        if (m.running && Build.VERSION.SDK_INT >= 24) {
            long base = SystemClock.elapsedRealtime() + (m.endMs - System.currentTimeMillis());
            v.setChronometer(id, base, null, true);
            v.setChronometerCountDown(id, true);
            v.setViewVisibility(id, View.VISIBLE);
        } else {
            v.setChronometer(id, SystemClock.elapsedRealtime(), null, false);
            v.setViewVisibility(id, View.GONE);
        }
    }

    static RemoteViews compact(Context context, Model m) {
        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.ah_widget);
        v.setTextViewText(R.id.ah_title, m.title);
        v.setTextViewText(R.id.ah_body, m.body);
        v.setViewVisibility(R.id.ah_body, m.body.isEmpty() ? View.GONE : View.VISIBLE);
        chrono(v, R.id.ah_chrono, m);
        v.setOnClickPendingIntent(R.id.ah_root, open(context, m.tapAksi, 10));
        v.setOnClickPendingIntent(R.id.ah_btn_posisi, open(context, "posisi", 11));
        v.setOnClickPendingIntent(R.id.ah_btn_fokus, open(context, "fokus", 12));
        v.setOnClickPendingIntent(R.id.ah_btn_tangkap, open(context, "tangkap", 13));
        return v;
    }

    static RemoteViews cockpit(Context context, Model m) {
        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.ah_widget_cockpit);
        v.setTextViewText(R.id.ahc_chip, m.chip);
        v.setImageViewBitmap(R.id.ahc_ring, ring(m.fraction, "hectic".equals(m.phase) ? ROSE : GREEN));
        v.setTextViewText(R.id.ahc_label, m.label);
        chrono(v, R.id.ahc_chrono, m);
        boolean showBig = !(m.running && Build.VERSION.SDK_INT >= 24);
        v.setTextViewText(R.id.ahc_big, m.big);
        v.setViewVisibility(R.id.ahc_big, showBig ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.ahc_target, m.target);
        v.setTextViewText(R.id.ahc_time, m.time);
        v.setViewVisibility(R.id.ahc_time, m.time.isEmpty() ? View.GONE : View.VISIBLE);
        if (m.total > 0) {
            v.setViewVisibility(R.id.ahc_check_row, View.VISIBLE);
            v.setTextViewText(R.id.ahc_check_label, "🧩 " + m.done + "/" + m.total);
            v.setProgressBar(R.id.ahc_check_bar, m.total, Math.min(m.done, m.total), false);
        } else {
            v.setViewVisibility(R.id.ahc_check_row, View.GONE);
        }
        v.setOnClickPendingIntent(R.id.ahc_root, open(context, m.tapAksi, 20));

        int[] ids = {R.id.ahc_b1, R.id.ahc_b2, R.id.ahc_b3};
        for (int i = 0; i < 3; i++) {
            if (m.btnText[i].isEmpty() || m.btnAksi[i].isEmpty()) {
                v.setViewVisibility(ids[i], View.GONE);
                continue;
            }
            v.setViewVisibility(ids[i], View.VISIBLE);
            v.setTextViewText(ids[i], m.btnText[i]);
            int bg = R.drawable.ah_widget_btn;
            int fg = 0xFF3F2E26;
            if ("rose".equals(m.btnTone[i])) { bg = R.drawable.ah_btn_rose; fg = 0xFF9C3A4A; }
            else if ("amber".equals(m.btnTone[i])) { bg = R.drawable.ah_btn_amber; fg = 0xFF7E540F; }
            else if ("green".equals(m.btnTone[i])) { bg = R.drawable.ah_btn_green; fg = 0xFF2F6B45; }
            v.setInt(ids[i], "setBackgroundResource", bg);
            v.setTextColor(ids[i], fg);
            v.setOnClickPendingIntent(ids[i], open(context, m.btnAksi[i], 21 + i));
        }
        return v;
    }

    /** Cincin seperti di aplikasi: garis-garis jam di luar, lintasan hijau muda, busur sisa waktu. */
    static Bitmap ring(float fraction, int color) {
        int size = 320;
        Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        float cx = size / 2f, cy = size / 2f;
        float outer = size / 2f - 4f;

        Paint tick = new Paint(Paint.ANTI_ALIAS_FLAG);
        tick.setColor(TICK);
        tick.setStrokeCap(Paint.Cap.ROUND);
        for (int i = 0; i < 60; i++) {
            boolean major = i % 5 == 0;
            double a = Math.toRadians(i * 6 - 90);
            float cos = (float) Math.cos(a), sin = (float) Math.sin(a);
            float inner = outer - (major ? 15f : 10f);
            tick.setStrokeWidth(major ? 4.5f : 3f);
            cv.drawLine(cx + cos * inner, cy + sin * inner, cx + cos * outer, cy + sin * outer, tick);
        }

        float stroke = 18f;
        float r = outer - 22f - stroke / 2f;
        RectF oval = new RectF(cx - r, cy - r, cx + r, cy + r);
        Paint track = new Paint(Paint.ANTI_ALIAS_FLAG);
        track.setStyle(Paint.Style.STROKE);
        track.setStrokeWidth(stroke);
        track.setColor(TRACK);
        cv.drawArc(oval, 0f, 360f, false, track);

        if (fraction > 0.001f) {
            Paint arc = new Paint(Paint.ANTI_ALIAS_FLAG);
            arc.setStyle(Paint.Style.STROKE);
            arc.setStrokeWidth(stroke);
            arc.setStrokeCap(Paint.Cap.ROUND);
            arc.setColor(color);
            cv.drawArc(oval, -90f, 360f * Math.min(1f, fraction), false, arc);
        }
        return b;
    }

    private static PendingIntent open(Context context, String aksi, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction("com.antihologram.app.AKSI_" + aksi + "_" + requestCode);
        intent.putExtra(EXTRA_AKSI, aksi);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, requestCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    // ------------------------------------------------------------------ pembaruan berkala

    /**
     * Selama sesi fokus berjalan, cincin diperbarui tiap menit (tanpa membangunkan HP),
     * dan tepat saat waktu habis widget berganti ke ajakan lapor.
     */
    static void scheduleTick(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        int[] ids = AppWidgetManager.getInstance(context)
                .getAppWidgetIds(new ComponentName(context, AhWidgetProvider.class));
        Intent intent = new Intent(context, AhWidgetProvider.class);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        PendingIntent pi = PendingIntent.getBroadcast(context, 90, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (ids == null || ids.length == 0) return;

        JSONObject s = state(context);
        long endMs = s.optLong("endMs", 0L);
        long now = System.currentTimeMillis();
        if (!"fokus".equals(s.optString("phase", "")) || endMs <= now) return;

        long at = Math.min(now + 60_000L, endMs + 1_000L);
        try {
            if (at > endMs) {
                if (Build.VERSION.SDK_INT >= 23) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                else am.setExact(AlarmManager.RTC_WAKEUP, at, pi);
            } else {
                am.setExact(AlarmManager.RTC, at, pi);
            }
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC, at, pi);
        }
    }
}
