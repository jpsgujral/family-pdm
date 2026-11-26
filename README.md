# FamilyVault PDM — Family Personal Document Manager

A mobile-first, desktop-ready web and Android application to securely store and manage family personal documents (Passports, Driving Licences, Car Insurance, Health Insurance, Life Insurance, Vehicle RC/PUC, National IDs, Visas, Property Agreements, Warranties, etc.) with **Google Login**, **Authorized Family Access**, **Automated Renewal Reminders**, **Push Notifications**, and **Capacitor Android APK** support.

---

## Features

- **Google OAuth 2.0 Login + Authorized Family Access**:
  - First signed-in user (or `ADMIN_EMAIL` in `server/.env`) becomes **Admin**.
  - Admin authorizes family members by their Google email address (`Access` tab).
  - Includes a toggleable **Demo Login** (`ALLOW_DEMO_LOGIN=true`) for immediate local testing before configuring Google Cloud credentials.
- **Category-Specific Document Schemas**:
  - Tailored fields for **Passport**, **Driving Licence**, **Car / Vehicle Insurance**, **Health Insurance**, **Life / Term Insurance**, **Vehicle RC & PUC**, **National ID / Aadhaar / PAN**, **Visa / Travel Permit**, **Property / Rental Agreement**, and **Warranty / AMC / Other**.
  - Upload multiple scans, photos, or PDFs per document (stored locally in `server/uploads/`).
- **Automated Renewal Reminders (All Authorized Users)**:
  - Defaults to **30 days before expiry/renewal** (configurable per document) plus an optional **Custom Trigger Date**.
  - Scheduled job checks daily (and on server startup) and creates in-app alerts + dispatches **Push Notifications** to **all authorized family users**.
- **Desktop, Mobile Web & Android APK**:
  - Responsive layout with desktop sidebar and mobile bottom navigation bar.
  - Full Capacitor Android project in `client/android/` ready to build into an `.apk`.

---

## Quick Start (Local Development)

1. **Install dependencies** (already done if set up via assistant):
   ```bash
   npm run install:all
   ```

2. **Start both Backend & Frontend**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API & SQLite DB (`server/data/pdm.db`): `http://localhost:4000`

---

## Enabling Google Login (Production)

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Credentials**.
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add authorized JavaScript origins:
   - `http://localhost:5173`
   - `http://localhost:4000` (and your production/LAN URL if applicable)
4. Copy the Client ID into `server/.env`:
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ADMIN_EMAIL=your.email@gmail.com
   ALLOW_DEMO_LOGIN=false
   ```
5. Restart the server.

---

## Push Notifications (Desktop, Mobile Browser & Android APK)

- **Web Push (Desktop & Mobile Browsers)**: Works out-of-the-box! VAPID keys are automatically generated and saved to `server/data/keys.json`. Open the **Alerts** tab and click **Enable Push**.
- **Android APK Push (FCM)**:
  1. Create a Firebase project and download `google-services.json` into `client/android/app/google-services.json`.
  2. Download a Firebase Admin service account JSON and set `FIREBASE_SERVICE_ACCOUNT_PATH` in `server/.env`.

---

## Building the Android `.apk`

1. Build the web app and sync to the Capacitor Android project:
   ```bash
   npm run android:sync
   ```
2. Open the Android project in Android Studio:
   ```bash
   npm run android:open
   ```
   Or build a debug APK directly via Gradle (requires Android SDK & JDK 17+):
   ```bash
   cd client/android
   ./gradlew assembleDebug
   ```
   The APK will be output at `client/android/app/build/outputs/apk/debug/app-debug.apk`.
   > **Tip:** When running the APK on a phone against your local PC server, tap **Mobile / Custom Server URL** on the login screen and enter your PC's LAN URL (e.g., `http://192.168.1.50:4000`).
