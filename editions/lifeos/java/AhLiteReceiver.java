package com.antihologram.app;

import android.app.RemoteInput;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import org.json.JSONObject;

/** Balasan "Update" dari kartu, pergantian kartu terjadwal, pengingat jeda, dan pemulihan setelah HP menyala. */
public class AhLiteReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        Context c = context.getApplicationContext();
        String a = intent.getAction();
        if (AhLite.ACT_REPLY.equals(a)) {
            Bundle r = RemoteInput.getResultsFromIntent(intent);
            CharSequence t = r != null ? r.getCharSequence(AhLite.EXTRA_TEXT) : null;
            String text = t == null ? "" : t.toString().trim();
            boolean ok = false;
            if (!text.isEmpty()) {
                try {
                    JSONObject item = new JSONObject();
                    item.put("k", "pos");
                    item.put("text", text);
                    item.put("at", System.currentTimeMillis());
                    ok = AhLite.add(c, item);
                } catch (Exception ignored) {
                }
            }
            // Kartu dipasang ulang supaya kolom balasan selesai (tidak berputar terus).
            if (!ok) AhLite.post(c);
        } else if (a.startsWith(AhLite.ACT_GAP)) {
            AhLite.showGap(c, intent);
        } else if (AhLite.ACT_REFRESH.equals(a)
                || Intent.ACTION_BOOT_COMPLETED.equals(a)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) {
            AhLite.post(c);
        }
    }
}
