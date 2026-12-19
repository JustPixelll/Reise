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

/** Two independent local reminder queues. A meeting never changes the photo opt-in. */
public final class PhotoReminder extends BroadcastReceiver {
    private static final String ACTIVE = "active", WAITING = "waiting";
    private static final int REQUEST = 4103;
    private static final long HOUR = 3600000L, LEAD = 10 * 60000L;
    private static WeakReference<Activity> asking = new WeakReference<>(null);

    private enum Queue {
        PHOTOS("lotus.photos", "PHOTO_DUE", "Foto des Tages", "foto", 4104),
        MEETING("lotus.meeting", "MEETING_DUE", "Treffpunkt", "treffpunkt", 4105);

        final String channel, action, label, target;
        final int id;
        Queue(String channel, String action, String label, String target, int id) {
            this.channel = channel;
            this.action = "at.lotus.indochina." + action;
            this.label = label;
            this.target = target;
            this.id = id;
        }
        SharedPreferences prefs(Context c) {
            return c.getSharedPreferences(channel, Context.MODE_PRIVATE);
        }
    }

    private static String label(JSONObject o, String key, int max) throws JSONException {
        Object value = o.get(key);
        if (!(value instanceof String)) throw new JSONException(key);
        String s = ((String) value).trim();
        if (s.isEmpty() || s.length() > max || s.indexOf('\0') >= 0) throw new JSONException(key);
        return s;
    }

    /** Validate the entire list before replacing any existing opt-in. Ignore past items. */
    private static JSONArray parse(Queue queue, String json) throws JSONException {
        boolean meeting = queue == Queue.MEETING;
        if (meeting && json.isEmpty()) return new JSONArray();
        JSONTokener input = new JSONTokener(json);
        Object value = input.nextValue();
        if (input.nextClean() != 0) throw new JSONException("Format");
        if (meeting) {
            if (!(value instanceof JSONObject) || !"treffpunkt".equals(((JSONObject) value).get("ziel")))
                throw new JSONException("Treffpunkt");
            value = new JSONArray().put(value);
        }
        if (!(value instanceof JSONArray)) throw new JSONException("Liste");
        JSONArray items = (JSONArray) value, future = new JSONArray();
        if (items.length() > 64) throw new JSONException("Anzahl");
        long now = System.currentTimeMillis(), last = 0;
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.getJSONObject(i);
            Object timestamp = item.get("zeit");
            if (!(timestamp instanceof Long || timestamp instanceof Integer)
                    || (item.has("ziel") && !queue.target.equals(item.get("ziel"))))
                throw new JSONException("Format");
            long when = item.getLong("zeit");
            if (when <= 0 || when > now + (meeting ? 48 : 730 * 24) * HOUR || (last != 0 && when - last < HOUR))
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
        schedule(activity, Queue.PHOTOS, json);
    }

    /** One appointment, ten minutes before the meeting. Empty input cancels it. */
    public static void scheduleMeeting(Activity activity, String json) {
        schedule(activity, Queue.MEETING, json);
    }

