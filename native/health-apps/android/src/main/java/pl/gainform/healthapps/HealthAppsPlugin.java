package pl.gainform.healthapps;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Które zainstalowane aplikacje umieją zapisywać dane w Health Connect i czy mają na to zgodę. */
@CapacitorPlugin(name = "HealthApps")
public class HealthAppsPlugin extends Plugin {
    private static final String WRITE = "android.permission.health.WRITE_";

    /** { apps: [{ id, name, writes, granted? }] }. „granted” tylko na Androidzie 14+, bo starszy trzyma zgody w osobnej aplikacji. */
    @PluginMethod
    public void list(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        Set<String> ids = new LinkedHashSet<>();
        add(ids, pm.queryIntentActivities(new Intent("androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE"), 0));
        add(ids, pm.queryIntentActivities(new Intent("android.intent.action.VIEW_PERMISSION_USAGE").addCategory("android.intent.category.HEALTH_PERMISSIONS"), 0));
        List<String> extra;
        try {
            extra = call.getArray("check", new JSArray()).toList();
        } catch (org.json.JSONException e) {
            extra = java.util.Collections.emptyList();
        }
        ids.addAll(extra);
        ids.remove(getContext().getPackageName());

        JSArray apps = new JSArray();
        for (String id : ids) {
            try {
                PackageInfo p = pm.getPackageInfo(id, PackageManager.GET_PERMISSIONS);
                int writes = 0, granted = 0;
                if (p.requestedPermissions != null) {
                    for (int i = 0; i < p.requestedPermissions.length; i++) {
                        if (!p.requestedPermissions[i].startsWith(WRITE)) continue;
                        writes++;
                        if ((p.requestedPermissionsFlags[i] & PackageInfo.REQUESTED_PERMISSION_GRANTED) != 0) granted++;
                    }
                }
                JSObject o = new JSObject();
                o.put("id", id);
                o.put("name", p.applicationInfo == null ? id : pm.getApplicationLabel(p.applicationInfo).toString());
                o.put("writes", writes);
                if (Build.VERSION.SDK_INT >= 34) o.put("granted", granted);
                apps.put(o);
            } catch (PackageManager.NameNotFoundException e) {
                // nie ma jej w telefonie
            }
        }
        JSObject out = new JSObject();
        out.put("apps", apps);
        call.resolve(out);
    }

    private static void add(Set<String> ids, List<ResolveInfo> found) {
        for (ResolveInfo r : found) if (r.activityInfo != null) ids.add(r.activityInfo.packageName);
    }
}
