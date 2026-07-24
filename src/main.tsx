import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import OneSignal from "@onesignal/capacitor-plugin";
import App from "./app/App.tsx";
import "./styles/index.css";

// Native-only SDK initializations
if (Capacitor.isNativePlatform()) {
  // 1. OneSignal SDK Initialization
  // Pass the App ID directly as a string to match @onesignal/capacitor-plugin signature
  try {
    OneSignal.initialize("YOUR-ONESIGNAL-APP-ID");
    OneSignal.Notifications.requestPermission(true).catch((err) =>
      console.error("OneSignal Permission Error:", err)
    );
  } catch (err) {
    console.error("OneSignal Initialization Error:", err);
  }

  // 2. Hardware Back Button Listener
  // Intercept the native back button event globally
  CapacitorApp.addListener("backButton", () => {
    const currentPath = window.location.pathname;

    // Exit app only when user is on the root or home screen
    if (currentPath === "/" || currentPath === "/home") {
      CapacitorApp.exitApp();
    } else {
      window.history.back();
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);