    private static void schedule(Activity activity, Queue queue, String json) {
        if (json == null || json.length() > (queue == Queue.MEETING ? 4096 : 65536)) return;
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) return;
            try {
                JSONArray list = parse(queue, json);
                if (list.length() == 0) {
                    clear(activity, queue);
                } else if (needsPermission(activity)) {
                    clear(activity, queue);
                    queue.prefs(activity).edit().putString(WAITING, list.toString()).apply();
                    if (asking.get() != activity) {
                        asking = new WeakReference<>(activity);
                        activity.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST);
                    }
                } else {
                    start(activity, queue, list);
                }
            } catch (JSONException badInput) {
                toast(activity, "Die Erinnerungszeit ist ungültig. Bitte neu auswählen.");
            } catch (RuntimeException unavailable) {
                asking.clear();
                queue.prefs(activity).edit().remove(WAITING).apply();
                toast(activity, "Die Erinnerung konnte nicht eingerichtet werden.");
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
        boolean granted = grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED
                && !needsPermission(activity);
        for (Queue queue : Queue.values()) {
            String waiting = queue.prefs(activity).getString(WAITING, null);
            if (waiting == null) continue;
            try {
                clear(activity, queue);
                if (granted) {
                    JSONArray list = new JSONArray(waiting);
                    long now = System.currentTimeMillis();
                    while (list.length() > 0 && list.getJSONObject(0).getLong("zeit") <= now)
                        list.remove(0);
                    if (list.length() > 0) start(activity, queue, list);
                } else {
                    toast(activity, "Erinnerungen bleiben aus. Benachrichtigungen sind deaktiviert.");
                }
            } catch (JSONException | RuntimeException unavailable) {
                toast(activity, "Die Erinnerung konnte nicht eingerichtet werden.");
            }
        }
    }

    private static void toast(Context c, String text) {
        Toast.makeText(c, text, Toast.LENGTH_LONG).show();
    }

    private static void start(Activity activity, Queue queue, JSONArray list) throws JSONException {
        clear(activity, queue);
        NotificationManager manager = activity.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(
                queue.channel, queue.label, NotificationManager.IMPORTANCE_DEFAULT));
        if (!enabled(activity, queue, manager)) {
            toast(activity, "Bitte Benachrichtigungen in den Android-Einstellungen erlauben.");
            return;
        }
        arm(activity, queue, list);
    }

    private static boolean enabled(Context c, Queue queue, NotificationManager m) {
        NotificationChannel channel = m.getNotificationChannel(queue.channel);
        return !needsPermission(c) && m.areNotificationsEnabled() && channel != null
                && channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private static PendingIntent alarm(Context c, Queue queue, int flags) {
        return PendingIntent.getBroadcast(c, queue.id, new Intent(c, PhotoReminder.class).setAction(queue.action),
                flags | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void clear(Context c, Queue queue) {
        queue.prefs(c).edit().clear().apply();
        PendingIntent old = alarm(c, queue, PendingIntent.FLAG_NO_CREATE);
        if (old != null) {
            c.getSystemService(AlarmManager.class).cancel(old);
            old.cancel();
        }
        c.getSystemService(NotificationManager.class).cancel(queue.id);
    }

    private static void arm(Context c, Queue queue, JSONArray list) throws JSONException {
        if (list.length() == 0) {
            queue.prefs(c).edit().remove(ACTIVE).apply();
            return;
        }
        long next = list.getJSONObject(0).getLong("zeit");
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent operation = alarm(c, queue, PendingIntent.FLAG_UPDATE_CURRENT);
        boolean exact = false;
        if (queue == Queue.MEETING) {
            try {
                if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
                    alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, operation);
                    exact = true;
                }
            } catch (SecurityException unavailable) {
                // Permission may be revoked after checking. Never send anyone to special settings.
            }
        }
        if (!exact) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, operation);
        queue.prefs(c).edit().putString(ACTIVE, list.toString()).apply();
    }

    @Override public void onReceive(Context c, Intent intent) {
        String action = intent.getAction();
        boolean restart = Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action);
        for (Queue queue : Queue.values())
            if (restart || queue.action.equals(action)) process(c, queue);
    }

    private static void process(Context c, Queue queue) {
        String saved = queue.prefs(c).getString(ACTIVE, null);
        if (saved == null) return;
        try {
            NotificationManager m = c.getSystemService(NotificationManager.class);
            if (!enabled(c, queue, m)) {
                clear(c, queue);
                return;
            }
            long now = System.currentTimeMillis();
            JSONArray list = new JSONArray(saved);
            JSONObject due = null;
            while (list.length() > 0 && list.getJSONObject(0).getLong("zeit") <= now)
                due = (JSONObject) list.remove(0);
            arm(c, queue, list);
            // Do not catch up with a backlog after a restart or long battery-saving delay.
            if (due == null) return;
            long late = now - due.getLong("zeit");
            if (late >= (queue == Queue.MEETING ? LEAD : 4 * HOUR)) return;
            Intent open = new Intent().setClassName(c, c.getPackageName() + ".MainActivity")
                    .putExtra("ziel", queue.target)
                    .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent tap = PendingIntent.getActivity(c, queue.id, open,
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            int icon = c.getResources().getIdentifier("lotus_mono", "drawable", c.getPackageName());
            String body = due.getString("text");
            m.notify(queue.id, new Notification.Builder(c, queue.channel)
                    .setSmallIcon(icon != 0 ? icon : android.R.drawable.ic_menu_camera)
                    .setContentTitle(due.getString("titel")).setContentText(body)
                    .setStyle(new Notification.BigTextStyle().bigText(body))
                    .setVisibility(Notification.VISIBILITY_SECRET)
                    .setTimeoutAfter(queue == Queue.MEETING ? LEAD - late : 6 * HOUR).setAutoCancel(true).setContentIntent(tap).build());
        } catch (JSONException | RuntimeException unavailable) {
            // A revoked permission or invalid stored list must not crash the receiver.
            queue.prefs(c).edit().remove(ACTIVE).apply();
        }
    }
}
