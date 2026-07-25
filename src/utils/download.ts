import { Capacitor } from "@capacitor/core";

/**
 * Download a file by URL.
 *
 * - On Capacitor (Android/iOS): opens the URL in the system browser /
 *   download manager via `window.open(url, "_system")`.  This hands off to
 *   the OS which can handle resumable downloads, authentication headers, and
 *   storage permissions correctly.
 *
 * - On web: fetches the blob and triggers a programmatic anchor click
 *   (standard browser download behaviour).
 */
export async function downloadFile(
  url: string,
  filename: string,
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    // Delegate to the OS download manager / browser
    window.open(url, "_system");
    return;
  }

  // Web fallback — fetch + blob URL
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch file: ${res.status}`);
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);
}
