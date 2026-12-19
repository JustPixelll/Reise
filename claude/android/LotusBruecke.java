// Vorlage von Claude für die Android-Hülle. Nur Framework-APIs, ab Android 10 (API 29).
// Ohne Android SDK geschrieben und deshalb NICHT kompiliert oder auf einem Gerät geprüft.
// Paketnamen anpassen. Vertrag und Manifest-Einträge stehen in CLAUDE.md, Abschnitt „Android“.
package com.example.lotus;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.OutputStream;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class LotusBruecke {
    public static final int WAHL = 4101, KAMERA = 4102, MITTEILUNG = 4103;

    private final Activity activity;
    private ValueCallback<Uri[]> offen;
    private Uri kamerabild;

    private static final class Datei {
        Uri uri; String mime; OutputStream strom;
    }
    private final Map<String, Datei> dateien = new ConcurrentHashMap<>();

    public LotusBruecke(Activity activity) { this.activity = activity; }

    /* ---------- Aus JavaScript: window.LotusAndroid ---------- */

    @JavascriptInterface
    public String faehigkeiten() {
        return "{\"version\":1,\"kameraInGalerie\":true,\"erinnerungen\":true,\"dateien\":true}";
    }

    /** Ersetzt alle geplanten Erinnerungen. [{id, zeit (ms UTC), titel, text, ziel}] */
    @JavascriptInterface
    public void erinnerungen(String json) {
        Erinnerung.planen(activity.getApplicationContext(), json);
        if (Build.VERSION.SDK_INT >= 33 && json.length() > 2
                && activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            activity.runOnUiThread(() ->
                activity.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, MITTEILUNG));
        }
    }

    /** Große Dateien kommen in Teilen, weil blob:-Downloads in einer WebView nicht funktionieren. */
    @JavascriptInterface
    public String dateiBeginn(String name, String mime) {
        try {
            boolean bild = mime.startsWith("image/");
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH,
                (bild ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS) + "/Lotus");
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Datei d = new Datei();
            d.mime = mime;
            d.uri = activity.getContentResolver().insert(bild
                ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            d.strom = activity.getContentResolver().openOutputStream(d.uri);
            String id = UUID.randomUUID().toString();
            dateien.put(id, d);
            return id;
        } catch (Exception e) { return ""; }
    }

    @JavascriptInterface
    public boolean dateiTeil(String id, String base64) {
        Datei d = dateien.get(id);
        if (d == null) return false;
        try { d.strom.write(Base64.decode(base64, Base64.DEFAULT)); return true; }
        catch (Exception e) { verwerfen(id); return false; }
    }

    /** aktion: "sichern" legt nur ab, "teilen" öffnet danach das Teilen-Menü (WhatsApp usw.). */
    @JavascriptInterface
    public boolean dateiEnde(String id, String aktion) {
        Datei d = dateien.remove(id);
        if (d == null) return false;
        try {
            d.strom.close();
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.IS_PENDING, 0);
            activity.getContentResolver().update(d.uri, v, null, null);
            if ("teilen".equals(aktion)) {
                Intent i = new Intent(Intent.ACTION_SEND).setType(d.mime).putExtra(Intent.EXTRA_STREAM, d.uri);
                i.setClipData(ClipData.newRawUri("", d.uri));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                activity.runOnUiThread(() -> activity.startActivity(Intent.createChooser(i, null)));
            }
            return true;
        } catch (Exception e) { return false; }
    }

    private void verwerfen(String id) {
        Datei d = dateien.remove(id);
        if (d == null) return;
        try { d.strom.close(); } catch (Exception ignored) { }
        activity.getContentResolver().delete(d.uri, null, null);
    }

    /* ---------- <input type="file"> in WebChromeClient.onShowFileChooser ---------- */

    public boolean waehle(ValueCallback<Uri[]> antwort, WebChromeClient.FileChooserParams p) {
        if (offen != null) offen.onReceiveValue(null);
        offen = antwort;
        try {
            if (p.isCaptureEnabled()) {
                // Bild zuerst in der Galerie anlegen, dann füllt die Kamera-App genau diesen Eintrag.
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, "Lotus_" + System.currentTimeMillis() + ".jpg");
                v.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DCIM + "/Lotus");
                kamerabild = activity.getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, kamerabild);
                i.setClipData(ClipData.newRawUri("", kamerabild));
                i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                activity.startActivityForResult(i, KAMERA);
                return true;
            }
            String[] typen = p.getAcceptTypes();
            boolean bilder = typen.length > 0 && typen[0].startsWith("image/");
            boolean mehrere = p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE;
            Intent i;
            if (bilder && Build.VERSION.SDK_INT >= 33) {
                i = new Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*");
                if (mehrere) i.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX, Math.min(100, MediaStore.getPickImagesMaxLimit()));
            } else {
                i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(bilder ? "image/*" : "*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, mehrere);
            }
            activity.startActivityForResult(i, WAHL);
            return true;
        } catch (Exception e) {
            kamerabildWeg();
            offen = null;
            return false;
        }
    }

    /** Aus Activity.onActivityResult aufrufen. */
    public void ergebnis(int anfrage, int ergebnis, Intent daten) {
        if (anfrage != WAHL && anfrage != KAMERA) return;
        Uri[] wahl = null;
        if (anfrage == KAMERA) {
            if (ergebnis == Activity.RESULT_OK && kamerabild != null) wahl = new Uri[]{kamerabild};
            else kamerabildWeg();
            kamerabild = null;
        } else if (ergebnis == Activity.RESULT_OK && daten != null) {
            ClipData c = daten.getClipData();
            if (c != null) {
                wahl = new Uri[c.getItemCount()];
                for (int n = 0; n < wahl.length; n++) wahl[n] = c.getItemAt(n).getUri();
            } else if (daten.getData() != null) wahl = new Uri[]{daten.getData()};
        }
        if (offen != null) offen.onReceiveValue(wahl);
        offen = null;
    }

    private void kamerabildWeg() {
        if (kamerabild == null) return;
        ContentResolver r = activity.getContentResolver();
        try { r.delete(kamerabild, null, null); } catch (Exception ignored) { }
        kamerabild = null;
    }

    /* ---------- Erinnerungen, auch nach einem Neustart ---------- */

    /** Im Manifest als Receiver eintragen, mit BOOT_COMPLETED und MY_PACKAGE_REPLACED. */
    public static final class Erinnerung extends BroadcastReceiver {
        private static final String KANAL = "foto", ABLAGE = "lotus", SCHLUESSEL = "erinnerungen";

        @Override
        public void onReceive(Context c, Intent i) {
            if (!i.hasExtra("titel")) { // Neustart oder Update
                setzen(c, c.getSharedPreferences(ABLAGE, 0).getString(SCHLUESSEL, "[]"));
                return;
            }
            NotificationManager m = c.getSystemService(NotificationManager.class);
            m.createNotificationChannel(new NotificationChannel(KANAL, "Foto des Tages", NotificationManager.IMPORTANCE_DEFAULT));
            Intent start = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName())
                .putExtra("ziel", i.getStringExtra("ziel")).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            m.notify(1, new Notification.Builder(c, KANAL)
                .setSmallIcon(android.R.drawable.ic_menu_camera) // durch einfarbiges Lotus-Symbol ersetzen
                .setContentTitle(i.getStringExtra("titel")).setContentText(i.getStringExtra("text"))
                .setStyle(new Notification.BigTextStyle().bigText(i.getStringExtra("text")))
                .setContentIntent(PendingIntent.getActivity(c, 0, start, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
                .setAutoCancel(true).build());
        }

        static void planen(Context c, String json) {
            String alt = c.getSharedPreferences(ABLAGE, 0).getString(SCHLUESSEL, "[]");
            AlarmManager m = c.getSystemService(AlarmManager.class);
            try {
                JSONArray a = new JSONArray(alt);
                for (int n = 0; n < a.length(); n++) m.cancel(wecker(c, n, new Intent(c, Erinnerung.class)));
            } catch (Exception ignored) { }
            c.getSharedPreferences(ABLAGE, 0).edit().putString(SCHLUESSEL, json).apply();
            setzen(c, json);
        }

        private static void setzen(Context c, String json) {
            AlarmManager m = c.getSystemService(AlarmManager.class);
            try {
                JSONArray a = new JSONArray(json);
                for (int n = 0; n < a.length(); n++) {
                    JSONObject o = a.getJSONObject(n);
                    if (o.getLong("zeit") <= System.currentTimeMillis()) continue;
                    Intent i = new Intent(c, Erinnerung.class).putExtra("titel", o.getString("titel"))
                        .putExtra("text", o.getString("text")).putExtra("ziel", o.optString("ziel", "foto"));
                    m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, o.getLong("zeit"), wecker(c, n, i));
                }
            } catch (Exception ignored) { }
        }

        private static PendingIntent wecker(Context c, int n, Intent i) {
            return PendingIntent.getBroadcast(c, n, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        }
    }
}
