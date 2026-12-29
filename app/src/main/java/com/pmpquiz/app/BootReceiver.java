package com.pmpquiz.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 重启后闹钟会全部丢失，开机广播里重新摆一遍。 */
public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String a = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a)
                || "android.intent.action.QUICKBOOT_POWERON".equals(a)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) {
            if (Reminders.enabled(context)) Reminders.scheduleAll(context);
        }
    }
}
