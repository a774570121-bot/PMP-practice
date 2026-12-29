package com.pmpquiz.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * 每日打卡提醒：三个时间点各一个 AlarmManager 闹钟，触发时若当天还没答题就发通知。
 * 打卡状态由网页层在每答一题时通过 AppBridge.markActive() 写进 SharedPreferences。
 */
public class Reminders {

    static final String PREFS = "pmp_reminder";
    static final String K_ENABLED = "enabled";
    static final String K_TIMES = "times";
    static final String K_ACTIVE = "lastActive";
    static final String DEFAULT_TIMES = "12:25,18:25,22:25";
    static final String CHANNEL = "pmp_daily";
    static final int REQ_BASE = 1200;
    static final int NOTIFY_BASE = 9600;

    static SharedPreferences sp(Context c) {
        return c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static boolean enabled(Context c) {
        return sp(c).getBoolean(K_ENABLED, true);
    }

    static String times(Context c) {
        return sp(c).getString(K_TIMES, DEFAULT_TIMES);
    }

    static String lastActive(Context c) {
        return sp(c).getString(K_ACTIVE, "");
    }

    static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    static boolean doneToday(Context c) {
        return today().equals(lastActive(c));
    }

    static void markActive(Context c, String date) {
        String d = (date != null && date.length() >= 10) ? date.substring(0, 10) : today();
        sp(c).edit().putString(K_ACTIVE, d).apply();
    }

    static void setEnabled(Context c, boolean v) {
        sp(c).edit().putBoolean(K_ENABLED, v).apply();
        if (v) scheduleAll(c); else cancelAll(c);
    }

    /** 只接受合法 HH:mm，去重并按时间升序，最多 6 个；一个都不合法就退回默认。 */
    static String normalize(String csv) {
        List<Integer> mins = new ArrayList<Integer>();
        if (csv != null) {
            String[] parts = csv.split("[,;\\s]+");
            for (String p : parts) {
                int idx = p.indexOf(':');
                if (idx <= 0) continue;
                try {
                    int h = Integer.parseInt(p.substring(0, idx).trim());
                    int m = Integer.parseInt(p.substring(idx + 1).trim());
                    if (h < 0 || h > 23 || m < 0 || m > 59) continue;
                    int key = h * 60 + m;
                    if (!mins.contains(key)) mins.add(key);
                } catch (Exception ignore) { }
            }
        }
        if (mins.isEmpty()) {
            csv = DEFAULT_TIMES;
            for (String p : csv.split(",")) {
                String[] hm = p.split(":");
                mins.add(Integer.parseInt(hm[0]) * 60 + Integer.parseInt(hm[1]));
            }
        }
        Collections.sort(mins);
        while (mins.size() > 6) mins.remove(mins.size() - 1);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < mins.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(String.format(Locale.US, "%02d:%02d", mins.get(i) / 60, mins.get(i) % 60));
        }
        return sb.toString();
    }

    static void setTimes(Context c, String csv) {
        String v = normalize(csv);
        sp(c).edit().putString(K_TIMES, v).apply();
        cancelAll(c);
        scheduleAll(c);
    }

    /** 把每个时间点都摆到"下一次到来"的时刻：今天还没到就今天，已过就明天。 */
    static void scheduleAll(Context c) {
        if (!enabled(c)) return;
        String[] parts = times(c).split(",");
        for (int i = 0; i < parts.length && i < 6; i++) {
            String[] hm = parts[i].split(":");
            try {
                scheduleAt(c, i, Integer.parseInt(hm[0]), Integer.parseInt(hm[1]));
            } catch (Exception ignore) { }
        }
    }

    static void scheduleAt(Context c, int idx, int hour, int minute) {
        Context app = c.getApplicationContext();
        AlarmManager am = (AlarmManager) app.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, minute);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis()) {
            cal.add(Calendar.DAY_OF_MONTH, 1);
        }
        PendingIntent pi = pi(app, idx, hour, minute);
        if (Build.VERSION.SDK_INT >= 23) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        } else {
            am.set(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        }
    }

    static void cancelAll(Context c) {
        Context app = c.getApplicationContext();
        AlarmManager am = (AlarmManager) app.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        String[] parts = times(c).split(",");
        for (int i = 0; i < parts.length && i < 6; i++) {
            String[] hm = parts[i].split(":");
            try {
                am.cancel(pi(app, i, Integer.parseInt(hm[0]), Integer.parseInt(hm[1])));
            } catch (Exception ignore) { }
        }
    }

    static PendingIntent pi(Context c, int idx, int hour, int minute) {
        Intent it = new Intent(c, ReminderReceiver.class);
        it.setAction("com.pmpquiz.app.REMIND");
        it.putExtra("slot", idx);
        it.putExtra("hour", hour);
        it.putExtra("minute", minute);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(c, REQ_BASE + idx, it, flags);
    }

    static boolean canNotify(Context c) {
        if (Build.VERSION.SDK_INT >= 33) {
            return c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
        }
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        return nm == null || nm.areNotificationsEnabled();
    }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "刷题打卡提醒", NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription("每天三次提醒，当天已打卡就不提醒");
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);
    }

    static String[] copy(int slot) {
        switch (slot) {
            case 0:
                return new String[]{"该刷题了 ☕", "今天还没打卡，刷 20 题就收工"};
            case 1:
                return new String[]{"晚饭后一局？", "今日还没打卡，20 分钟能刷 15 题"};
            default:
                return new String[]{"最后提醒 · 连续打卡要断了", "刷 10 题也算打卡，现在开始还来得及"};
        }
    }

    static Intent openApp(Context c) {
        Intent it = new Intent(c, MainActivity.class);
        it.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        it.putExtra("fromReminder", 1);
        return it;
    }

    @SuppressWarnings("deprecation")
    static void notify(Context c, int slot) {
        if (!canNotify(c)) return;
        ensureChannel(c);
        Context app = c.getApplicationContext();
        String[] t = copy(slot);
        Intent open = openApp(app);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent content = PendingIntent.getActivity(app, REQ_BASE + 90 + slot, open, flags);

        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            b = new Notification.Builder(app, CHANNEL);
        } else {
            b = new Notification.Builder(app);
            b.setPriority(Notification.PRIORITY_DEFAULT);
        }
        b.setSmallIcon(R.drawable.ic_notify)
         .setContentTitle(t[0])
         .setContentText(t[1])
         .setStyle(new Notification.BigTextStyle().bigText(t[1] + "。打开 App 直接继续上次的进度。"))
         .setAutoCancel(true)
         .setContentIntent(content)
         .setDefaults(Notification.DEFAULT_VIBRATE);

        NotificationManager nm = (NotificationManager) app.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        try {
            nm.notify(NOTIFY_BASE + slot, b.build());
        } catch (Exception ignore) { }
    }
}
