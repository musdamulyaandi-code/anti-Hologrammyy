package com.antihologram.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/**
 * Layar Lite: tampil di atas layar kunci tanpa membuka kunci HP.
 * Isinya halaman lite.html dari aset aplikasi (asal sendiri, terpisah dari aplikasi utama).
 * Aplikasi penuh hanya dibuka setelah kunci HP dibuka.
 */
public class AhLiteActivity extends Activity {
    private static final int BG = 0xFF0B0D1A;
    private static final String HOST = "lifeos-lite.local";
    private WebView web;
    /** Sedang menunggu kunci HP dibuka untuk masuk ke aplikasi penuh: jangan ditutup dulu. */
    private boolean unlocking = false;

    @SuppressLint({ "SetJavaScriptEnabled", "AddJavascriptInterface" })
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= 27) setShowWhenLocked(true);
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
        try {
            getWindow().setStatusBarColor(BG);
            getWindow().setNavigationBarColor(BG);
        } catch (Exception ignored) {
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        web = new WebView(this);
        web.setBackgroundColor(BG);
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                return u == null || !HOST.equals(u.getHost());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return serve(request.getUrl());
            }
        });
        web.addJavascriptInterface(new Bridge(), "LiteBridge");
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        // Android 15+ (target 35+): tampilan selalu edge-to-edge, jadi bilah sistem dan keyboard diberi ruang sendiri.
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        boolean add = getIntent() != null && getIntent().getBooleanExtra(AhLite.EXTRA_ADD, false);
        web.loadUrl("https://" + HOST + "/lite.html" + (add ? "#add" : ""));
    }

    /** Hanya file di folder aset aplikasi yang boleh dimuat. */
    private WebResourceResponse serve(Uri u) {
        if (u == null || !HOST.equals(u.getHost())) return blocked();
        String p = u.getPath() == null ? "" : u.getPath();
        if (p.startsWith("/")) p = p.substring(1);
        if (p.isEmpty() || p.contains("..")) return blocked();
        String mime = "application/octet-stream";
        if (p.endsWith(".html")) mime = "text/html";
        else if (p.endsWith(".css")) mime = "text/css";
        else if (p.endsWith(".js")) mime = "application/javascript";
        else if (p.endsWith(".woff2")) mime = "font/woff2";
        else if (p.endsWith(".woff")) mime = "font/woff";
        else if (p.endsWith(".ttf")) mime = "font/ttf";
        else if (p.endsWith(".png")) mime = "image/png";
        else if (p.endsWith(".svg")) mime = "image/svg+xml";
        try {
            InputStream in = getAssets().open("public/" + p);
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            return new WebResourceResponse(mime, mime.startsWith("text/") || mime.endsWith("javascript") ? "utf-8" : null, 200, "OK", h, in);
        } catch (Exception e) {
            return blocked();
        }
    }

    private WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new java.io.ByteArrayInputStream(new byte[0]));
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (web != null && intent != null && intent.getBooleanExtra(AhLite.EXTRA_ADD, false)) {
            web.evaluateJavascript("window.LiteAdd&&window.LiteAdd()", null);
        }
    }

    /** Layar Lite hanya panel sesaat: begitu layar mati atau pindah aplikasi, ditutup. */
    @Override
    protected void onStop() {
        super.onStop();
        if (!isChangingConfigurations() && !unlocking) finish();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("window.LiteRefresh&&window.LiteRefresh()", null);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        goBack();
    }

    private void goBack() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("(function(){try{return window.LiteBack&&window.LiteBack()?'1':'0'}catch(e){return '0'}})()",
                value -> {
                    if (!"\"1\"".equals(value)) finish();
                });
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.removeJavascriptInterface("LiteBridge");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** Buka aplikasi penuh: kunci HP dibuka dulu (sidik jari/PIN), baru aplikasinya. */
    private void openApp(String aksi) {
        final Intent i = new Intent(this, MainActivity.class);
        boolean has = aksi != null && !aksi.isEmpty();
        i.setAction("com.antihologram.app.LITE_" + (has ? aksi : "OPEN"));
        if (has) i.putExtra(AhWidgetProvider.EXTRA_AKSI, aksi);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && km != null && km.isKeyguardLocked()) {
            unlocking = true;
            km.requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() {
                @Override
                public void onDismissSucceeded() {
                    unlocking = false;
                    startActivity(i);
                    finish();
                }

                @Override
                public void onDismissCancelled() {
                    unlocking = false;
                }

                @Override
                public void onDismissError() {
                    unlocking = false;
                }
            });
        } else {
            startActivity(i);
            finish();
        }
    }

    /** Dipanggil halaman lite.html. */
    final class Bridge {
        @JavascriptInterface
        public String state() {
            String s = AhLite.prefs(getApplicationContext()).getString(AhLite.K_SNAP, null);
            return "{\"snap\":" + (s == null ? "null" : s) + ",\"queue\":" + AhLite.queue(getApplicationContext()).toString() + "}";
        }

        @JavascriptInterface
        public String push(String json) {
            try {
                return AhLite.add(getApplicationContext(), new JSONObject(json)) ? "ok" : "";
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void open(String aksi) {
            runOnUiThread(() -> openApp(aksi));
        }

        @JavascriptInterface
        public void close() {
            runOnUiThread(AhLiteActivity.this::finish);
        }
    }
}
