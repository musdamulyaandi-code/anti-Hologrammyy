package com.antihologram.app;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.database.Cursor;
import android.media.MediaScannerConnection;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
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
 *  - unduhan: tulis file langsung ke folder Download (MediaStore), tanpa menu Bagikan
 *  - transkrip suara: pengenal suara Android untuk pengganti SpeechRecognition di WebView
 */
@CapacitorPlugin(
    name = "AhWidget",
    permissions = {
        @Permission(alias = "storage", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }),
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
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
            // Kategori dari Play/developer: 0 game, 2 video, 4 sosial (dipakai untuk saran kunci).
            android.content.pm.ApplicationInfo ai = ri.activityInfo.applicationInfo;
            int cat = -1;
            if (ai != null && Build.VERSION.SDK_INT >= 26) cat = ai.category;
            o.put("cat", cat);
            @SuppressWarnings("deprecation")
            boolean game = ai != null && (cat == 0 || (ai.flags & android.content.pm.ApplicationInfo.FLAG_IS_GAME) != 0);
            o.put("game", game);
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

    // ---------------------------------------------------------------- izin aplikasi

    /**
     * Warna bilah status & navigasi mengikuti tema aplikasi (dipanggil shim saat meta theme-color berubah).
     * Android 15+ (edge-to-edge): bilah transparan, jadi latar jendela yang diwarnai.
     */
    @PluginMethod
    public void setBars(PluginCall call) {
        final String color = call.getString("color", null);
        final boolean light = Boolean.TRUE.equals(call.getBoolean("light", true));
        final Activity act = getActivity();
        if (act == null || color == null) { call.resolve(); return; }
        act.runOnUiThread(() -> {
            try {
                int c = android.graphics.Color.parseColor(color);
                android.view.Window w = act.getWindow();
                w.getDecorView().setBackgroundColor(c);
                if (getBridge() != null && getBridge().getWebView() != null
                        && getBridge().getWebView().getParent() instanceof android.view.View) {
                    ((android.view.View) getBridge().getWebView().getParent()).setBackgroundColor(c);
                }
                if (Build.VERSION.SDK_INT < 35) {
                    w.setStatusBarColor(c);
                    w.setNavigationBarColor(c);
                }
                androidx.core.view.WindowInsetsControllerCompat ic =
                        androidx.core.view.WindowCompat.getInsetsController(w, w.getDecorView());
                ic.setAppearanceLightStatusBars(light);
                ic.setAppearanceLightNavigationBars(light);
            } catch (Exception ignored) {
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.fromParts("package", getContext().getPackageName(), null));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        start(call, i, "Pengaturan aplikasi tidak bisa dibuka");
    }

    // ---------------------------------------------------------------- unduhan ke folder Download

    private static final class Dl {
        final OutputStream os;
        final Uri uri;
        final File file;
        final String name;
        final String mime;

        Dl(OutputStream os, Uri uri, File file, String name, String mime) {
            this.os = os;
            this.uri = uri;
            this.file = file;
            this.name = name;
            this.mime = mime;
        }
    }

    private final Map<String, Dl> downloads = new HashMap<>();
    private int dlSeq = 0;

    private static String cleanName(String n) {
        String s = n == null ? "" : n.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]+", "-").trim();
        if (s.isEmpty()) s = "unduhan";
        return s.length() > 120 ? s.substring(s.length() - 120) : s;
    }

    private static File uniqueFile(File dir, String name) {
        File f = new File(dir, name);
        if (!f.exists()) return f;
        int dot = name.lastIndexOf('.');
        String base = dot > 0 ? name.substring(0, dot) : name, ext = dot > 0 ? name.substring(dot) : "";
        for (int i = 1; i < 1000; i++) {
            f = new File(dir, base + " (" + i + ")" + ext);
            if (!f.exists()) return f;
        }
        return new File(dir, base + "-" + System.currentTimeMillis() + ext);
    }

    @PluginMethod
    public void dlOpen(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29 && getPermissionState("storage") != PermissionState.GRANTED) {
            requestPermissionForAlias("storage", call, "dlOpenPermission");
            return;
        }
        openDownload(call);
    }

    @PermissionCallback
    private void dlOpenPermission(PluginCall call) {
        if (getPermissionState("storage") == PermissionState.GRANTED) openDownload(call);
        else call.reject("Izin penyimpanan ditolak");
    }

    private void openDownload(PluginCall call) {
        String name = cleanName(call.getString("name", "unduhan"));
        String mime = call.getString("mime", "application/octet-stream");
        try {
            OutputStream os;
            Uri uri = null;
            File file = null;
            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver cr = getContext().getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new Exception("MediaStore menolak membuat file");
                os = cr.openOutputStream(uri);
                if (os == null) throw new Exception("file tidak bisa ditulis");
            } else {
                File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                if (!dir.exists()) dir.mkdirs();
                file = uniqueFile(dir, name);
                os = new FileOutputStream(file);
            }
            String id = "dl" + (++dlSeq);
            downloads.put(id, new Dl(os, uri, file, name, mime));
            JSObject r = new JSObject();
            r.put("id", id);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("File tidak bisa dibuat di Download: " + e.getMessage());
        }
    }

    @PluginMethod
    public void dlWrite(PluginCall call) {
        Dl d = downloads.get(call.getString("id", ""));
        if (d == null) {
            call.reject("Unduhan tidak ditemukan");
            return;
        }
        try {
            d.os.write(Base64.decode(call.getString("data", ""), Base64.DEFAULT));
            call.resolve();
        } catch (Exception e) {
            call.reject("Gagal menulis file: " + e.getMessage());
        }
    }

    @PluginMethod
    public void dlClose(PluginCall call) {
        Dl d = downloads.remove(call.getString("id", ""));
        if (d == null) {
            call.reject("Unduhan tidak ditemukan");
            return;
        }
        String name = d.name;
        try {
            d.os.flush();
            d.os.close();
            if (d.uri != null) {
                ContentResolver cr = getContext().getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                cr.update(d.uri, v, null, null);
                Cursor c = null;
                try {
                    c = cr.query(d.uri, new String[] { MediaStore.MediaColumns.DISPLAY_NAME }, null, null, null);
                    if (c != null && c.moveToFirst()) name = c.getString(0);
                } catch (Exception ignored) {
                } finally {
                    if (c != null) c.close();
                }
            } else if (d.file != null) {
                name = d.file.getName();
                MediaScannerConnection.scanFile(getContext(), new String[] { d.file.getAbsolutePath() }, new String[] { d.mime }, null);
            }
            JSObject r = new JSObject();
            r.put("name", name);
            r.put("uri", d.uri != null ? d.uri.toString() : (d.file != null ? d.file.getAbsolutePath() : ""));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Gagal menyimpan file: " + e.getMessage());
        }
    }

    @PluginMethod
    public void dlAbort(PluginCall call) {
        Dl d = downloads.remove(call.getString("id", ""));
        if (d != null) {
            try { d.os.close(); } catch (Exception ignored) { }
            try {
                if (d.uri != null) getContext().getContentResolver().delete(d.uri, null, null);
                else if (d.file != null) d.file.delete();
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    // ---------------------------------------------------------------- transkrip suara

    private SpeechRecognizer recognizer;

    private void speechEmit(String type, String text, int code) {
        JSObject d = new JSObject();
        d.put("type", type);
        if (text != null) d.put("text", text);
        if (code != 0) d.put("code", code);
        notifyListeners("speech", d);
    }

    private static String firstResult(Bundle b) {
        if (b == null) return null;
        java.util.ArrayList<String> list = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return list != null && !list.isEmpty() ? list.get(0) : null;
    }

    private final RecognitionListener speechListener = new RecognitionListener() {
        @Override public void onReadyForSpeech(Bundle params) { speechEmit("start", null, 0); }
        @Override public void onBeginningOfSpeech() { }
        @Override public void onRmsChanged(float rmsdB) { }
        @Override public void onBufferReceived(byte[] buffer) { }
        @Override public void onEndOfSpeech() { }
        @Override public void onError(int error) { speechEmit("error", null, error == 0 ? -1 : error); }
        @Override public void onResults(Bundle results) { speechEmit("final", firstResult(results), 0); }
        @Override public void onPartialResults(Bundle partial) {
            String t = firstResult(partial);
            if (t != null && !t.isEmpty()) speechEmit("partial", t, 0);
        }
        @Override public void onEvent(int eventType, Bundle params) { }
    };

    @PluginMethod
    public void speechStart(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "speechPermission");
            return;
        }
        startSpeech(call);
    }

    @PermissionCallback
    private void speechPermission(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) startSpeech(call);
        else call.reject("not-allowed");
    }

    private void startSpeech(PluginCall call) {
        Activity act = getActivity();
        if (act == null) {
            call.reject("audio-capture");
            return;
        }
        final String lang = call.getString("lang", "id-ID");
        final boolean partial = Boolean.TRUE.equals(call.getBoolean("partial", true));
        act.runOnUiThread(() -> {
            try {
                if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                    call.reject("service-not-allowed");
                    return;
                }
                if (recognizer == null) {
                    recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                    recognizer.setRecognitionListener(speechListener);
                }
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
                i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, partial);
                i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 4000L);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 3000L);
                recognizer.startListening(i);
                call.resolve();
            } catch (Exception e) {
                call.reject("audio-capture");
            }
        });
    }

    @PluginMethod
    public void speechStop(PluginCall call) {
        Activity act = getActivity();
        if (act == null) { call.resolve(); return; }
        act.runOnUiThread(() -> {
            try { if (recognizer != null) recognizer.stopListening(); } catch (Exception ignored) { }
            call.resolve();
        });
    }

    @PluginMethod
    public void speechAbort(PluginCall call) {
        Activity act = getActivity();
        if (act == null) { call.resolve(); return; }
        act.runOnUiThread(() -> {
            destroyRecognizer();
            call.resolve();
        });
    }

    private void destroyRecognizer() {
        if (recognizer == null) return;
        try { recognizer.cancel(); } catch (Exception ignored) { }
        try { recognizer.destroy(); } catch (Exception ignored) { }
        recognizer = null;
    }

    @Override
    protected void handleOnDestroy() {
        Activity act = getActivity();
        if (act != null) act.runOnUiThread(this::destroyRecognizer);
        for (Dl d : downloads.values()) { try { d.os.close(); } catch (Exception ignored) { } }
        downloads.clear();
        super.handleOnDestroy();
    }
    /** Waktu HP terakhir dinyalakan (untuk bukti "HP mati"). */
    @PluginMethod
    public void bootInfo(PluginCall call) {
        long nowMs = System.currentTimeMillis();
        JSObject r = new JSObject();
        r.put("bootAt", nowMs - android.os.SystemClock.elapsedRealtime());
        r.put("now", nowMs);
        call.resolve(r);
    }

    /** Bagikan teks (dan gambar opsional) ke WhatsApp; kalau tidak ada, pemilih aplikasi Android. */
    @PluginMethod
    public void shareContent(PluginCall call) {
        final String text = call.getString("text", "");
        final String b64 = call.getString("base64", null);
        final String mime = call.getString("mime", null);
        final String rawName = call.getString("name", "lifeos.png");
        final String pkg = call.getString("pkg", null);
        final String jid = call.getString("jid", null);
        final Activity act = getActivity();
        if (act == null) { call.reject("Aktivitas tidak tersedia"); return; }
        try {
            Intent send = new Intent(Intent.ACTION_SEND);
            if (b64 != null && b64.length() > 0) {
                File dir = new File(getContext().getCacheDir(), "ah_share");
                if (!dir.exists()) dir.mkdirs();
                String safe = (rawName == null ? "lifeos.png" : rawName).replaceAll("[^A-Za-z0-9._-]", "_");
                File f = new File(dir, safe);
                FileOutputStream fo = new FileOutputStream(f);
                try { fo.write(Base64.decode(b64, Base64.DEFAULT)); } finally { fo.close(); }
                Uri uri = androidx.core.content.FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".ahshare", f);
                send.setType(mime == null ? "image/png" : mime);
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.setClipData(android.content.ClipData.newRawUri("", uri));
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } else {
                send.setType("text/plain");
            }
            if (text != null && text.length() > 0) send.putExtra(Intent.EXTRA_TEXT, text);
            if (jid != null && jid.length() > 0) send.putExtra("jid", jid);
            String how = "chooser";
            List<String> targets = new ArrayList<>();
            if (pkg != null && pkg.length() > 0) {
                targets.add(pkg);
                if ("com.whatsapp".equals(pkg)) targets.add("com.whatsapp.w4b");
                if ("com.whatsapp.w4b".equals(pkg)) targets.add("com.whatsapp");
            }
            for (String p : targets) {
                try {
                    Intent j = new Intent(send);
                    j.setPackage(p);
                    act.startActivity(j);
                    how = p;
                    break;
                } catch (android.content.ActivityNotFoundException ignored) { }
            }
            if ("chooser".equals(how)) {
                Intent plain = new Intent(send);
                plain.removeExtra("jid");
                act.startActivity(Intent.createChooser(plain, "Kirim lewat"));
            }
            JSObject r = new JSObject();
            r.put("app", how);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Gagal berbagi: " + e.getMessage());
        }
    }

    private boolean usageGranted() {
        try {
            android.app.AppOpsManager ops = (android.app.AppOpsManager) getContext().getSystemService(Context.APP_OPS_SERVICE);
            if (ops == null) return false;
            int mode;
            if (Build.VERSION.SDK_INT >= 29) {
                mode = ops.unsafeCheckOpNoThrow(android.app.AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), getContext().getPackageName());
            } else {
                mode = ops.checkOpNoThrow(android.app.AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), getContext().getPackageName());
            }
            return mode == android.app.AppOpsManager.MODE_ALLOWED;
        } catch (Exception e) {
            return false;
        }
    }

    /** Apakah izin "Akses penggunaan" sudah diberikan. */
    @PluginMethod
    public void usageAccess(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", usageGranted());
        call.resolve(r);
    }

    /** Buka pengaturan "Akses penggunaan". */
    @PluginMethod
    public void openUsageSettings(PluginCall call) {
        Context ctx = getContext();
        try {
            Intent i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            i.setData(Uri.parse("package:" + ctx.getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(i);
        } catch (Exception e) {
            try {
                Intent i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
            } catch (Exception ignored) { }
        }
        call.resolve();
    }

    /* ---------- Perlindungan hapus (admin perangkat, lihat AhAdminReceiver) ---------- */

    private ComponentName guardComponent() {
        return new ComponentName(getContext(), AhAdminReceiver.class);
    }

    private android.app.admin.DevicePolicyManager dpm() {
        return (android.app.admin.DevicePolicyManager) getContext().getSystemService(Context.DEVICE_POLICY_SERVICE);
    }

    /** Status perlindungan hapus: aktif, kapan diaktifkan/dimatikan, dan apakah dimatikan lewat jalan resmi. */
    @PluginMethod
    public void guardStatus(PluginCall call) {
        Context ctx = getContext();
        android.content.SharedPreferences p = AhAdminReceiver.prefs(ctx);
        boolean active = false;
        try {
            android.app.admin.DevicePolicyManager d = dpm();
            active = d != null && d.isAdminActive(guardComponent());
        } catch (Exception ignored) { }
        JSObject r = new JSObject();
        r.put("active", active);
        r.put("onAt", p.getLong("onAt", 0L));
        r.put("offAt", p.getLong("offAt", 0L));
        r.put("offOk", p.getBoolean("offOk", false));
        r.put("pkg", ctx.getPackageName());
        call.resolve(r);
    }

    /** Simpan pesan peringatan yang tampil saat perlindungan mau dimatikan dari Pengaturan. */
    @PluginMethod
    public void guardWarn(PluginCall call) {
        String warn = call.getString("warn", "");
        AhAdminReceiver.prefs(getContext()).edit().putString("warn", warn == null ? "" : warn).apply();
        call.resolve();
    }

    /** Buka layar konfirmasi Android untuk mengaktifkan perlindungan hapus. */
    @PluginMethod
    public void guardEnable(PluginCall call) {
        Context ctx = getContext();
        String warn = call.getString("warn", null);
        if (warn != null) AhAdminReceiver.prefs(ctx).edit().putString("warn", warn).apply();
        try {
            Intent i = new Intent(android.app.admin.DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN);
            i.putExtra(android.app.admin.DevicePolicyManager.EXTRA_DEVICE_ADMIN, guardComponent());
            i.putExtra(android.app.admin.DevicePolicyManager.EXTRA_ADD_EXPLANATION, call.getString("explain", ""));
            Activity act = getActivity();
            if (act != null) act.startActivity(i);
            else { i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); ctx.startActivity(i); }
            call.resolve();
        } catch (Exception e) {
            call.reject("Pengaturan perlindungan tidak bisa dibuka: " + e.getMessage());
        }
    }

    /** Lepas perlindungan lewat jalan resmi (setelah kalimat komitmen dan jeda 24 jam di aplikasi). */
    @PluginMethod
    public void guardDisable(PluginCall call) {
        Context ctx = getContext();
        AhAdminReceiver.prefs(ctx).edit().putLong("okUntil", System.currentTimeMillis() + 120000L).apply();
        try {
            android.app.admin.DevicePolicyManager d = dpm();
            if (d != null && d.isAdminActive(guardComponent())) d.removeActiveAdmin(guardComponent());
            call.resolve();
        } catch (Exception e) {
            call.reject("Perlindungan tidak bisa dimatikan: " + e.getMessage());
        }
    }

    /** Kapan aplikasi tertentu dibuka (tampil di layar) antara from dan to. Butuh izin Akses penggunaan. */
    @PluginMethod
    public void usageEvents(PluginCall call) {
        JSObject r = new JSObject();
        JSArray out = new JSArray();
        boolean ok = usageGranted();
        r.put("ok", ok);
        if (!ok) { r.put("events", out); call.resolve(r); return; }
        Double fromD = call.getDouble("from", 0.0);
        Double toD = call.getDouble("to", (double) System.currentTimeMillis());
        long from = fromD == null ? 0L : fromD.longValue();
        long to = toD == null ? System.currentTimeMillis() : toD.longValue();
        java.util.HashSet<String> want = new java.util.HashSet<>();
        JSArray pk = call.getArray("pkgs");
        if (pk != null) {
            for (int i = 0; i < pk.length(); i++) {
                String p = pk.optString(i, "");
                if (p.length() > 0) want.add(p);
            }
        }
        try {
            android.app.usage.UsageStatsManager um = (android.app.usage.UsageStatsManager) getContext().getSystemService(Context.USAGE_STATS_SERVICE);
            if (um != null && to > from && !want.isEmpty()) {
                android.app.usage.UsageEvents ev = um.queryEvents(from, to);
                android.app.usage.UsageEvents.Event e = new android.app.usage.UsageEvents.Event();
                int n = 0;
                while (ev.hasNextEvent() && n < 500) {
                    ev.getNextEvent(e);
                    // 1 = ACTIVITY_RESUMED (dulu MOVE_TO_FOREGROUND)
                    if (e.getEventType() == 1 && want.contains(e.getPackageName())) {
                        JSObject o = new JSObject();
                        o.put("pkg", e.getPackageName());
                        o.put("at", e.getTimeStamp());
                        out.put(o);
                        n++;
                    }
                }
            }
        } catch (Exception ignored) { }
        r.put("events", out);
        call.resolve(r);
    }

    // ---------------------------------------------------------------- perekam latar (Rest LIFE OS)
    // Rekaman berjalan di layanan latar depan (AhRecService), jadi tetap jalan walau pindah aplikasi / layar mati.

    @PluginMethod
    public void recStart(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "recPermission");
            return;
        }
        startRecService(call);
    }

    @PermissionCallback
    private void recPermission(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) startRecService(call);
        else call.reject("not-allowed");
    }

    private void startRecService(final PluginCall call) {
        try {
            String name = call.getString("name", "rekaman");
            String title = call.getString("title", "Sedang merekam");
            Double maxMin = call.getDouble("maxMin", 60.0);
            double mm = maxMin == null ? 60.0 : Math.max(1.0, Math.min(240.0, maxMin));
            File dir = new File(getContext().getFilesDir(), "rec");
            if (!dir.exists()) dir.mkdirs();
            File f = new File(dir, name.replaceAll("[^A-Za-z0-9._-]", "_") + "-" + System.currentTimeMillis() + ".m4a");
            Intent i = new Intent(getContext(), AhRecService.class);
            i.setAction(AhRecService.ACTION_START);
            i.putExtra(AhRecService.EXTRA_PATH, f.getAbsolutePath());
            i.putExtra(AhRecService.EXTRA_TITLE, title);
            i.putExtra(AhRecService.EXTRA_MAX_MS, (long) (mm * 60000.0));
            AhRecService.error = null;
            if (Build.VERSION.SDK_INT >= 26) getContext().startForegroundService(i);
            else getContext().startService(i);
            final long t0 = System.currentTimeMillis();
            final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
            h.postDelayed(new Runnable() {
                @Override
                public void run() {
                    if (AhRecService.running) { call.resolve(recInfo()); return; }
                    if (AhRecService.error != null) { call.reject(AhRecService.error); return; }
                    if (System.currentTimeMillis() - t0 < 3000) { h.postDelayed(this, 150); return; }
                    call.reject("rec-timeout");
                }
            }, 200);
        } catch (Exception e) {
            call.reject("rec-failed: " + e.getMessage());
        }
    }

    private JSObject recInfo() {
        JSObject r = new JSObject();
        r.put("on", AhRecService.running);
        r.put("path", AhRecService.path);
        r.put("startedAt", AhRecService.startedAt);
        r.put("stoppedAt", AhRecService.stoppedAt);
        if (AhRecService.error != null) r.put("error", AhRecService.error);
        if (AhRecService.path != null) {
            File f = new File(AhRecService.path);
            r.put("size", f.exists() ? f.length() : 0L);
        }
        return r;
    }

    @PluginMethod
    public void recState(PluginCall call) {
        call.resolve(recInfo());
    }

    @PluginMethod
    public void recStop(final PluginCall call) {
        if (!AhRecService.running) { call.resolve(recInfo()); return; }
        try {
            Intent i = new Intent(getContext(), AhRecService.class);
            i.setAction(AhRecService.ACTION_STOP);
            getContext().startService(i);
        } catch (Exception ignored) {
        }
        final long t0 = System.currentTimeMillis();
        final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
        h.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (AhRecService.running && System.currentTimeMillis() - t0 < 4000) { h.postDelayed(this, 150); return; }
                call.resolve(recInfo());
            }
        }, 150);
    }

    @PluginMethod
    public void recDelete(PluginCall call) {
        String p = call.getString("path", "");
        try {
            File dir = new File(getContext().getFilesDir(), "rec");
            File f = new File(p == null ? "" : p);
            if (f.getCanonicalPath().startsWith(dir.getCanonicalPath() + File.separator)) f.delete();
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    // ---------------------------------------------------------------- alarm di aplikasi Jam HP

    @PluginMethod
    public void setClockAlarm(PluginCall call) {
        Integer hour = call.getInt("hour");
        Integer minutes = call.getInt("minutes");
        if (hour == null || minutes == null) { call.reject("jam-kosong"); return; }
        Intent i = new Intent(android.provider.AlarmClock.ACTION_SET_ALARM);
        i.putExtra(android.provider.AlarmClock.EXTRA_HOUR, (int) hour);
        i.putExtra(android.provider.AlarmClock.EXTRA_MINUTES, (int) minutes);
        i.putExtra(android.provider.AlarmClock.EXTRA_MESSAGE, call.getString("message", "LIFE OS"));
        i.putExtra(android.provider.AlarmClock.EXTRA_VIBRATE, true);
        i.putExtra(android.provider.AlarmClock.EXTRA_SKIP_UI, Boolean.TRUE.equals(call.getBoolean("skipUi", true)));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            Activity act = getActivity();
            if (act != null) act.startActivity(i);
            else getContext().startActivity(i);
            JSObject r = new JSObject();
            r.put("ok", true);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("no-clock");
        }
    }

    @PluginMethod
    public void dismissClockAlarm(PluginCall call) {
        if (Build.VERSION.SDK_INT < 23) { call.reject("unsupported"); return; }
        Intent i = new Intent(android.provider.AlarmClock.ACTION_DISMISS_ALARM);
        i.putExtra(android.provider.AlarmClock.EXTRA_ALARM_SEARCH_MODE, android.provider.AlarmClock.ALARM_SEARCH_MODE_LABEL);
        i.putExtra(android.provider.AlarmClock.EXTRA_MESSAGE, call.getString("message", ""));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            Activity act = getActivity();
            if (act != null) act.startActivity(i);
            else getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("no-clock");
        }
    }

    // ---------------------------------------------------------------- bukti aktivitas HP (microsleep)
    // Layar menyala / HP dibuka kuncinya / aplikasi lain dibuka dalam rentang waktu (butuh Akses penggunaan).

    @PluginMethod
    public void usageActivity(PluginCall call) {
        JSObject r = new JSObject();
        JSArray screen = new JSArray();
        JSArray apps = new JSArray();
        boolean ok = usageGranted();
        r.put("ok", ok);
        if (ok) {
            Double fromD = call.getDouble("from", 0.0);
            Double toD = call.getDouble("to", (double) System.currentTimeMillis());
            long from = fromD == null ? 0L : fromD.longValue();
            long to = toD == null ? System.currentTimeMillis() : toD.longValue();
            String self = getContext().getPackageName();
            PackageManager pm = getContext().getPackageManager();
            HashMap<String, String> names = new HashMap<>();
            try {
                android.app.usage.UsageStatsManager um = (android.app.usage.UsageStatsManager) getContext().getSystemService(Context.USAGE_STATS_SERVICE);
                if (um != null && to > from) {
                    android.app.usage.UsageEvents ev = um.queryEvents(from, to);
                    android.app.usage.UsageEvents.Event e = new android.app.usage.UsageEvents.Event();
                    int n = 0;
                    while (ev.hasNextEvent() && n < 400) {
                        ev.getNextEvent(e);
                        int t = e.getEventType();
                        // 15 = SCREEN_INTERACTIVE (layar menyala), 18 = KEYGUARD_HIDDEN (kunci layar dibuka)
                        if (t == 15 || t == 18) {
                            JSObject o = new JSObject();
                            o.put("type", t == 15 ? "screen" : "unlock");
                            o.put("at", e.getTimeStamp());
                            screen.put(o);
                            n++;
                        } else if (t == 1) {
                            String p = e.getPackageName();
                            if (p == null || p.equals(self) || p.equals("android") || p.contains("systemui") || p.contains("clock") || p.contains("alarm")) continue;
                            String label = names.get(p);
                            if (label == null) {
                                try {
                                    label = pm.getApplicationLabel(pm.getApplicationInfo(p, 0)).toString();
                                } catch (Exception x) {
                                    label = p;
                                }
                                names.put(p, label);
                            }
                            JSObject o = new JSObject();
                            o.put("pkg", p);
                            o.put("label", label);
                            o.put("at", e.getTimeStamp());
                            apps.put(o);
                            n++;
                        }
                    }
                }
            } catch (Exception ignored) {
            }
        }
        r.put("screen", screen);
        r.put("apps", apps);
        call.resolve(r);
    }
}
