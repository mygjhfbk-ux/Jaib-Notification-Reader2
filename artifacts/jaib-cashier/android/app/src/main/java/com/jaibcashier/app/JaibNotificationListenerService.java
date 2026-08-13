package com.jaibcashier.app;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.text.TextUtils;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class JaibNotificationListenerService extends NotificationListenerService {
    private static final String TAG = "JaibCashier";
    private static final String SOURCE_PACKAGE = JaibCashierPlugin.SOURCE_PACKAGE;
    private static final Pattern AMOUNT_PATTERN = Pattern.compile(
        "(?:مبلغ|amount)\\s*[:：]?\\s*([0-9٠-٩][0-9٠-٩,٬.\\s]*)",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern OPERATION_PATTERN = Pattern.compile(
        "(?:رقم\\s*(?:العملية|الحركة)|(?:transaction|operation)\\s*(?:number|no))\\s*[:：]?\\s*([A-Za-z0-9٠-٩-]+)",
        Pattern.CASE_INSENSITIVE
    );

    @Override
    public void onCreate() {
        super.onCreate();
        setServiceActive(true);
        Log.i(TAG, "Notification listener created");
    }

    @Override
    public void onListenerConnected() {
        super.onListenerConnected();
        setServiceActive(true);
        Log.i(TAG, "Notification listener connected");
    }

    @Override
    public void onListenerDisconnected() {
        setServiceActive(false);
        Log.w(TAG, "Notification listener disconnected");
        super.onListenerDisconnected();
    }

    @Override
    public void onDestroy() {
        setServiceActive(false);
        Log.i(TAG, "Notification listener destroyed");
        super.onDestroy();
    }

    @Override
    public void onNotificationPosted(StatusBarNotification statusBarNotification) {
        try {
            if (statusBarNotification == null) {
                Log.w(TAG, "Ignored empty notification");
                return;
            }

            String packageName = statusBarNotification.getPackageName();
            if (!SOURCE_PACKAGE.equals(packageName)) {
                Log.d(TAG, "Ignored notification from package: " + packageName);
                return;
            }

            Notification notification = statusBarNotification.getNotification();
            String notificationText = readNotificationText(notification);
            if (TextUtils.isEmpty(notificationText)) {
                Log.w(TAG, "Jaib notification had empty text");
                return;
            }

            Log.i(TAG, "Jaib notification captured: " + notificationText);
            ParsedPayment payment = parsePayment(notificationText);
            if (payment == null) {
                Log.w(TAG, "Could not extract amount and operation number from Jaib notification");
                return;
            }

            savePayment(payment);
            Log.i(TAG, "Payment extracted successfully: amount=" + payment.amount
                + ", operationNumber=" + payment.operationNumber);
        } catch (Exception error) {
            Log.e(TAG, "Unexpected error while parsing notification", error);
        }
    }

    private String readNotificationText(Notification notification) {
        if (notification == null || notification.extras == null) {
            return "";
        }
        CharSequence title = notification.extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence text = notification.extras.getCharSequence(Notification.EXTRA_TEXT);
        CharSequence bigText = notification.extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        StringBuilder builder = new StringBuilder();
        appendPart(builder, title);
        appendPart(builder, text);
        appendPart(builder, bigText);
        return builder.toString().trim();
    }

    private void appendPart(StringBuilder builder, CharSequence part) {
        if (part != null && part.length() > 0) {
            if (builder.length() > 0) {
                builder.append(" ");
            }
            builder.append(part);
        }
    }

    private ParsedPayment parsePayment(String text) {
        Matcher amountMatcher = AMOUNT_PATTERN.matcher(text);
        Matcher operationMatcher = OPERATION_PATTERN.matcher(text);
        if (!amountMatcher.find() || !operationMatcher.find()) {
            return null;
        }

        String amount = normalizeDigits(amountMatcher.group(1)).replaceAll("[^0-9]", "");
        String operationNumber = normalizeDigits(operationMatcher.group(1))
            .replaceAll("[^A-Za-z0-9-]", "");

        if (TextUtils.isEmpty(amount) || TextUtils.isEmpty(operationNumber)) {
            return null;
        }

        return new ParsedPayment(
            amount,
            operationNumber,
            System.currentTimeMillis(),
            text
        );
    }

    private String normalizeDigits(String value) {
        if (value == null) {
            return "";
        }
        return value
            .replace('٠', '0')
            .replace('١', '1')
            .replace('٢', '2')
            .replace('٣', '3')
            .replace('٤', '4')
            .replace('٥', '5')
            .replace('٦', '6')
            .replace('٧', '7')
            .replace('٨', '8')
            .replace('٩', '9')
            .replace('٬', ',');
    }

    private void savePayment(ParsedPayment payment) {
        SharedPreferences preferences = getSharedPreferences(JaibCashierPlugin.PREFS, MODE_PRIVATE);
        try {
            JSONArray existing = new JSONArray(
                preferences.getString(JaibCashierPlugin.TRANSACTIONS_KEY, "[]")
            );
            for (int index = 0; index < existing.length(); index++) {
                JSONObject item = existing.optJSONObject(index);
                if (item != null && payment.operationNumber.equals(item.optString("operationNumber"))) {
                    Log.i(TAG, "Duplicate operation ignored: " + payment.operationNumber);
                    return;
                }
            }

            JSONArray updated = new JSONArray();
            JSONObject current = new JSONObject();
            current.put("id", payment.operationNumber + "-" + payment.timestamp);
            current.put("amount", payment.amount);
            current.put("operationNumber", payment.operationNumber);
            current.put("timestamp", payment.timestamp);
            current.put("rawText", payment.rawText);
            updated.put(current);

            for (int index = 0; index < existing.length() && index < 499; index++) {
                updated.put(existing.get(index));
            }
            preferences.edit()
                .putString(JaibCashierPlugin.TRANSACTIONS_KEY, updated.toString())
                .apply();
        } catch (Exception error) {
            Log.e(TAG, "Failed to save extracted payment", error);
        }
    }

    private void setServiceActive(boolean active) {
        getSharedPreferences(JaibCashierPlugin.PREFS, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(JaibCashierPlugin.SERVICE_ACTIVE_KEY, active)
            .apply();
    }

    private static class ParsedPayment {
        final String amount;
        final String operationNumber;
        final long timestamp;
        final String rawText;

        ParsedPayment(String amount, String operationNumber, long timestamp, String rawText) {
            this.amount = amount;
            this.operationNumber = operationNumber;
            this.timestamp = timestamp;
            this.rawText = rawText;
        }
    }
}