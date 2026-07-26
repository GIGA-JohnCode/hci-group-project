import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";

/**
 * Download a file by URL, saving it to the device.
 *
 * On Capacitor (Android/iOS):
 *   - Uses @capacitor/filesystem `Filesystem.downloadFile()` to download the
 *     file directly to the device's external storage (accessible via the
 *     Files app under Android/data/<app-id>/files/).
 *   - Does NOT open any browser tab.
 *   - Returns the saved path for user feedback.
 *
 * On Web:
 *   - Fetches as a blob and triggers an anchor-click download.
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

  // Sanitize filename: remove any path separators that could escape the directory
  const safeName = (filename || "download").replace(/[/\\?%*:|"<>]/g, "_");

  if (Capacitor.isNativePlatform()) {
    // Download directly to device external storage via Filesystem plugin.
    // Directory.External maps to getExternalFilesDir(null) on Android,
    // which appears in the Files app under Android/data/<app-id>/files/.
    await Filesystem.downloadFile({
      url: cleanUrl,
      path: safeName,
      directory: Directory.External,
    });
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
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
  } catch (err) {
    console.warn("[downloadFile] Blob fetch failed, opening URL directly:", err);
    window.open(cleanUrl, "_blank");
  }
}
