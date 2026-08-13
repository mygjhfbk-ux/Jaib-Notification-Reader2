# بناء ملف APK

هذا المجلد يحتوي على غلاف Android الأصلي لتطبيق Jaib Cashier، بما في ذلك
خدمة `NotificationListenerService` التي تراقب حزمة `com.cacbank.jaib` فقط.

## المتطلبات

- Android Studio حديث أو Android SDK مع JDK 17.
- اتصال أولي لتنزيل Android Gradle Plugin و Capacitor Android من Maven Central.

## البناء

من مجلد التطبيق:

```bash
pnpm run android:sync
cd android
./gradlew assembleDebug
```

يوجد الملف الناتج عادة في:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

بعد تثبيت التطبيق، افتح «تفعيل وصول الإشعارات» من داخل التطبيق واختر Jaib Cashier.