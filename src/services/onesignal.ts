import OneSignalPlugin from "@onesignal/capacitor-plugin";
import { Capacitor } from "@capacitor/core";

/**
 * OneSignal abstraction layer.
 * Strategy:
 *   - Capacitor (Android): uses `@onesignal/capacitor-plugin`.
 *   - Web: uses OneSignal Web SDK loaded via script tag (see index.html).
 * External User ID = Supabase user UUID, so the Edge Function can target
 * specific users by their DB user_id without managing device tokens.
 */

const ONESIGNAL_APP_ID = import.meta.env.VITE_ONESIGNAL_APP_ID || "21aa1004-4174-417b-b1c5-c570243d9970";

declare global {
  interface Window {
    OneSignal?: OneSignalWeb;
  }
}

interface OneSignalWeb {
  init: (opts: { appId: string; serviceWorkerPath?: string }) => Promise<void>;
  login: (externalId: string) => Promise<void>;
  logout: () => Promise<void>;
  Notifications: {
    requestPermission: () => Promise<boolean>;
    permissionNative: string;
  };
}

function isCapacitor(): boolean {
  return Capacitor.isNativePlatform();
}

export async function initOneSignal(userId: string): Promise<void> {
  if (!ONESIGNAL_APP_ID) {
    console.warn("[OneSignal] VITE_ONESIGNAL_APP_ID not set — skipping init");
    return;
  }

  if (isCapacitor()) {
    try {
      OneSignalPlugin.initialize(ONESIGNAL_APP_ID);
      await OneSignalPlugin.login(userId);
      const value = await OneSignalPlugin.Notifications.requestPermission(true);
      console.log("[OneSignal] Native permission granted:", value);
    } catch (err) {
      console.error("[OneSignal] Native login/permission error:", err);
    }
    return;
  }

  // ── Web SDK ────────────────────────────────────────────────────────────────
  if (!window.OneSignal) {
    console.warn("[OneSignal] Web SDK not loaded — add script tag to index.html");
    return;
  }
  try {
    await window.OneSignal.init({
      appId: ONESIGNAL_APP_ID,
      serviceWorkerPath: "/OneSignalSDKWorker.js",
    });
    await window.OneSignal.login(userId);
    const granted = await window.OneSignal.Notifications.requestPermission();
    console.log("[OneSignal] Web permission:", granted);
  } catch (err) {
    console.error("[OneSignal] Web init failed:", err);
  }
}

export async function logoutOneSignal(): Promise<void> {
  if (isCapacitor()) {
    try {
      await OneSignalPlugin.logout();
    } catch (err) {
      console.error("[OneSignal] Native logout error:", err);
    }
    return;
  }
  if (window.OneSignal) {
    try {
      await window.OneSignal.logout();
    } catch {
      // ignore
    }
  }
}
