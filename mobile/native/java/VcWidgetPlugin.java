package io.github.teokyriakop.vitamincompass;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lets the web app hand its daily schedule to the home-screen widget. */
@CapacitorPlugin(name = "VcWidget")
public class VcWidgetPlugin extends Plugin {
    @PluginMethod
    public void set(PluginCall call) {
        String data = call.getString("data", "");
        getContext().getSharedPreferences(VcWidgetProvider.PREFS, Context.MODE_PRIVATE).edit().putString("data", data).apply();
        VcWidgetProvider.refresh(getContext());
        call.resolve();
    }
}
