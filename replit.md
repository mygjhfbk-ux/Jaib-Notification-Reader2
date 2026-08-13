# جيب كاشير

تطبيق كاشير عربي لمحل ملابس يقرأ إشعارات محفظة جيب الرسمية ويحوّل المدفوعات إلى سجل يومي محفوظ على الهاتف.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/jaib-cashier run dev` — run the browser preview
- `pnpm --filter @workspace/jaib-cashier run android:sync` — build the web UI and copy it into the Android shell
- `cd artifacts/jaib-cashier/android && ./gradlew assembleDebug` — build the debug APK after installing Android SDK
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Mobile shell: Capacitor 7 + Android native `NotificationListenerService`

## Where things live

- `artifacts/jaib-cashier/src/pages/home.tsx` — Arabic RTL cashier dashboard
- `artifacts/jaib-cashier/src/lib/notification-bridge.ts` — Capacitor/native bridge with browser fallback
- `artifacts/jaib-cashier/src/hooks/use-cashier-data.ts` — local transaction state and daily filtering
- `artifacts/jaib-cashier/android/app/src/main/java/com/jaibcashier/app/JaibNotificationListenerService.java` — package-filtered notification parsing and local persistence
- `artifacts/jaib-cashier/android/app/src/main/AndroidManifest.xml` — notification listener permission and intent filter
- `artifacts/jaib-cashier/android/` — Gradle Android project and APK build configuration

## Architecture decisions

- The Android notification listener accepts notifications only from `com.cacbank.jaib`.
- Amounts and operation numbers are parsed natively so the app can work while the web view is backgrounded.
- The native layer stores parsed transactions in `SharedPreferences`; the browser preview uses a daily localStorage fallback.
- The UI reads the native bridge through a registered Capacitor plugin and refreshes when the app returns to the foreground.

## Product

The cashier can see today's total, transaction count, payment time, amount, and operation number. The app also reports notification access state, opens Android notification settings, refreshes the native log, and clears the local history after confirmation.

## User preferences

- Arabic RTL interface.
- Simple cashier-focused workflow.
- No external server is required for payment records.

## Gotchas

- Android notification access must be enabled manually after installation.
- APK builds require Android SDK and JDK 17+; `pnpm run android:sync` must run after web changes.
- `BIND_NOTIFICATION_LISTENER_SERVICE` is a service binding permission; it is declared both in the manifest and on the listener service.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
