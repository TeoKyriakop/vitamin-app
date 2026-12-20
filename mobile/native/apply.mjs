// Adds the native pieces that `npx cap add android` does not create: the home-screen widget,
// its bridge plugin, the notification icon, and a manifest without the exact-alarm permission.
// Run from mobile/ after `npx cap sync android`.
import {cpSync, readFileSync, writeFileSync, mkdirSync} from "node:fs";
const APP = "android/app/src/main/";
const PKG = APP + "java/io/github/teokyriakop/vitamincompass/";
mkdirSync(PKG, {recursive: true});
cpSync("native/java", PKG, {recursive: true});
cpSync("native/res", APP + "res", {recursive: true});
const mf = APP + "AndroidManifest.xml";
let m = readFileSync(mf, "utf8");
if(!m.includes("xmlns:tools")) m = m.replace("<manifest ", '<manifest xmlns:tools="http://schemas.android.com/tools" ');
if(!m.includes("VcWidgetProvider")) m = m.replace("</application>", `    <receiver android:name=".VcWidgetProvider" android:exported="false" android:label="@string/app_name">
            <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/vc_widget_info" />
        </receiver>
    </application>`);
if(!m.includes("SCHEDULE_EXACT_ALARM")) m = m.replace("</manifest>", `    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />
</manifest>`);
writeFileSync(mf, m);
console.log("native extras applied");
