package io.github.teokyriakop.vitamincompass;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/** Home-screen widget: shows the next dose from "My supplements". The app writes the schedule with VcWidgetPlugin. */
public class VcWidgetProvider extends AppWidgetProvider {
    static final String PREFS = "vc_widget";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        render(context, manager, ids);
    }

    public static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, VcWidgetProvider.class));
        render(context, manager, ids);
    }

    static void render(Context context, AppWidgetManager manager, int[] ids) {
        String title = "", time = "", label = "", items = "";
        long nextAt = 0;
        try {
            String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("data", "");
            JSONObject data = (raw == null || raw.isEmpty()) ? new JSONObject() : new JSONObject(raw);
            title = data.optString("title", "");
            JSONArray slots = data.optJSONArray("slots");
            if (slots == null || slots.length() == 0) {
                items = data.optString("empty", "");
            } else {
                Calendar now = Calendar.getInstance();
                int nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
                JSONObject pick = null;
                int pickMin = 0;
                boolean tomorrow = false;
                for (int i = 0; i < slots.length(); i++) {
                    JSONObject s = slots.getJSONObject(i);
                    int m = toMin(s.optString("t", "0:0"));
                    if (m >= nowMin && (pick == null || m < pickMin)) { pick = s; pickMin = m; }
                }
                if (pick == null) {   // every dose of today has passed: show the first one of tomorrow
                    for (int i = 0; i < slots.length(); i++) {
                        JSONObject s = slots.getJSONObject(i);
                        int m = toMin(s.optString("t", "0:0"));
                        if (pick == null || m < pickMin) { pick = s; pickMin = m; }
                    }
                    tomorrow = true;
                }
                time = pick.optString("t", "") + (tomorrow ? " · " + data.optString("tomorrow", "") : "");
                label = pick.optString("label", "");
                items = pick.optString("items", "");
                Calendar at = (Calendar) now.clone();
                at.set(Calendar.HOUR_OF_DAY, pickMin / 60);
                at.set(Calendar.MINUTE, pickMin % 60);
                at.set(Calendar.SECOND, 0);
                if (tomorrow) at.add(Calendar.DAY_OF_MONTH, 1);
                nextAt = at.getTimeInMillis() + 60000L;   // one minute after this dose, move on to the next one
            }
        } catch (Exception ignored) {
        }
        if (title.isEmpty()) title = context.getString(R.string.app_name);

        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        PendingIntent open = launch == null ? null
                : PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.vc_widget);
            v.setTextViewText(R.id.vc_title, title);
            v.setTextViewText(R.id.vc_time, time);
            v.setTextViewText(R.id.vc_label, label);
            v.setTextViewText(R.id.vc_items, items);
            if (open != null) v.setOnClickPendingIntent(R.id.vc_root, open);
            manager.updateAppWidget(id, v);
        }
        if (nextAt > 0 && ids.length > 0) {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            Intent tick = new Intent(context, VcWidgetProvider.class)
                    .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            PendingIntent pi = PendingIntent.getBroadcast(context, 1, tick, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            if (am != null) am.set(AlarmManager.RTC, nextAt, pi);   // inexact: no special permission needed
        }
    }

    static int toMin(String t) {
        try {
            String[] p = t.split(":");
            return Integer.parseInt(p[0].trim()) * 60 + Integer.parseInt(p[1].trim());
        } catch (Exception e) {
            return 0;
        }
    }
}
