package at.lotus.indochina;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.widget.Toast;

import java.lang.ref.WeakReference;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.json.JSONTokener;

/** Optional local photo prompts. A single inexact alarm covers the next entry. */
public final class PhotoReminder extends BroadcastReceiver {
    private static final String CHANNEL = "lotus.photos", DUE = "at.lotus.indochina.PHOTO_DUE";
    private static final String ACTIVE = "active", WAITING = "waiting";
    private static final int REQUEST = 4103, ID = 4104;
    private static final long HOUR = 3600000L;
    private static WeakReference<Activity> asking = new WeakReference<>(null);

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE);
    }

    private static String label(JSONObject o, String key, int max) throws JSONException {
        Object value = o.get(key);
        if (!(value instanceof String)) throw new JSONException(key);
        String s = ((String) value).trim();
        if (s.isEmpty() || s.length() > max || s.indexOf('\0') >= 0) throw new JSONException(key);
        return s;
    }

    /** Validate the entire list before replacing any existing opt-in. Ignore past items. */
    private static JSONArray parse(String json) throws JSONException {
        JSONTokener input = new JSONTokener(json);
        Object value = input.nextValue();
        if (!(value instanceof JSONArray) || input.nextClean() != 0) throw new JSONException("Liste");
        JSONArray items = (JSONArray) value, future = new JSONArray();
        if (items.length() > 64) throw new JSONException("Anzahl");
        long now = System.currentTimeMillis(), last = 0;
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.getJSONObject(i);
            Object timestamp = item.get("zeit");
            if (!(timestamp instanceof Long || timestamp instanceof Integer)
                    || (item.has("ziel") && !"foto".equals(item.get("ziel"))))
                throw new JSONException("Format");
            long when = item.getLong("zeit");
            if (when <= 0 || when > now + 730 * 24 * HOUR || (last != 0 && when - last < HOUR))
                throw new JSONException("Zeit");
            last = when;
            JSONObject clean = new JSONObject().put("zeit", when)
                    .put("titel", label(item, "titel", 128)).put("text", label(item, "text", 512));
            if (when > now) future.put(clean);
        }
        return future;
    }

    /** Call only on a deliberate change in the local photo-book settings. [] disables. */
    public static void schedule(Activity activity, String json) {
        if (json == null || json.length() > 65536) return;
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) return;
            try {
                JSONArray list = parse(json);
                if (list.length() == 0) {
                    clear(activity);
                } else if (needsPermission(activity)) {
                    prefs(activity).edit().putString(WAITING, list.toString()).apply();
                    if (asking.get() != activity) {
                        asking = new WeakReference<>(activity);
                        activity.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST);
                    }
                } else {
                    start(activity, list);
                }
            } catch (JSONException badInput) {
                toast(activity, "Die Fotozeiten sind ungültig. Bitte neu auswählen.");
            } catch (RuntimeException unavailable) {
                asking.clear();
                prefs(activity).edit().remove(WAITING).apply();
                toast(activity, "Die Fotoerinnerung konnte nicht eingerichtet werden.");
            }
        });
    }

    private static boolean needsPermission(Context c) {
        return Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(
                Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED;
    }

    public static void onPermissionResult(Activity activity, int code, int[] grants) {
        if (code != REQUEST) return;
        asking.clear();
        String waiting = prefs(activity).getString(WAITING, null);
        if (waiting == null) return; // User disabled the reminder while permission was pending.
        prefs(activity).edit().remove(WAITING).apply();
        try {
            if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED
                    && !needsPermission(activity)) {
                start(activity, new JSONArray(waiting));
                return;
            }
            clear(activity);
            toast(activity, "Fotoerinnerungen bleiben aus. Benachrichtigungen sind deaktiviert.");
        } catch (JSONException | RuntimeException unavailable) {
            toast(activity, "Die Fotoerinnerung konnte nicht eingerichtet werden.");
        }
    }

    private static void toast(Context c, String text) {
        Toast.makeText(c, text, Toast.LENGTH_LONG).show();
    }

    private static void start(Activity activity, JSONArray list) throws JSONException {
        clear(activity);
        NotificationManager manager = activity.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(
                CHANNEL, "Foto des Tages", NotificationManager.IMPORTANCE_DEFAULT));
        if (!enabled(activity, manager)) {
            toast(activity, "Bitte Fotoerinnerungen in den Android-Einstellungen erlauben.");
            return;
        }
        arm(activity, list);
    }

    private static boolean enabled(Context c, NotificationManager m) {
        NotificationChannel channel = m.getNotificationChannel(CHANNEL);
        return !needsPermission(c) && m.areNotificationsEnabled() && channel != null
                && channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private static PendingIntent alarm(Context c, int flags) {
        return PendingIntent.getBroadcast(c, ID, new Intent(c, PhotoReminder.class).setAction(DUE),
                flags | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void clear(Context c) {
        prefs(c).edit().clear().apply();
        PendingIntent old = alarm(c, PendingIntent.FLAG_NO_CREATE);
        if (old != null) {
            c.getSystemService(AlarmManager.class).cancel(old);
            old.cancel();
        }
        c.getSystemService(NotificationManager.class).cancel(ID);
    }

    private static void arm(Context c, JSONArray list) throws JSONException {
        if (list.length() == 0) {
            prefs(c).edit().remove(ACTIVE).apply();
            return;
        }
        long next = list.getJSONObject(0).getLong("zeit");
        c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP, next, alarm(c, PendingIntent.FLAG_UPDATE_CURRENT));
        prefs(c).edit().putString(ACTIVE, list.toString()).apply();
    }

    @Override public void onReceive(Context c, Intent intent) {
        String action = intent.getAction();
        if (!DUE.equals(action) && !Intent.ACTION_BOOT_COMPLETED.equals(action)
                && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) return;
        String saved = prefs(c).getString(ACTIVE, null);
        if (saved == null) return;
        try {
            NotificationManager m = c.getSystemService(NotificationManager.class);
            if (!enabled(c, m)) {
                clear(c);
                return;
            }
            long now = System.currentTimeMillis();
            JSONArray list = new JSONArray(saved);
            JSONObject due = null;
            while (list.length() > 0 && list.getJSONObject(0).getLong("zeit") <= now)
                due = (JSONObject) list.remove(0);
            arm(c, list);
            // Do not catch up with a backlog after a restart or long battery-saving delay.
            if (due == null || now - due.getLong("zeit") > 4 * HOUR) return;
            Intent open = new Intent().setClassName(c, c.getPackageName() + ".MainActivity")
                    .putExtra("ziel", "foto")
                    .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent tap = PendingIntent.getActivity(c, ID, open,
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            int icon = c.getResources().getIdentifier("lotus_mono", "drawable", c.getPackageName());
            String body = due.getString("text");
            m.notify(ID, new Notification.Builder(c, CHANNEL)
                    .setSmallIcon(icon != 0 ? icon : android.R.drawable.ic_menu_camera)
                    .setContentTitle(due.getString("titel")).setContentText(body)
                    .setStyle(new Notification.BigTextStyle().bigText(body))
                    .setVisibility(Notification.VISIBILITY_SECRET)
                    .setTimeoutAfter(6 * HOUR).setAutoCancel(true).setContentIntent(tap).build());
        } catch (JSONException | RuntimeException unavailable) {
            // A revoked permission or invalid stored list must not crash the receiver.
            prefs(c).edit().remove(ACTIVE).apply();
        }
    }
}
