package com.antihologram.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.RemoteInput;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Typeface;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StyleSpan;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Layar kunci Lite (LIFE OS):
 *  - kartu di layar kunci dari ringkasan yang dikirim aplikasi (snapshot)
 *  - antrean catatan dari layar kunci (balasan kartu dan Layar Lite), diambil aplikasi saat berjalan
 *  - setelah lapor posisi dari layar kunci: pengingat jeda lama dibatalkan dan dijadwalkan ulang
 */
public final class AhLite {
    static final String PREFS = "ah_lite";
    static final String K_SNAP = "snap";
    static final String K_QUEUE = "queue";
    static final String K_GAPS = "gaps";
    static final String CHANNEL = "lo-lite";
    static final int NOTIF_ID = 4100;
    static final String ACT_REPLY = "com.antihologram.app.LITE_REPLY";
    static final String ACT_REFRESH = "com.antihologram.app.LITE_REFRESH";
    static final String ACT_GAP = "com.antihologram.app.LITE_GAP";
    static final String EXTRA_TEXT = "lite_text";
    static final String EXTRA_ADD = "lite_add";
    static final int NAVY = 0xFF1D2152;
    private static final String CAP_PUBLISHER = "com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher";
    private static final int MAX_QUEUE = 300;

    /** Dipasang plugin saat aplikasi berjalan: diberi tahu kalau ada catatan baru. */
    interface Listener {
        void onQueue();
    }

    static volatile Listener listener;

