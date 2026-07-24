# 📱 ClassSync Mobile & Web Setup

This repository contains the source code for ClassSync, built with React, Vite, Tailwind CSS, and bundled into a native mobile app using Capacitor.

---

## ⚠️ Requirements & Environment Setup

Before building or running the project, make sure your local development machine has all required SDKs and environment variables properly set up.

### 1. Core Software Requirements
* **Node.js**: `v18.0.0` or higher (LTS recommended)
* **Package Manager**: `npm` (bundled with Node.js)
* **Java Development Kit (JDK)**: **JDK 17 or JDK 21** is strictly required for modern Capacitor/Gradle builds. *(Java 8 or 11...or the latest Java versions will cause build failures).*
* **Android Studio (Optional)**: Android Studio Giraffe / Hedgehog or newer.
* **Android SDK**: SDK Platform API Level 33 or 34, Android SDK Build-Tools, and Android SDK Platform-Tools installed via Android Studio SDK Manager.

---

### 2. Environment Variables Warning
Make sure to copy android/local.properties.example to android/local.properties and inside replace 'YOUR_ANDROID_SDK_PATH' with the actual path. Also make sure your java version is compatible (17 or 21)
> **Note:** On Linux/macOS, you can verify your Java version by running `java -version` and `echo $JAVA_HOME`.

---

## 🚀 Quick Start (Development & Emulators)

### 1. Install Dependencies
```bash
npm install
```

### 2. Build Web Assets & Sync Native Project
> ⚠️ **IMPORTANT**: Capacitor does not auto-compile web code. Every time you modify frontend React code, you MUST run `npm run build` before running `npx cap sync android` to push the new build into the native Android folder.

```bash
npm run build
npx cap sync android
```

### 3. Run on Device or Emulator
* **Option A: CLI Direct Run (Fastest)**
  Make sure an Android device is connected with USB Debugging enabled, or an Android Virtual Device (AVD) emulator is running:
  ```bash
  npx cap run android
  ```

* **Option B: Android Studio**
  ```bash
  npx cap open android
  ```
  Once Android Studio opens, wait for Gradle syncing to complete, then press **Run (Shift + F10)**.

---

## 📦 Building Android APKs (Debug & Release)

You can build Android packages directly from the terminal without opening Android Studio.

### 1. Debug APK (For Local Testing)
To build an unsigned debug APK:

* **On Linux / macOS:**
  ```bash
  cd android
  ./gradlew assembleDebug
  ```
* **On Windows:**
  ```cmd
  cd android
  gradlew.bat assembleDebug
  ```

The generated APK file will be located at:
`android/app/build/outputs/apk/debug/app-debug.apk`

---

### 2. Unsigned Release APK / Bundle (For Deployment)
To generate a release build:

* **On Linux / macOS:**
  ```bash
  cd android
  ./gradlew assembleRelease
  ```
* **On Windows:**
  ```cmd
  cd android
  gradlew.bat assembleRelease
  ```

The generated release APK will be located at:
`android/app/build/outputs/apk/release/app-release-unsigned.apk`

> ⚠️ **Release Warning:** Unsigned APKs cannot be installed on end-user devices or published to the Google Play Store directly. You must sign them using `keytool` and `zipalign` / `apksigner`.

---

## 🔑 Customizing OneSignal & Firebase Credentials

You'll have to use your Firebase & OneSignal account:

1. **Firebase**: Download your new `google-services.json` from the Firebase Console and put it at:
   `android/app/google-services.json`
   
   > ⚠️ **Package Name Warning:** The `package_name` in `google-services.json` must strictly match `bd.ac.mbstu.cse.classsync` (or update `appId` in `capacitor.config.json` and `applicationId` in `android/app/build.gradle` if changing packages).

2. **OneSignal**: Replace the placeholder App ID inside `main.tsx`:
   ```typescript
   OneSignal.initialize("YOUR-ONESIGNAL-APP-ID");
   ```

3. **Re-sync project**:
   ```bash
   npm run build
   npx cap sync android
   ```