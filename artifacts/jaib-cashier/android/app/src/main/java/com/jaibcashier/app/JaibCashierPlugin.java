package com.jaibcashier.app;

import android.content.Context;
import android.content.Intent;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;

@CapacitorPlugin(name = "JaibCashier")
public class JaibCashierPlugin extends Plugin {
    public static final String SOURCE_PACKAGE = "com.cacbank.jaib";
    public static final String PREFS = "jaib_cashier";
    public static final String TRANSACTIONS_KEY = "transactions";
    public static final String SERVICE_ACTIVE_KEY = "service_active";

    @PluginMethod
    public void openNotificationAccessSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("تعذر فتح إعدادات وصول الإشعارات", error);
        }
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        try {
            Context context = getContext();
            boolean enabled = NotificationManagerCompat
                .getEnabledListenerPackages(context)
                .contains(context.getPackageName());
            boolean listening = context
                .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getBoolean(SERVICE_ACTIVE_KEY, false);

            JSObject result = new JSObject();
            result.put("enabled", enabled);
            result.put("listening", enabled && listening);
            result.put("sourcePackage", SOURCE_PACKAGE);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("تعذر قراءة حالة وصول الإشعارات", error);
        }
    }

    @PluginMethod
    public void getTransactions(PluginCall call) {
        try {
            String raw = getContext()
                .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString(TRANSACTIONS_KEY, "[]");
            JSONArray transactions = new JSONArray(raw);
            JSObject result = new JSObject();
            result.put("transactions", transactions);
            call.resolve(result);
        } catch (Exception error) {
            android.util.Log.e("JaibCashier", "Failed to read saved transactions", error);
            call.reject("تعذر قراءة سجل العمليات", error);
        }
    }

    @PluginMethod
    public void clearTransactions(PluginCall call) {
        try {
            getContext()
                .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(TRANSACTIONS_KEY, "[]")
                .apply();
            call.resolve();
        } catch (Exception error) {
            call.reject("تعذر مسح سجل العمليات", error);
        }
    }
}