    private AhLite() {
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static JSONObject snap(Context c) {
        try {
            String s = prefs(c).getString(K_SNAP, null);
            return s == null ? null : new JSONObject(s);
        } catch (Exception e) {
            return null;
        }
    }

    static void saveSnap(Context c, JSONObject s) {
        prefs(c).edit().putString(K_SNAP, s.toString()).apply();
    }

    static String hm(long ms) {
        Calendar k = Calendar.getInstance();
        k.setTimeInMillis(ms);
        return String.format(Locale.US, "%02d.%02d", k.get(Calendar.HOUR_OF_DAY), k.get(Calendar.MINUTE));
    }

    // ------------------------------------------------------------------ antrean

    static synchronized JSONArray queue(Context c) {
        try {
            return new JSONArray(prefs(c).getString(K_QUEUE, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    static synchronized JSONArray takeQueue(Context c) {
        JSONArray q = queue(c);
        prefs(c).edit().putString(K_QUEUE, "[]").commit();
        return q;
    }

    private static synchronized void enqueue(Context c, JSONObject item) {
        JSONArray q = queue(c);
        q.put(item);
        if (q.length() > MAX_QUEUE) {
            JSONArray t = new JSONArray();
            for (int i = q.length() - MAX_QUEUE; i < q.length(); i++) t.put(q.opt(i));
            q = t;
        }
        prefs(c).edit().putString(K_QUEUE, q.toString()).commit();
    }

    private static String clip(String s, int n) {
        if (s == null) return "";
        s = s.trim();
        return s.length() > n ? s.substring(0, n) : s;
    }

    /** Catatan baru dari layar kunci. Hanya jenis yang dikenal yang disimpan. */
    static boolean add(Context c, JSONObject in) {
        try {
            String k = in.optString("k", "");
            long at = in.optLong("at", 0);
            long now = System.currentTimeMillis();
            if (at <= 0 || at > now + 60000L) at = now;
            JSONObject item = new JSONObject();
            item.put("k", k);
            item.put("at", at);
            switch (k) {
                case "pos":
                case "todo":
                case "cap":
                case "dl":
                    String text = clip(in.optString("text", ""), k.equals("cap") ? 1000 : 300);
                    if (text.isEmpty()) return false;
                    item.put("text", text);
                    if (in.has("date")) item.put("date", clip(in.optString("date"), 10));
                    if (in.has("time")) item.put("time", clip(in.optString("time"), 5));
                    if (in.has("cat")) item.put("cat", clip(in.optString("cat"), 20));
                    break;
                case "tdone":
                case "rdone":
                    item.put("id", clip(in.optString("id", ""), 80));
                    item.put("done", in.optBoolean("done", true));
                    break;
                default:
                    return false;
            }
            enqueue(c, item);
            if ("pos".equals(k)) onPos(c, at);
            post(c);
            Listener l = listener;
            if (l != null) {
                try {
                    l.onQueue();
                } catch (Exception ignored) {
                }
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Lapor posisi dari layar kunci: kartu menunjukkan update terbaru, pengingat jeda dijadwalkan ulang. */
    private static void onPos(Context c, long at) {
        JSONObject s = snap(c);
        if (s == null) return;
        try {
            JSONArray segs = s.optJSONArray("segs");
            if (segs != null) {
                for (int i = 0; i < segs.length(); i++) {
                    JSONObject seg = segs.optJSONObject(i);
                    JSONObject card = seg != null ? seg.optJSONObject("c") : null;
                    if (card != null && card.optInt("g", 0) == 1) {
                        card.put("t", "Update terakhir " + hm(at));
                        JSONObject ch = new JSONObject();
                        ch.put("b", at);
                        ch.put("d", 0);
                        card.put("ch", ch);
                    }
                }
            }
            JSONObject lite = s.optJSONObject("lite");
            JSONObject now = lite != null ? lite.optJSONObject("now") : null;
            JSONObject gap = now != null ? now.optJSONObject("gap") : null;
            if (gap != null) gap.put("last", Math.max(gap.optLong("last", 0), at));
            saveSnap(c, s);
        } catch (Exception ignored) {
        }
        planGaps(c, s.optJSONObject("gap"), at);
    }

    // ------------------------------------------------------------------ pengingat jeda

    static void setAlarm(Context c, long when, PendingIntent pi) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            }
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC_WAKEUP, when, pi);
        }
    }

    /** Batalkan pengingat yang dijadwalkan aplikasi lewat Capacitor (alarm + notifikasi yang tampil). */
    private static void cancelCapacitor(Context c, int id) {
        try {
            Intent i = new Intent();
            i.setComponent(new ComponentName(c, CAP_PUBLISHER));
            int fl = PendingIntent.FLAG_NO_CREATE;
            if (Build.VERSION.SDK_INT >= 31) fl |= PendingIntent.FLAG_MUTABLE;
            PendingIntent pi = PendingIntent.getBroadcast(c, id, i, fl);
            if (pi != null) {
                AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
                if (am != null) am.cancel(pi);
                pi.cancel();
            }
        } catch (Exception ignored) {
        }
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(id);
        } catch (Exception ignored) {
        }
    }

    private static PendingIntent gapIntent(Context c, int slot, int id, Intent extras) {
        Intent it = new Intent(c, AhLiteReceiver.class).setAction(ACT_GAP + "_" + id);
        if (extras != null) it.putExtras(extras);
        return PendingIntent.getBroadcast(c, 7700 + slot, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Pengingat jeda yang pernah dijadwalkan di sini dibatalkan (aplikasi menjadwalkan ulang miliknya sendiri). */
    static void cancelGaps(Context c) {
        try {
            JSONArray g = new JSONArray(prefs(c).getString(K_GAPS, "[]"));
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            for (int i = 0; i < g.length(); i++) {
                JSONArray e = g.optJSONArray(i);
                if (e == null) continue;
                PendingIntent pi = gapIntent(c, e.optInt(0), e.optInt(1), null);
                if (am != null) am.cancel(pi);
                pi.cancel();
            }
        } catch (Exception ignored) {
        }
        prefs(c).edit().putString(K_GAPS, "[]").apply();
    }

    private static void planGaps(Context c, JSONObject plan, long at) {
        cancelGaps(c);
        if (plan == null) return;
        JSONArray ids = plan.optJSONArray("ids");
        if (ids != null) for (int i = 0; i < ids.length(); i++) cancelCapacitor(c, ids.optInt(i));
        long base = Math.max(at, plan.optLong("minBase", 0));
        long until = plan.optLong("until", Long.MAX_VALUE);
        int lim = plan.optInt("lim", 30);
        long now = System.currentTimeMillis();
        JSONArray rem = plan.optJSONArray("rem");
        JSONArray planned = new JSONArray();
        if (rem != null) {
            for (int i = 0; i < rem.length(); i++) {
                JSONArray r = rem.optJSONArray(i);
                if (r == null) continue;
                long when = base + r.optLong(0) * 60000L;
                if (when > until || when <= now + 5000L) continue;
                int id = r.optInt(1);
                Intent x = new Intent();
                x.putExtra("id", id);
                x.putExtra("title", r.optString(2));
                x.putExtra("body", r.optString(3).replace("{batas}", hm(base + lim * 60000L)));
                x.putExtra("loud", r.optInt(4) == 1);
                x.putExtra("pos", r.optInt(5) == 1);
                setAlarm(c, when, gapIntent(c, i, id, x));
                JSONArray e = new JSONArray();
                e.put(i);
                e.put(id);
                planned.put(e);
            }
        }
        prefs(c).edit().putString(K_GAPS, planned.toString()).apply();
    }

    static void showGap(Context c, Intent in) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        int id = in.getIntExtra("id", 2101);
        String title = in.getStringExtra("title");
        String body = in.getStringExtra("body");
        boolean loud = in.getBooleanExtra("loud", false);
        String ch = loud ? "ah-alarm" : "lo-kontrak";
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            if (nm.getNotificationChannel(ch) == null) ch = ensureChannel(nm);
            b = new Notification.Builder(c, ch);
        } else {
            b = new Notification.Builder(c);
            b.setPriority(loud ? Notification.PRIORITY_HIGH : Notification.PRIORITY_DEFAULT);
            if (loud) b.setDefaults(Notification.DEFAULT_ALL);
        }
        b.setSmallIcon(R.drawable.ic_stat_ah)
                .setColor(NAVY)
                .setContentTitle(title == null ? "LIFE OS" : title)
                .setContentText(body == null ? "" : body)
                .setStyle(new Notification.BigTextStyle().bigText(body == null ? "" : body))
                .setAutoCancel(true)
                .setCategory(Notification.CATEGORY_REMINDER)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(liteIntent(c, false));
        if (in.getBooleanExtra("pos", false)) b.addAction(replyAction(c, "📍 Lapor posisi"));
        try {
            nm.notify(id, b.build());
        } catch (Exception ignored) {
        }
    }

    // ------------------------------------------------------------------ kartu

    static String ensureChannel(NotificationManager nm) {
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Kartu layar kunci", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("Ringkasan LIFE OS di layar kunci: jeda, Rutin, to-do, dan deadline");
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setShowBadge(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        return CHANNEL;
    }

    static PendingIntent liteIntent(Context c, boolean add) {
        Intent i = new Intent(c, AhLiteActivity.class);
        i.setAction(add ? "com.antihologram.app.LITE_ADD" : "com.antihologram.app.LITE_OPEN");
        i.putExtra(EXTRA_ADD, add);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, add ? 4102 : 4103, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent appIntent(Context c, String aksi, int requestCode) {
        Intent i = new Intent(c, MainActivity.class);
        i.setAction("com.antihologram.app.AKSI_" + aksi + "_" + requestCode);
        i.putExtra(AhWidgetProvider.EXTRA_AKSI, aksi);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, requestCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static Notification.Action replyAction(Context c, String title) {
        RemoteInput ri = new RemoteInput.Builder(EXTRA_TEXT).setLabel("Sedang apa sekarang?").build();
        Intent it = new Intent(c, AhLiteReceiver.class).setAction(ACT_REPLY);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 31) fl |= PendingIntent.FLAG_MUTABLE;
        PendingIntent pi = PendingIntent.getBroadcast(c, 4101, it, fl);
        return new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat_ah), title, pi)
                .addRemoteInput(ri)
                .build();
    }

    private static Notification.Action action(Context c, String title, PendingIntent pi) {
        return new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat_ah), title, pi).build();
    }

    /** Kartu yang berlaku sekarang: segmen terakhir yang waktunya sudah lewat. */
    private static JSONObject pick(JSONObject s, long now) {
        JSONArray segs = s.optJSONArray("segs");
        if (segs == null) return null;
        JSONObject best = null;
        long bf = -1;
        for (int i = 0; i < segs.length(); i++) {
            JSONObject seg = segs.optJSONObject(i);
            if (seg == null) continue;
            long f = seg.optLong("f", 0);
            if (f <= now && f >= bf) {
                bf = f;
                best = seg.optJSONObject("c");
            }
        }
        return best;
    }

    private static PendingIntent refreshIntent(Context c) {
        Intent it = new Intent(c, AhLiteReceiver.class).setAction(ACT_REFRESH);
        return PendingIntent.getBroadcast(c, 4104, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void scheduleRefresh(Context c, JSONObject s) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = refreshIntent(c);
        long next = 0, now = System.currentTimeMillis();
        JSONArray segs = s != null && s.optBoolean("on", true) ? s.optJSONArray("segs") : null;
        if (segs != null) {
            for (int i = 0; i < segs.length(); i++) {
                JSONObject seg = segs.optJSONObject(i);
                long f = seg != null ? seg.optLong("f", 0) : 0;
                if (f > now && (next == 0 || f < next)) next = f;
            }
        }
        if (next == 0) am.cancel(pi);
        else setAlarm(c, next + 1000L, pi);
    }

    /** Tampilkan (atau perbarui) kartu dari snapshot terakhir. */
    static void post(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        JSONObject s = snap(c);
        JSONObject card = s != null && s.optBoolean("on", true) ? pick(s, System.currentTimeMillis()) : null;
        if (card == null) {
            nm.cancel(NOTIF_ID);
            scheduleRefresh(c, null);
            return;
        }
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            b = new Notification.Builder(c, ensureChannel(nm));
        } else {
            b = new Notification.Builder(c);
            b.setPriority(Notification.PRIORITY_DEFAULT);
        }
        String title = card.optString("t", "LIFE OS");
        b.setSmallIcon(R.drawable.ic_stat_ah)
                .setColor(NAVY)
                .setContentTitle(title)
                .setContentText(card.optString("x", ""))
                .setSubText("Lite")
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setCategory(Notification.CATEGORY_STATUS)
                .setContentIntent(liteIntent(c, false));
        JSONObject ch = card.optJSONObject("ch");
        if (ch != null && ch.optLong("b", 0) > 0) {
            b.setWhen(ch.optLong("b")).setShowWhen(true).setUsesChronometer(true);
            if (Build.VERSION.SDK_INT >= 24) b.setChronometerCountDown(ch.optInt("d", 0) == 1);
        }
        JSONArray lines = card.optJSONArray("l");
        if (lines != null && lines.length() > 0) {
            Notification.InboxStyle st = new Notification.InboxStyle();
            st.setBigContentTitle(title);
            for (int i = 0; i < lines.length(); i++) {
                JSONArray ln = lines.optJSONArray(i);
                if (ln == null) continue;
                String k = ln.optString(0, ""), v = ln.optString(1, "");
                SpannableString sp = new SpannableString(k + "  " + v);
                sp.setSpan(new StyleSpan(Typeface.BOLD), 0, k.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                st.addLine(sp);
            }
            b.setStyle(st);
        }
        JSONArray acts = card.optJSONArray("a");
        if (acts != null) {
            for (int i = 0, n = 0; i < acts.length() && n < 3; i++) {
                JSONObject a = acts.optJSONObject(i);
                if (a == null) continue;
                String k = a.optString("k", ""), t = a.optString("t", "");
                Notification.Action na = null;
                if ("reply".equals(k)) na = replyAction(c, t);
                else if ("add".equals(k)) na = action(c, t, liteIntent(c, true));
                else if ("lite".equals(k)) na = action(c, t, liteIntent(c, false));
                else if ("app".equals(k) && a.optString("aksi", "").length() > 0) na = action(c, t, appIntent(c, a.optString("aksi"), 4110 + i));
                if (na != null) {
                    b.addAction(na);
                    n++;
                }
            }
        }
        try {
            nm.notify(NOTIF_ID, b.build());
        } catch (Exception ignored) {
        }
        scheduleRefresh(c, s);
    }
}
