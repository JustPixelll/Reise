package at.lotus.indochina;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient.FileChooserParams;
import android.widget.Toast;

import java.io.InputStream;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;

/** WebView file inputs. Only the system picker or camera grants access to the selected files. */
final class PhotoPicker {
    private static final int PICK = 4101, CAPTURE = 4102, MAX_IMAGES = 100;
    private static final int GRANTS = Intent.FLAG_GRANT_READ_URI_PERMISSION
            | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;

    private final Activity activity;
    private final ContentResolver resolver;
    private final Set<String> types = new LinkedHashSet<>();
    private ValueCallback<Uri[]> pending;
    private Uri cameraOutput;
    private boolean multiple;
    private int request;

    PhotoPicker(Activity activity) {
        this.activity = activity;
        resolver = activity.getContentResolver();
    }

    private void acceptTypes(String[] values) {
        types.clear();
        if (values != null) for (String value : values) {
            if (value == null) continue;
            for (String item : value.split(",")) {
                String type = item.trim().toLowerCase(Locale.ROOT);
                if (type.equals(".zip")) type = "application/zip";
                else if (type.equals(".json")) type = "application/json";
                else if (type.startsWith(".")) {
                    type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(type.substring(1));
                }
                if (type == null || type.startsWith("image/svg")) continue;
                if (type.equals("application/zip") || type.equals("application/x-zip-compressed")) {
                    types.add("application/zip");
                    types.add("application/x-zip-compressed");
                } else if (type.equals("application/json") || type.equals("text/json")) {
                    types.add("application/json");
                    types.add("text/json");
                } else if (type.startsWith("image/")) types.add(type);
            }
        }
        if (types.isEmpty()) types.add("image/*");
    }

    boolean choose(ValueCallback<Uri[]> callback, FileChooserParams params) {
        if (pending != null) {
            callback.onReceiveValue(null);
            return true;
        }
        pending = callback;
        multiple = params != null && params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE;
        acceptTypes(params == null ? null : params.getAcceptTypes());
        boolean backup = types.contains("application/zip") || types.contains("application/json");
        if (params != null && !backup && params.isCaptureEnabled()
                && Build.VERSION.SDK_INT >= 29 && (types.contains("image/*") || types.contains("image/jpeg"))) {
            try {
                openCamera();
                return true;
            } catch (RuntimeException unavailable) {
                finishCapture(false);
                message("Kamera nicht verfügbar. Bitte ein Foto auswählen.");
            }
        }
        request = PICK;
        if (params != null && !backup && Build.VERSION.SDK_INT >= 33) {
            try {
                Intent picker = new Intent(MediaStore.ACTION_PICK_IMAGES)
                        .setType(types.size() == 1 ? types.iterator().next() : "image/*");
                if (multiple) picker.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX,
                        Math.min(MAX_IMAGES, MediaStore.getPickImagesMaxLimit()));
                activity.startActivityForResult(picker, PICK);
                return true;
            } catch (RuntimeException unavailable) {
                // Older or restricted devices can still select via the Documents UI.
            }
        }
        try {
            Intent docs = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple);
            Set<String> filters = new LinkedHashSet<>(types);
            if (backup) filters.add("application/octet-stream");
            if (types.contains("application/json")) filters.add("text/plain");
            if (filters.size() == 1) docs.setType(filters.iterator().next());
            else docs.setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, filters.toArray(new String[0]));
            activity.startActivityForResult(docs, PICK);
        } catch (RuntimeException unavailable) {
            message("Dateiauswahl derzeit nicht verfügbar.");
            close();
        }
        return true;
    }

    private void openCamera() {
        // IS_PENDING would prevent the external camera app from writing the photo.
        ContentValues metadata = new ContentValues();
        metadata.put(MediaStore.MediaColumns.DISPLAY_NAME, "Lotus_" + System.currentTimeMillis() + ".jpg");
        metadata.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
        metadata.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DCIM + "/Lotus");
        cameraOutput = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, metadata);
        if (cameraOutput == null) throw new IllegalStateException("MediaStore unavailable");
        Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                .putExtra(MediaStore.EXTRA_OUTPUT, cameraOutput)
                .addFlags(GRANTS);
        camera.setClipData(ClipData.newRawUri("Lotus", cameraOutput));
        request = CAPTURE;
        activity.startActivityForResult(camera, CAPTURE);
    }

    private void finishCapture(boolean keep) {
        Uri output = cameraOutput;
        cameraOutput = null;
        if (output == null) return;
        try { activity.revokeUriPermission(output, GRANTS); } catch (RuntimeException ignored) {}
        if (!keep) {
            try { resolver.delete(output, null, null); } catch (RuntimeException ignored) {}
        }
    }

    private boolean validPhoto() {
        if (cameraOutput == null) return false;
        try (InputStream input = resolver.openInputStream(cameraOutput)) {
            return input != null && input.read() != -1;
        } catch (Exception unreadable) { return false; }
    }

    private boolean allowed(Uri uri) {
        if (uri == null || !"content".equals(uri.getScheme()) || uri.getAuthority() == null) return false;
        try {
            String type = resolver.getType(uri);
            if (type == null) return false;
            type = type.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
            if (type.startsWith("image/")) {
                return !type.startsWith("image/svg") && (types.contains("image/*") || types.contains(type));
            }
            if (types.contains(type)) return true;
            // Documents providers occasionally label backups as generic binary or plain text.
            if (!types.contains("application/zip") && !types.contains("application/json")) return false;
            if (!type.equals("application/octet-stream") && !type.equals("text/plain")) return false;
            try (Cursor c = resolver.query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                if (c == null || !c.moveToFirst() || c.isNull(0)) return false;
                String name = c.getString(0).toLowerCase(Locale.ROOT);
                return (types.contains("application/json") && name.endsWith(".json"))
                        || (types.contains("application/zip") && name.endsWith(".zip")
                            && type.equals("application/octet-stream"));
            }
        } catch (RuntimeException unreadable) { return false; }
    }

    void result(int requestCode, int resultCode, Intent data) {
        if (pending == null || request != requestCode) return;
        Set<Uri> selected = new LinkedHashSet<>();
        if (resultCode == Activity.RESULT_OK) {
            if (request == CAPTURE) {
                // Never trust a substitute URI from the camera.
                if (validPhoto()) selected.add(cameraOutput);
            } else if (data != null) {
                ClipData clips = data.getClipData();
                if (clips != null) {
                    int limit = Math.min(clips.getItemCount(), multiple ? MAX_IMAGES : 1);
                    for (int i = 0; i < limit; i++) {
                        Uri uri = clips.getItemAt(i).getUri();
                        if (allowed(uri)) selected.add(uri);
                    }
                }
                if (selected.isEmpty() && allowed(data.getData())) selected.add(data.getData());
            }
            if (selected.isEmpty()) message("Auswahl nicht lesbar. Bitte erneut versuchen.");
        }
        finishCapture(!selected.isEmpty());
        complete(selected.isEmpty() ? null : selected.toArray(new Uri[0]));
    }

    private void message(String text) {
        Toast.makeText(activity, text, Toast.LENGTH_SHORT).show();
    }

    private void complete(Uri[] files) {
        ValueCallback<Uri[]> callback = pending;
        pending = null;
        request = 0;
        if (callback != null) callback.onReceiveValue(files);
    }

    void close() {
        finishCapture(false);
        complete(null);
    }
}
