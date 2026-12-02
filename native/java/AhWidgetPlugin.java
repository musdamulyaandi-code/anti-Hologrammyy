package com.antihologram.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Jembatan aplikasi web <-> widget: kirim status ke widget, terima aksi dari tombol widget. */
@CapacitorPlugin(name = "AhWidget")
public class AhWidgetPlugin extends Plugin {
    private String launchAksi = null;

    @Override
    public void load() {
        if (getActivity() == null) return;
        Intent intent = getActivity().getIntent();
        if (intent != null) {
            launchAksi = intent.getStringExtra(AhWidgetProvider.EXTRA_AKSI);
            intent.removeExtra(AhWidgetProvider.EXTRA_AKSI);
        }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (intent == null) return;
        String aksi = intent.getStringExtra(AhWidgetProvider.EXTRA_AKSI);
        if (aksi == null) return;
        intent.removeExtra(AhWidgetProvider.EXTRA_AKSI);
        JSObject data = new JSObject();
        data.put("aksi", aksi);
        notifyListeners("aksi", data, true);
    }

    @PluginMethod
    public void takeLaunchAksi(PluginCall call) {
        JSObject r = new JSObject();
        if (launchAksi != null) r.put("aksi", launchAksi);
        launchAksi = null;
        call.resolve(r);
    }

    @PluginMethod
    public void update(PluginCall call) {
        long endMs = 0L;
        try {
            endMs = Long.parseLong(call.getString("endMs", "0"));
        } catch (NumberFormatException ignored) {
        }
        Context context = getContext();
        SharedPreferences.Editor e = context.getSharedPreferences(AhWidgetProvider.PREFS, Context.MODE_PRIVATE).edit();
        e.putString("title", call.getString("title", "🎯 ANTI-HOLOGRAM siap"));
        e.putString("body", call.getString("body", ""));
        e.putString("aksi", call.getString("aksi", "fokus"));
        e.putLong("endMs", endMs);
        e.apply();
        AhWidgetProvider.refreshAll(context);
        call.resolve();
    }
}
