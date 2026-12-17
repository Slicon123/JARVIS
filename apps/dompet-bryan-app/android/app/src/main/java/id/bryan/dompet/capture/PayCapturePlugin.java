package id.bryan.dompet.capture;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONArray;
import org.json.JSONObject;

/** Capacitor plugin {@code PayCapture}: the bridge the web side calls. See NATIVE.md. */
@CapacitorPlugin(
    name = "PayCapture",
    permissions = { @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications") }
)
public class PayCapturePlugin extends Plugin {

    private static final String TAG = "PayCapture";

    private static volatile PayCapturePlugin instance;
    private static volatile String launchCaptureId;

    @Override
    public void load() {
        instance = this;
        Pipeline.setListener(capture -> {
            PayCapturePlugin p = instance;
            if (p == null) return;
            JSObject data = new JSObject();
            data.put("capture", toJS(capture));
            p.notifyListeners("capture", data);
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (instance == this) {
            instance = null;
            Pipeline.setListener(null);
        }
    }

    /**
     * "Isi sendiri" was tapped. If the web side is listening, it gets {@code openCapture} now;
     * otherwise the id waits for {@code takeLaunchCapture}.
     */
    public static void deliverOpen(String id) {
        if (id == null) return;
        PayCapturePlugin p = instance;
        if (p != null && p.hasListeners("openCapture")) {
            JSObject data = new JSObject();
            data.put("id", id);
            p.notifyListeners("openCapture", data);
        } else {
            launchCaptureId = id;
        }
    }

    // ------------------------------------------------------------------ status and settings

    @PluginMethod
    public void getStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        boolean listener = false;
        try {
            listener = NotificationManagerCompat.getEnabledListenerPackages(ctx).contains(ctx.getPackageName());
        } catch (Throwable ignored) {
            // treat as off
        }
        boolean notif = false;
        try {
            notif = NotificationManagerCompat.from(ctx).areNotificationsEnabled();
        } catch (Throwable ignored) {
            // treat as off
        }
        boolean battery = false;
        try {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            battery = pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        } catch (Throwable ignored) {
            // treat as restricted
        }
        ret.put("listenerEnabled", listener);
        ret.put("notificationsAllowed", notif);
        ret.put("batteryUnrestricted", battery);
        ret.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }

    @PluginMethod
    public void openListenerSettings(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= 30) {
            try {
                Intent i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS);
                i.putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME,
                        new ComponentName(ctx, PayListenerService.class).flattenToString());
                start(i);
                call.resolve();
                return;
            } catch (Throwable ignored) {
                // some vendors lack the detail screen: fall back to the list
            }
        }
        openOrReject(call, new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
    }

    @PluginMethod
    public void openAppDetails(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + getContext().getPackageName()));
        openOrReject(call, i);
    }

    @PluginMethod
    public void requestIgnoreBattery(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                Uri.parse("package:" + getContext().getPackageName()));
        try {
            start(i);
            call.resolve();
        } catch (Throwable t) {
            openOrReject(call, new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
        }
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationPermissionResult");
    }

    @PermissionCallback
    private void notificationPermissionResult(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("notifications") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    private void start(Intent i) {
        if (getActivity() != null) {
            getActivity().startActivity(i);
        } else {
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        }
    }

    private void openOrReject(PluginCall call, Intent i) {
        try {
            start(i);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("Layar pengaturan ini tidak ada di HP ini", "UNAVAILABLE", e);
        } catch (Throwable t) {
            call.reject("Gagal membuka pengaturan", "FAILED", t instanceof Exception ? (Exception) t : null);
        }
    }

    // ------------------------------------------------------------------ data

    @PluginMethod
    public void setConfig(PluginCall call) {
        JSObject cfg = call.getObject("config");
        if (cfg == null) {
            call.reject("config wajib diisi");
            return;
        }
        try {
            ConfigStore.set(getContext(), new JSONObject(cfg.toString()));
            call.resolve();
        } catch (Exception e) {
            call.reject("Gagal menyimpan config", e);
        }
    }

    @PluginMethod
    public void getCaptures(PluginCall call) {
        double since = call.getData().optDouble("since", 0);
        if (Double.isNaN(since)) since = 0;
        JSONArray arr = CaptureStore.snapshot(getContext(), (long) since);
        JSObject ret = new JSObject();
        ret.put("captures", arr);
        call.resolve(ret);
    }

    @PluginMethod
    public void resolve(PluginCall call) {
        String id = call.getString("id");
        String status = call.getString("status");
        if (id == null || status == null || status.isEmpty()) {
            call.reject("id dan status wajib diisi");
            return;
        }
        String txId = call.getString("txId");
        JSONObject tx = null;
        try {
            JSObject t = call.getObject("tx");
            if (t != null) tx = new JSONObject(t.toString());
        } catch (Exception ignored) {
            tx = null;
        }
        Approver.resolve(getContext(), id, status, txId, tx);
        call.resolve();
    }

    @PluginMethod
    public void takeLaunchCapture(PluginCall call) {
        String id = launchCaptureId;
        launchCaptureId = null;
        JSObject ret = new JSObject();
        ret.put("id", id != null ? id : JSONObject.NULL);
        call.resolve(ret);
    }

    @PluginMethod
    public void simulate(PluginCall call) {
        final String pkg = call.getString("pkg", "com.gojek.app");
        final String title = call.getString("title", "");
        final String text = call.getString("text", "");
        final Context ctx = getContext();
        execute(() -> {
            try {
                JSONObject c = Pipeline.process(ctx, pkg, title, text, System.currentTimeMillis());
                JSObject ret = new JSObject();
                ret.put("capture", c != null ? toJS(c) : JSONObject.NULL);
                call.resolve(ret);
            } catch (Throwable t) {
                Log.e(TAG, "simulate failed", t);
                call.reject("simulate gagal: " + t.getMessage());
            }
        });
    }

    private static Object toJS(JSONObject o) {
        if (o == null) return JSONObject.NULL;
        try {
            return JSObject.fromJSONObject(o);
        } catch (Exception e) {
            return o;
        }
    }
}
