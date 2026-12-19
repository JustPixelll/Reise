package at.lotus.indochina;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** A single trusted document. The packaged guide is independent of the web deployment. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ORIGIN = "https://" + HOST;
    private static final String HOME = ORIGIN + "/assets/index.html";
    private static final int EXPORT = 2, LOCATION = 3;
    private WebView web;
    private PhotoPicker picker;
    private PhotoFiles photos;
    private boolean ready;
    private String reminderTarget;
    private boolean photoBook;
    private GeolocationPermissions.Callback location;
    private String locationOrigin;
    private byte[] exportBytes;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private volatile TextToSpeech speaker;
    private volatile boolean ttsReady;
    private volatile boolean closed;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        picker = new PhotoPicker(this);
        photos = new PhotoFiles(this);
        try (InputStream ignored = getAssets().open("claude/fotobuch.js")) {
            photoBook = true;
        } catch (IOException missing) { photoBook = false; }
        reminderTarget = target(getIntent());
        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets in = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(in.left, in.top, in.right, in.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        web.setBackgroundColor(0xfffbfaf6);
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(true);
        settings.setJavaScriptEnabled(true);
        web.setWebViewClient(new LocalClient());
        web.setWebChromeClient(new Chrome());
        web.addJavascriptInterface(new GuideActions(), "LotusAndroid");
        web.loadUrl(HOME);
    }

    private String target(Intent intent) {
        if (!photoBook || intent == null) return null;
        String t = intent.getStringExtra("ziel");
        return "foto".equals(t) || "treffpunkt".equals(t) ? t : null;
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        reminderTarget = target(intent);
        openReminderTarget();
    }

    private void openReminderTarget() {
        if (reminderTarget == null || !ready || closed) return;
        String command = "treffpunkt".equals(reminderTarget)
                ? "window.lotusZiel('treffpunkt')" : "window.lotusZiel('foto')";
        reminderTarget = null;
        web.evaluateJavascript("if (typeof window.lotusZiel === 'function') " + command + ";", null);
    }

    private void notifyUser(String message) {
        runOnUiThread(() -> {
            if (!closed) Toast.makeText(this, message, Toast.LENGTH_LONG).show();
        });
    }

    private static WebResourceResponse deny() {
        return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden", null,
            new ByteArrayInputStream(new byte[0]));
    }

    private class LocalClient extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri uri = req.getUrl();
            if (!"https".equals(uri.getScheme())) return deny();
            String host = uri.getEncodedAuthority();
            String path = uri.getEncodedPath();
            if (!req.isForMainFrame() && "lotus-duo.pixelgod56.chatgpt.site".equals(host)
                    && ("POST".equals(req.getMethod()) || "OPTIONS".equals(req.getMethod()))
                    && path != null && path.matches("/v1/(join|status|confirm|leave|get|put|list)")
                    && uri.getQuery() == null) return null;
            if (!"GET".equals(req.getMethod())) return deny();
            if (!HOST.equals(host)) {
                if (!req.isForMainFrame() && (
                    ("api.open-meteo.com".equals(host) && "/v1/forecast".equals(path)) ||
                    ("open.er-api.com".equals(host) && "/v6/latest/EUR".equals(path)))) {
                    return null;
                }
                return deny();
            }
            if (path == null || !path.matches("/assets/(claude/)?[a-zA-Z0-9_-]+\\.[a-z0-9]+")) return deny();
            String mime;
            switch (path.substring(path.lastIndexOf('.') + 1)) {
                case "html": mime = "text/html"; break;
                case "js":   mime = "text/javascript"; break;
                case "css":  mime = "text/css"; break;
                case "woff": mime = "font/woff"; break;
                case "webp": mime = "image/webp"; break;
                case "svg":  mime = "image/svg+xml"; break;
                case "png":  mime = "image/png"; break;
                default: return deny();
            }
            try {
                InputStream stream = getAssets().open(path.substring(8), AssetManager.ACCESS_STREAMING);
                return new WebResourceResponse(mime, mime.startsWith("text/") ? "UTF-8" : null, stream);
            } catch (IOException e) {
                return deny();
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (HOME.equals(u.toString())) return false;
            if (!req.isForMainFrame() || !req.hasGesture()) return true;
            Intent external;
            if ("tel".equals(u.getScheme()) && u.toString().matches("tel:\\+?[0-9]{2,18}")) {
                external = new Intent(Intent.ACTION_DIAL, u);
            } else if ("https".equals(u.getScheme()) && u.getHost() != null && !HOST.equals(u.getHost())) {
                external = new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE);
            } else return true;
            try { startActivity(external); }
            catch (RuntimeException e) { notifyUser("Keine passende App zum Öffnen gefunden."); }
            return true;
        }

        @Override public void onPageFinished(WebView view, String url) {
            if (!HOME.equals(url)) return;
            ready = true;
            openReminderTarget();
            view.evaluateJavascript("typeof window.lotusBack === 'function'", result -> {
                if (!"true".equals(result) && !closed) {
                    notifyUser("Bitte Android System WebView und Chrome aktualisieren und Lotus neu öffnen.");
                }
            });
        }
    }

    private boolean hasLocation() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
               checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void finishLocation(boolean yes) {
        if (location != null) location.invoke(locationOrigin, yes, false);
        location = null;
        locationOrigin = null;
    }

    private class Chrome extends WebChromeClient {
        @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            if ((!ORIGIN.equals(origin) && !(ORIGIN + "/").equals(origin)) || location != null) {
                cb.invoke(origin, false, false);
                return;
            }
            location = cb;
            locationOrigin = origin;
            if (hasLocation()) finishLocation(true);
            else requestPermissions(new String[] { Manifest.permission.ACCESS_COARSE_LOCATION,
                Manifest.permission.ACCESS_FINE_LOCATION }, LOCATION);
        }

        @Override public void onGeolocationPermissionsHidePrompt() { finishLocation(false); }

        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
            return picker.choose(cb, params);
        }
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(code, permissions, grants);
        if (code == LOCATION) finishLocation(hasLocation());
        if (photoBook) PhotoReminder.onPermissionResult(this, code, grants);
    }

    private void saveDocument(byte[] bytes, boolean image) {
        runOnUiThread(() -> {
            if (closed || exportBytes != null || bytes.length == 0) return;
            exportBytes = bytes;
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(image ? "image/png" : "text/plain")
                .putExtra(Intent.EXTRA_TITLE, image ? "Lotus-Reisepass.png" : "Lotus-Tagebuch.txt");
            try { startActivityForResult(i, EXPORT); }
            catch (RuntimeException e) {
                exportBytes = null;
                notifyUser("Kein Speicherort verfügbar.");
            }
        });
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        boolean content = uri != null && "content".equals(uri.getScheme());
        picker.result(code, result, data);
        if (code == EXPORT) {
            byte[] bytes = exportBytes;
            exportBytes = null;
            if (!content || bytes == null) return;
            io.execute(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(bytes);
                } catch (IOException | RuntimeException e) {
                    notifyUser("Speichern fehlgeschlagen. Bitte erneut versuchen.");
                    return;
                }
                notifyUser("Datei gespeichert.");
            });
        }
    }

    // Only the three language cards use the device's offline voices.
    private Voice offlineVoice(String tag) {
        if (!ttsReady || closed || speaker == null || tag == null || !tag.matches("(vi|km|lo)(-[a-zA-Z]{2})?")) return null;
        Locale loc = Locale.forLanguageTag(tag);
        try {
            Set<Voice> voices = speaker.getVoices();
            if (voices == null) return null;
            for (Voice v : voices) {
                if (!v.isNetworkConnectionRequired() && loc.getLanguage().equals(v.getLocale().getLanguage())) return v;
            }
        } catch (RuntimeException ignored) {}
        return null;
    }

    public final class GuideActions {
        @JavascriptInterface public String faehigkeiten() {
            boolean media = Build.VERSION.SDK_INT >= 29;
            return "{\"version\":1,\"kameraInGalerie\":" + media + ",\"erinnerungen\":" + photoBook
                + ",\"dateien\":" + media + "}";
        }
        @JavascriptInterface public void erinnerungen(String json) {
            if (photoBook && !closed) PhotoReminder.schedule(MainActivity.this, json);
        }
        @JavascriptInterface public void treffpunkt(String json) {
            if (photoBook && !closed) PhotoReminder.scheduleMeeting(MainActivity.this, json);
        }
        @JavascriptInterface public String dateiBeginn(String name, String mime) {
            return photos.dateiBeginn(name, mime);
        }
        @JavascriptInterface public boolean dateiTeil(String id, String base64) {
            return photos.dateiTeil(id, base64);
        }
        @JavascriptInterface public boolean dateiEnde(String id, String action) {
            return photos.dateiEnde(id, action);
        }

        @JavascriptInterface public void exportDiary(String text) {
            if (text != null && text.length() <= 5000000) saveDocument(text.getBytes(StandardCharsets.UTF_8), false);
            else notifyUser("Der Text ist zu lang zum Speichern.");
        }

        @JavascriptInterface public void exportPass(String png) {
            if (png == null || !png.startsWith("iVBORw0KGgo") || png.length() > 8000000) {
                notifyUser("Das Bild konnte nicht erstellt werden."); return;
            }
            try { saveDocument(Base64.decode(png, Base64.NO_WRAP), true); }
            catch (IllegalArgumentException e) { notifyUser("Bildformat ungültig."); }
        }

        @JavascriptInterface public void startVoices() {
            runOnUiThread(() -> {
                if (closed || speaker != null) return;
                try { speaker = new TextToSpeech(getApplicationContext(),
                    status -> ttsReady = status == TextToSpeech.SUCCESS); }
                catch (RuntimeException ignored) {}
            });
        }

        @JavascriptInterface public boolean canSpeak(String tag) { return offlineVoice(tag) != null; }

        @JavascriptInterface public void sayPhrase(String text, String tag) {
            if (text == null || text.length() > 600) return;
            runOnUiThread(() -> {
                Voice voice = offlineVoice(tag);
                if (voice != null) try {
                    if (speaker.setVoice(voice) == TextToSpeech.SUCCESS) {
                        speaker.setSpeechRate(.82f);
                        if (speaker.speak(text, TextToSpeech.QUEUE_FLUSH, null, "lotus") == TextToSpeech.SUCCESS) return;
                    }
                } catch (RuntimeException ignored) {}
                notifyUser("Für diese Sprache ist keine Offline-Stimme verfügbar.");
            });
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.lotusBack && window.lotusBack()", used -> {
            if (!closed && !"true".equals(used)) {
                if (web.canGoBack()) web.goBack();
                else moveTaskToBack(true);
            }
        });
    }

    @Override protected void onPause() {
        if (ttsReady && speaker != null) speaker.stop();
        web.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        web.onResume();
    }
    @Override protected void onDestroy() {
        closed = true;
        finishLocation(false);
        picker.close();
        photos.close();
        if (speaker != null) speaker.shutdown();
        io.shutdown();
        web.removeJavascriptInterface("LotusAndroid");
        web.destroy();
        super.onDestroy();
    }
}
