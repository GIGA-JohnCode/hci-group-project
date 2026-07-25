import { Capacitor } from "@capacitor/core";

/**
 * Download a file by URL.
 *
 * Validates the target URL first. If no valid URL is provided, throws an error.
 * Handles both native Capacitor and browser environments using fetch + blob URL,
 * falling back to window.open for direct external link navigation.
 */
export async function downloadFile(
  url: string,
  filename: string,
): Promise<void> {
  if (!url || !url.trim()) {
    throw new Error("No download URL available for this resource.");
  }

  const cleanUrl = url.trim();

  // Validate URL scheme / format
  if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://") && !cleanUrl.startsWith("blob:")) {
    throw new Error("Invalid resource download URL.");
  }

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
    console.warn("[downloadFile] Blob fetch failed, falling back to window.open:", err);
    if (Capacitor.isNativePlatform()) {
      window.open(cleanUrl, "_system");
    } else {
      window.open(cleanUrl, "_blank");
    }
  }
}
