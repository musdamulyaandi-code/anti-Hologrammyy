package com.antihologram.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.admin.DeviceAdminReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

/**
 * Perlindungan hapus (edisi dengan "uninstallGuard": true).
 * Selama aplikasi aktif sebagai admin perangkat, Android menolak penghapusan aplikasi sampai status admin
 * dimatikan dulu di Pengaturan. Saat pengguna mencoba mematikannya, Android menampilkan pesan peringatan
 * dari onDisableRequested (berisi kalimat komitmen yang disimpan aplikasi). Tidak ada kebijakan lain yang
 * dipakai: aplikasi tidak bisa mengunci, menghapus isi, atau mengubah apa pun di HP.
 * Kapan perlindungan dimatikan dicatat di SharedPreferences supaya aplikasi bisa membedakan jalan resmi
 * (lewat permintaan di aplikasi) dari mematikan langsung di Pengaturan.
 */
public class AhAdminReceiver extends DeviceAdminReceiver {
    static final String PREFS = "ah_guard";
    static final String CHANNEL = "ah_guard";
    static final int NOTIF_ID = 2731;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    @Override
    public CharSequence onDisableRequested(Context context, Intent intent) {
        String w = prefs(context).getString("warn", null);
        if (w != null && !w.isEmpty()) return w;
        return "Mematikan perlindungan ini membuka jalan untuk menghapus ANTI-HOLOGRAM dan kabur dari komitmenmu. Kejadian ini dicatat sebagai pelanggaran.";
    }

    @Override
    public void onEnabled(Context context, Intent intent) {
        prefs(context).edit()
            .putLong("onAt", System.currentTimeMillis())
            .remove("offAt")
            .remove("offOk")
            .apply();
    }

    @Override
    public void onDisabled(Context context, Intent intent) {
        SharedPreferences p = prefs(context);
        long now = System.currentTimeMillis();
        boolean ok = p.getLong("okUntil", 0L) > now; // dimatikan oleh aplikasi sendiri setelah permintaan resmi
        p.edit().putLong("offAt", now).putBoolean("offOk", ok).remove("okUntil").apply();
        if (!ok) notifyOff(context);
    }

    private void notifyOff(Context ctx) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "Perlindungan hapus", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Peringatan saat perlindungan hapus dimatikan");
                nm.createNotificationChannel(ch);
            }
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CHANNEL) : new Notification.Builder(ctx);
            b.setSmallIcon(R.drawable.ic_stat_ah)
                .setContentTitle("🛡️ Perlindungan hapus dimatikan")
                .setContentText("Tercatat sebagai pelanggaran. Buka ANTI-HOLOGRAM dan laporkan ke LF.")
                .setAutoCancel(true);
            Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
            if (open != null) {
                open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                b.setContentIntent(PendingIntent.getActivity(ctx, 7, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            }
            nm.notify(NOTIF_ID, b.build());
        } catch (Exception ignored) { }
    }
}
