package at.lotus.indochina;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.widget.Toast;

import java.io.IOException;
import java.io.OutputStream;
import java.util.Base64;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/** Streams user-requested exports into new pending MediaStore rows on Android 10+. */
public final class PhotoFiles implements AutoCloseable {
    private static final int MAX_CHUNK_CHARS = 2 * 1024 * 1024;
    private static final long MAX_BYTES = 256L * 1024 * 1024;
    private static final int MAX_ACTIVE = 2;

    private static final class Pending {
        final Uri uri;
        final String mime;
        OutputStream out;
        long bytes;
        Pending(Uri uri, String mime) { this.uri = uri; this.mime = mime; }
    }

    private final Map<String, Pending> active = new HashMap<>();
    private final Activity activity;
    private final ContentResolver resolver;
    private volatile boolean closed;

    public PhotoFiles(Activity activity) {
        this.activity = activity;
        resolver = activity.getContentResolver();
    }

    private static String extension(String mime) {
        switch (mime) {
            case "image/png": return ".png";
            case "image/jpeg": return ".jpg";
            case "image/webp": return ".webp";
            case "application/pdf": return ".pdf";
            case "application/json": return ".json";
            case "application/zip": return ".zip";
            case "text/plain": return ".txt";
            default: return null;
        }
    }

    // Only the MIME allowlist controls the suffix. No caller-supplied path survives.
    private static String displayName(String name, String suffix) {
        int dot = name.lastIndexOf('.');
        String stem = (dot > 0 ? name.substring(0, dot) : name)
            .replaceAll("[^\\p{L}\\p{N} _-]+", "_").trim();
        if (stem.codePointCount(0, stem.length()) > 60)
            stem = stem.substring(0, stem.offsetByCodePoints(0, 60)).trim();
        return (stem.isEmpty() ? "Lotus" : stem) + suffix;
    }

    public synchronized String dateiBeginn(String name, String mime) {
        if (Build.VERSION.SDK_INT < 29 || closed || active.size() >= MAX_ACTIVE ||
            name == null || name.length() > 255 || mime == null || mime.length() > 96) return "";
        mime = mime.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
        String suffix = extension(mime);
        if (suffix == null) return "";
        boolean image = mime.startsWith("image/");
        Pending pending = null;
        try {
            String id = UUID.randomUUID().toString();
            ContentValues row = new ContentValues();
            row.put(MediaStore.MediaColumns.DISPLAY_NAME, displayName(name, suffix));
            row.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            row.put(MediaStore.MediaColumns.IS_PENDING, 1);
            row.put(MediaStore.MediaColumns.RELATIVE_PATH,
                (image ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS) + "/Lotus/");
            Uri collection = image
                ? MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
                : MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            Uri uri = resolver.insert(collection, row);
            if (uri == null) return "";
            pending = new Pending(uri, mime);
            pending.out = resolver.openOutputStream(uri, "w");
            if (pending.out == null) throw new IOException("MediaStore stream unavailable");
            active.put(id, pending);
            return id;
        } catch (IOException | RuntimeException e) {
            if (pending != null) discard(pending);
            return "";
        }
    }

    public synchronized boolean dateiTeil(String id, String base64) {
        Pending pending = active.get(id);
        if (pending == null) return false;
        try {
            if (base64 == null || base64.isEmpty() || base64.length() > MAX_CHUNK_CHARS)
                throw new IOException("Invalid chunk size");
            byte[] data = Base64.getDecoder().decode(base64);
            if (pending.bytes + data.length > MAX_BYTES) throw new IOException("Export too large");
            pending.out.write(data);
            pending.bytes += data.length;
            return true;
        } catch (IOException | RuntimeException e) {
            active.remove(id);
            discard(pending);
            return false;
        }
    }

    public synchronized boolean dateiEnde(String id, String aktion) {
        Pending pending = active.remove(id);
        if (pending == null) return false;
        boolean share = "teilen".equals(aktion);
        if (pending.bytes == 0 || (!share && !"sichern".equals(aktion))) {
            discard(pending);
            return false;
        }
        try {
            pending.out.close();
            pending.out = null;
            ContentValues done = new ContentValues();
            done.put(MediaStore.MediaColumns.IS_PENDING, 0);
            if (resolver.update(pending.uri, done, null, null) != 1)
                throw new IOException("MediaStore commit failed");
        } catch (IOException | RuntimeException e) {
            discard(pending);
            return false;
        }
        // The export is complete. A cancelled share must keep the saved copy.
        if (share) activity.runOnUiThread(() -> shareCopy(pending));
        return true;
    }

    private void shareCopy(Pending file) {
        if (closed || activity.isFinishing() || activity.isDestroyed()) return;
        Intent send = new Intent(Intent.ACTION_SEND).setType(file.mime)
            .putExtra(Intent.EXTRA_STREAM, file.uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(ClipData.newRawUri("Lotus", file.uri));
        try {
            activity.startActivity(Intent.createChooser(send, "Mit anderen teilen"));
        } catch (RuntimeException e) {
            Toast.makeText(activity, "Datei gespeichert. Teilen ist gerade nicht möglich.",
                Toast.LENGTH_LONG).show();
        }
    }

    private void discard(Pending pending) {
        if (pending.out != null) {
            try { pending.out.close(); } catch (IOException | RuntimeException ignored) {}
        }
        try { resolver.delete(pending.uri, null, null); } catch (RuntimeException ignored) {}
    }

    @Override public synchronized void close() {
        closed = true;
        for (Pending pending : active.values()) discard(pending);
        active.clear();
    }
}
