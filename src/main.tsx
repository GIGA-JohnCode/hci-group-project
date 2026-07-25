import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import OneSignal from "@onesignal/capacitor-plugin";
import App from "./app/App.tsx";
import "./styles/index.css";

const ONESIGNAL_APP_ID =
  import.meta.env.VITE_ONESIGNAL_APP_ID ||
  "21aa1004-4174-417b-b1c5-c570243d9970";

// Native-only SDK initializations
if (Capacitor.isNativePlatform()) {
  try {
    OneSignal.initialize(ONESIGNAL_APP_ID);
    OneSignal.Notifications.requestPermission(true).catch((err) =>
      console.error("[OneSignal] Native permission error:", err),
    );
  } catch (err) {
    console.error("[OneSignal] Native init error:", err);
  }

  /**
   * Hardware Back Button — Android only.
   *
   * Strategy (priority order):
   *  1. Dispatch a custom "app:back" event so React components/modals can
   *     intercept and close themselves first.
   *  2. If nothing handled it (event not cancelled), fall back to:
   *       - `window.history.back()` if there's navigation history.
   *       - `CapacitorApp.exitApp()` when we're at the root with no history.
   *
   * React components that host sheets/modals should add an event listener:
   *   window.addEventListener("app:back", handler, { once: true })
   * and call event.preventDefault() if they consumed the back press.
   */
  CapacitorApp.addListener("backButton", () => {
    const event = new Event("app:back", { cancelable: true });
    const handled = !window.dispatchEvent(event); // returns false if preventDefault() was called
    if (handled) return;

    // No component claimed it — navigate back or exit
    if (window.history.length > 1) {
      window.history.back();
    } else {
      CapacitorApp.exitApp();
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);