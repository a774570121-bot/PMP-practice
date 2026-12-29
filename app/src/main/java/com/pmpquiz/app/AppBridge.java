package com.pmpquiz.app;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;

/**
 * 网页层与原生层的桥（window.AppBridge）。
 * 必须是 public class + public 方法，WebView 才能反射到。
 */
public class AppBridge {

    private final Activity act;
    private final Handler ui = new Handler(Looper.getMainLooper());
    static final int REQ_NOTIFY = 77;

    AppBridge(Activity a) { this.act = a; }

    @JavascriptInterface
    public String state() {
        try {
            return "{\"enabled\":" + Reminders.enabled(act)
                    + ",\"times\":\"" + Reminders.times(act) + "\""
                    + ",\"lastActive\":\"" + Reminders.lastActive(act) + "\""
                    + ",\"doneToday\":" + Reminders.doneToday(act)
                    + ",\"canNotify\":" + Reminders.canNotify(act)
                    + ",\"today\":\"" + Reminders.today() + "\"}";
        } catch (Exception e) {
            return "{}";
        }
    }

    @JavascriptInterface
    public void markActive(String date) {
        Reminders.markActive(act, date);
    }

    @JavascriptInterface
    public void setEnabled(final boolean on) {
        ui.post(new Runnable() {
            public void run() {
                Reminders.setEnabled(act, on);
                if (on && Build.VERSION.SDK_INT >= 33
                        && act.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    act.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY);
                }
            }
        });
    }

    @JavascriptInterface
    public void setTimes(final String csv) {
        ui.post(new Runnable() {
            public void run() { Reminders.setTimes(act, csv); }
        });
    }

    @JavascriptInterface
    public void preview(final int slot) {
        ui.postDelayed(new Runnable() {
            public void run() {
                Reminders.ensureChannel(act);
                Reminders.notify(act, slot);
            }
        }, 1200);
    }

    /**
     * 复制文本到系统剪贴板（「关于我们」里的 QQ 群号用）。
     * WebView 里 navigator.clipboard 需要 secure context，asset 页面拿不到，
     * 所以优先走原生剪贴板，失败再退回 JS 的 execCommand。
     */
    @JavascriptInterface
    public boolean copy(String text) {
        try {
            android.content.ClipboardManager cm = (android.content.ClipboardManager)
                    act.getSystemService(android.content.Context.CLIPBOARD_SERVICE);
            if (cm == null) return false;
            cm.setPrimaryClip(android.content.ClipData.newPlainText("PMP", text));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * 用系统浏览器打开外部链接（关于我们里的 GitHub 项目地址）。
     * 不用 WebView 内跳转，避免把 App 页面顶掉后又回不来。
     * 返回 true 表示已成功发起跳转。
     */
    @JavascriptInterface
    public boolean open(String url) {
        try {
            if (url == null) return false;
            String u = url.trim();
            if (!u.startsWith("http://") && !u.startsWith("https://")) return false;
            final android.content.Intent it = new android.content.Intent(
                    android.content.Intent.ACTION_VIEW, android.net.Uri.parse(u));
            it.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            ui.post(new Runnable() {
                public void run() {
                    try { act.startActivity(it); } catch (Exception ignored) {}
                }
            });
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
