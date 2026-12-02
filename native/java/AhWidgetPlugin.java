package com.antihologram.app;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.provider.Settings;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Jembatan aplikasi web <-> Android:
 *  - widget: kirim status, terima aksi dari tombol widget
 *  - launcher: daftar aplikasi + ikon, buka aplikasi, info aplikasi, pengaturan layar utama
 */
@CapacitorPlugin(name = "AhWidget")
public class AhWidgetPlugin extends Plugin {
    public static final String EXTRA_HOME = "ah_home";
    public static final String EXTRA_HOME_RESET = "ah_home_reset";

    private String launchAksi = null;

    @Override
    public void load() {
        if (getActivity() == null) return;
        Intent intent = getActivity().getIntent();
        if (intent != null) {
            launchAksi = intent.getStringExtra(AhWidgetProvider.EXTRA_AKSI);
            intent.removeExtra(AhWidgetProvider.EXTRA_AKSI);
            intent.removeExtra(EXTRA_HOME);
            intent.removeExtra(EXTRA_HOME_RESET);
        }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (intent == null) return;
        if (intent.getBooleanExtra(EXTRA_HOME, false)) {
            JSObject home = new JSObject();
            home.put("reset", intent.getBooleanExtra(EXTRA_HOME_RESET, false));
            intent.removeExtra(EXTRA_HOME);
            intent.removeExtra(EXTRA_HOME_RESET);
            notifyListeners("home", home, true);
        }
        String aksi = intent.getStringExtra(AhWidgetProvider.EXTRA_AKSI);
        if (aksi == null) return;
        intent.removeExtra(AhWidgetProvider.EXTRA_AKSI);
        JSObject data = new JSObject();
        data.put("aksi", aksi);
        notifyListeners("aksi", data, true);
    }

    // ---------------------------------------------------------------- widget

    @PluginMethod
    public void takeLaunchAksi(PluginCall call) {
        JSObject r = new JSObject();
        if (launchAksi != null) r.put("aksi", launchAksi);
        launchAksi = null;
        call.resolve(r);
    }

    @PluginMethod
    public void update(PluginCall call) {
        AhWidgetProvider.saveState(getContext(), call.getData().toString());
        call.resolve();
    }

    // ---------------------------------------------------------------- launcher

    static boolean isDefaultHome(Context c) {
        Intent h = new Intent(Intent.ACTION_MAIN);
        h.addCategory(Intent.CATEGORY_HOME);
        ResolveInfo r = c.getPackageManager().resolveActivity(h, PackageManager.MATCH_DEFAULT_ONLY);
        return r != null && r.activityInfo != null && c.getPackageName().equals(r.activityInfo.packageName);
    }

    static void openHomeSettings(Context c) {
        String[] actions = {
            Settings.ACTION_HOME_SETTINGS,
            Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS,
            Settings.ACTION_SETTINGS
        };
        for (String a : actions) {
            try {
                Intent i = new Intent(a);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
                return;
            } catch (Exception ignored) {
            }
        }
    }

    private void start(PluginCall call, Intent intent, String failMessage) {
        if (getActivity() == null) {
            call.reject(failMessage);
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                getActivity().startActivity(intent);
                call.resolve();
            } catch (Exception e) {
                call.reject(failMessage);
            }
        });
    }

    @PluginMethod
    public void launcherInfo(PluginCall call) {
        JSObject r = new JSObject();
        r.put("isDefault", isDefaultHome(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void listApps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        Intent i = new Intent(Intent.ACTION_MAIN);
        i.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> list = pm.queryIntentActivities(i, 0);
        String self = getContext().getPackageName();
        JSArray arr = new JSArray();
        for (ResolveInfo ri : list) {
            if (ri.activityInfo == null) continue;
            JSObject o = new JSObject();
            o.put("pkg", ri.activityInfo.packageName);
            o.put("cls", ri.activityInfo.name);
            CharSequence label = ri.loadLabel(pm);
            o.put("label", label == null ? ri.activityInfo.packageName : label.toString());
            o.put("self", self.equals(ri.activityInfo.packageName));
            arr.put(o);
        }
        JSObject r = new JSObject();
        r.put("apps", arr);
        call.resolve(r);
    }

    @PluginMethod
    public void getIcons(PluginCall call) {
        JSArray keys = call.getArray("keys");
        int size = Math.max(48, Math.min(192, call.getInt("size", 96)));
        JSObject out = new JSObject();
        if (keys == null) {
            call.resolve(out);
            return;
        }
        PackageManager pm = getContext().getPackageManager();
        for (int k = 0; k < keys.length(); k++) {
            String key = keys.optString(k, "");
            int slash = key.indexOf('/');
            if (slash <= 0) continue;
            try {
                Drawable d = pm.getActivityIcon(new ComponentName(key.substring(0, slash), key.substring(slash + 1)));
                Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
                Canvas c = new Canvas(b);
                d.setBounds(0, 0, size, size);
                d.draw(c);
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                b.compress(Bitmap.CompressFormat.PNG, 100, bos);
                b.recycle();
                out.put(key, "data:image/png;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP));
            } catch (Exception ignored) {
            }
        }
        call.resolve(out);
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        String pkg = call.getString("pkg", "");
        String cls = call.getString("cls", "");
        Intent i;
        if (cls != null && !cls.isEmpty()) {
            i = new Intent(Intent.ACTION_MAIN);
            i.addCategory(Intent.CATEGORY_LAUNCHER);
            i.setComponent(new ComponentName(pkg, cls));
        } else {
            i = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        }
        if (i == null) {
            call.reject("Aplikasi tidak ditemukan");
            return;
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
        start(call, i, "Aplikasi tidak bisa dibuka");
    }

    @PluginMethod
    public void openAppInfo(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.fromParts("package", call.getString("pkg", ""), null));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        start(call, i, "Info aplikasi tidak bisa dibuka");
    }

    @PluginMethod
    public void openHomeSettings(PluginCall call) {
        if (getActivity() == null) {
            call.reject("Tidak tersedia");
            return;
        }
        getActivity().runOnUiThread(() -> {
            openHomeSettings(getActivity());
            call.resolve();
        });
    }

    /** Buka launcher bawaan HP (misalnya untuk widget miliknya). Tombol Home kembali ke ANTI-HOLOGRAM. */
    @PluginMethod
    public void openOtherLauncher(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        Intent h = new Intent(Intent.ACTION_MAIN);
        h.addCategory(Intent.CATEGORY_HOME);
        String self = getContext().getPackageName();
        List<ResolveInfo> preferred = new ArrayList<>();
        List<ResolveInfo> others = new ArrayList<>();
        for (ResolveInfo r : pm.queryIntentActivities(h, 0)) {
            if (r.activityInfo == null) continue;
            String p = r.activityInfo.packageName;
            String lower = (p + "/" + r.activityInfo.name).toLowerCase();
            if (p.equals(self) || "android".equals(p) || lower.contains("setupwizard")
                    || lower.contains("provision") || lower.contains("fallbackhome")) continue;
            if (lower.contains("launcher") || lower.contains("quickstep") || lower.contains("home")) preferred.add(r);
            else others.add(r);
        }
        preferred.addAll(others);
        if (preferred.isEmpty()) {
            call.reject("Launcher bawaan tidak ditemukan");
            return;
        }
        ResolveInfo r = preferred.get(0);
        Intent i = new Intent(Intent.ACTION_MAIN);
        i.addCategory(Intent.CATEGORY_HOME);
        i.setComponent(new ComponentName(r.activityInfo.packageName, r.activityInfo.name));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        start(call, i, "Launcher bawaan tidak bisa dibuka");
    }
}
