package com.antihologram.app;

import android.app.Activity;
import android.content.Intent;
import android.view.WindowManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

/** Jembatan aplikasi web <-> layar kunci Lite. */
@CapacitorPlugin(name = "AhLite")
public class AhLitePlugin extends Plugin {
    @Override
    public void load() {
        AhLite.listener = () -> {
            try {
                notifyListeners("queue", new JSObject(), true);
            } catch (Exception ignored) {
            }
        };
    }

    @Override
    protected void handleOnDestroy() {
        AhLite.listener = null;
        super.handleOnDestroy();
    }

    /** Simpan ringkasan terbaru dari aplikasi lalu perbarui kartu. */
    @PluginMethod
    public void update(PluginCall call) {
        String snap = call.getString("snap");
        if (snap == null || snap.isEmpty()) {
            call.reject("Ringkasan kosong");
            return;
        }
        try {
            new JSONObject(snap);
        } catch (Exception e) {
            call.reject("Ringkasan tidak valid");
            return;
        }
        AhLite.prefs(getContext()).edit().putString(AhLite.K_SNAP, snap).apply();
        AhLite.post(getContext());
        call.resolve();
    }

    /** Ambil dan kosongkan antrean catatan dari layar kunci. */
    @PluginMethod
    public void takeQueue(PluginCall call) {
        JSONArray q = AhLite.takeQueue(getContext());
        // Aplikasi menjadwalkan ulang pengingat jedanya sendiri setelah menerapkan antrean.
        AhLite.cancelGaps(getContext());
        JSObject r = new JSObject();
        try {
            r.put("items", new JSArray(q.toString()));
        } catch (Exception e) {
            r.put("items", new JSArray());
        }
        call.resolve(r);
    }

    /** Sorotan layar penuh: layar tetap menyala selama dibuka. */
    @PluginMethod
    public void keepAwake(PluginCall call) {
        Boolean on = call.getBoolean("on", true);
        final boolean v = on != null && on;
        final Activity a = getActivity();
        if (a == null) {
            call.reject("Aktivitas tidak ada");
            return;
        }
        a.runOnUiThread(() -> {
            if (v) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
        call.resolve();
    }

    @PluginMethod
    public void openLite(PluginCall call) {
        Intent i = new Intent(getContext(), AhLiteActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        Boolean add = call.getBoolean("add", false);
        if (add != null && add) i.putExtra(AhLite.EXTRA_ADD, true);
        try {
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Layar Lite tidak bisa dibuka");
        }
    }
}
