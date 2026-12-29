package com.pmpquiz.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 闹钟触发点：没打卡就发通知，然后把同一时间点的下一次摆到明天。 */
public class ReminderReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        int slot = intent.getIntExtra("slot", 2);
        int hour = intent.getIntExtra("hour", 22);
        int minute = intent.getIntExtra("minute", 25);

        if (Reminders.enabled(context) && !Reminders.doneToday(context)) {
            Reminders.notify(context, slot);
        }
        // 单次闹钟，无论发没发都要补下一天的，避免只响一天
        if (Reminders.enabled(context)) {
            Reminders.scheduleAt(context, slot, hour, minute);
        }
    }
}
