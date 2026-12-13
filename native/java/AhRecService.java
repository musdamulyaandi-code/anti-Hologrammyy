package com.antihologram.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import java.io.File;

/**
 * Perekam suara di latar (layanan latar depan bertipe mikrofon).
 * Rekaman tetap berjalan saat pengguna pindah ke aplikasi lain (mis. Al-Qur'an digital)
 * atau saat layar mati. Selama merekam ada notifikasi "sedang merekam" yang tidak bisa disembunyikan.
 * Dipakai fitur Rest di LIFE OS (bukti bacaan Qur'an / yapping). Status dibaca AhWidgetPlugin.
 */
public class AhRecService extends Service {
    public static final String ACTION_START = "ah.rec.START";
    public static final String ACTION_STOP = "ah.rec.STOP";
    public static final String EXTRA_PATH = "path";
    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_MAX_MS = "maxMs";
    private static final String CHANNEL = "ah-rec";
    private static final int NOTIF_ID = 4711;

    // Dibaca plugin di proses yang sama.
    static volatile String path = null;
    static volatile long startedAt = 0L;
    static volatile long stoppedAt = 0L;
    static volatile String error = null;
    static volatile boolean running = false;

    private MediaRecorder recorder;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable autoStop = this::stopAll;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_START.equals(action)) {
            String title = intent.getStringExtra(EXTRA_TITLE);
            goForeground(title == null || title.isEmpty() ? "Sedang merekam" : title);
            startRecorder(intent.getStringExtra(EXTRA_PATH), intent.getLongExtra(EXTRA_MAX_MS, 0L));
        } else {
            // ACTION_STOP, atau layanan dihidupkan ulang tanpa perintah: hentikan dengan rapi.
            stopAll();
        }
        return START_NOT_STICKY;
    }

    private void goForeground(String title) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm != null && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Perekam latar", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Tampil selama aplikasi merekam suara di latar");
            nm.createNotificationChannel(ch);
        }
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat_ah)
            .setContentTitle("⏺ " + title)
            .setContentText("Rekaman tetap jalan walau kamu membuka aplikasi lain. Ketuk untuk kembali.")
            .setOngoing(true)
            .setShowWhen(true)
            .setWhen(System.currentTimeMillis())
            .setUsesChronometer(true);
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        if (open != null) {
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            b.setContentIntent(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        Notification n = b.build();
        if (Build.VERSION.SDK_INT >= 30) startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
        else startForeground(NOTIF_ID, n);
    }

    private void startRecorder(String p, long maxMs) {
        releaseRecorder();
        error = null;
        if (p == null || p.isEmpty()) {
            error = "path-kosong";
            stopAll();
            return;
        }
        try {
            File f = new File(p);
            File dir = f.getParentFile();
            if (dir != null && !dir.exists()) dir.mkdirs();
            MediaRecorder r = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(this) : new MediaRecorder();
            r.setAudioSource(MediaRecorder.AudioSource.MIC);
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            r.setAudioChannels(1);
            r.setAudioSamplingRate(44100);
            r.setAudioEncodingBitRate(48000);
            r.setOutputFile(f.getAbsolutePath());
            r.prepare();
            r.start();
            recorder = r;
            path = f.getAbsolutePath();
            startedAt = System.currentTimeMillis();
            stoppedAt = 0L;
            running = true;
            if (maxMs > 0) handler.postDelayed(autoStop, maxMs);
        } catch (Exception e) {
            error = e.getClass().getSimpleName() + (e.getMessage() != null ? ": " + e.getMessage() : "");
            running = false;
            releaseRecorder();
            stopAll();
        }
    }

    private void releaseRecorder() {
        MediaRecorder r = recorder;
        recorder = null;
        if (r == null) return;
        try {
            r.stop();
        } catch (Exception e) {
            error = "stop: " + (e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName());
        }
        try {
            r.release();
        } catch (Exception ignored) {
        }
        stoppedAt = System.currentTimeMillis();
    }

    private void stopAll() {
        handler.removeCallbacks(autoStop);
        releaseRecorder();
        running = false;
        try {
            if (Build.VERSION.SDK_INT >= 24) stopForeground(Service.STOP_FOREGROUND_REMOVE);
            else stopForeground(true);
        } catch (Exception ignored) {
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(autoStop);
        releaseRecorder();
        running = false;
        super.onDestroy();
    }
}
