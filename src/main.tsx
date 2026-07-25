import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import OneSignal from "@onesignal/capacitor-plugin";
import App from "./app/App.tsx";
import "./styles/index.css";

const ONESIGNAL_APP_ID = import.meta.env.VITE_ONESIGNAL_APP_ID || "21aa1004-4174-417b-b1c5-c570243d9970";

// Native-only SDK initializations
if (Capacitor.isNativePlatform()) {
  try {
    OneSignal.initialize(ONESIGNAL_APP_ID);
    OneSignal.Notifications.requestPermission(true).catch((err) =>
      console.error("[OneSignal] Native permission error:", err)
    );
  } catch (err) {
    console.error("[OneSignal] Native init error:", err);
  }

  // Hardware Back Button Listener for Android
  CapacitorApp.addListener("backButton", () => {
    const currentPath = window.location.pathname;
    if (currentPath === "/" || currentPath === "/home") {
      CapacitorApp.exitApp();
    } else {
      window.history.back();
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);