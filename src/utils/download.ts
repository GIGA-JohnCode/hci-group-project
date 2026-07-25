import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";

/**
 * Download a file by URL.
 *
 * - On Capacitor (Android/iOS): opens the URL using @capacitor/browser which
 *   launches a Chrome Custom Tab. Chrome Custom Tabs can trigger the Android
 *   system Download Manager for PDFs, DOCs, images, and other file types,
 *   saving them to the device's Downloads folder without navigating away
 *   from the app.
 *
 * - On web: fetches the blob and triggers a programmatic anchor click
 *   (standard browser download behaviour).
 */
export async function downloadFile(
  url: string,
  filename: string,
): Promise<void> {
  if (!url || !url.trim()) {
    throw new Error("No download URL available for this resource.");
  }

  const cleanUrl = url.trim();

  if (
    !cleanUrl.startsWith("http://") &&
    !cleanUrl.startsWith("https://") &&
    !cleanUrl.startsWith("blob:")
  ) {
    throw new Error("Invalid resource download URL.");
  }

  if (Capacitor.isNativePlatform()) {
    // Use Chrome Custom Tabs via @capacitor/browser.
    // Chrome handles file downloads natively using the Android Download Manager.
    await Browser.open({ url: cleanUrl });
    return;
  }

  // Web: fetch blob and trigger anchor download
  try {
    const res = await fetch(cleanUrl);
    if (!res.ok) throw new Error(`Fetch failed with status ${res.status}`);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = filename || "download";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
  } catch (err) {
    // Fallback: open the URL directly in a new tab
    console.warn("[downloadFile] Blob fetch failed, opening URL directly:", err);
    window.open(cleanUrl, "_blank");
  }
}
