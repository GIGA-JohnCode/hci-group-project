import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { FileSharer } from "@capgo/capacitor-file-sharer";

function getMimeType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'pdf': return 'application/pdf';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'png': return 'image/png';
    case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'doc': return 'application/msword';
    case 'txt': return 'text/plain';
    case 'zip': return 'application/zip';
    case 'csv': return 'text/csv';
    case 'mp4': return 'video/mp4';
    case 'mp3': return 'audio/mpeg';
    default: return 'application/octet-stream';
  }
}

/**
 * Download a file by URL, saving it to the device.
 *
 * On Capacitor (Android/iOS):
 *   - Uses @capacitor/filesystem to download into app sandbox (Directory.Data)
 *   - Uses @capgo/capacitor-file-sharer to export it to the public Downloads folder.
 *   - Cleans up the sandbox copy.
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

  let safeName = (filename || "download").replace(/[/\\?%*:|"<>]/g, "_");
  
  // Ensure the file has an extension
  if (!safeName.includes('.')) {
    try {
      const urlPath = new URL(cleanUrl).pathname;
      const urlExt = urlPath.split('.').pop()?.toLowerCase();
      if (urlExt && urlExt !== urlPath.toLowerCase()) {
        safeName += `.${urlExt}`;
      }
    } catch {
      // Ignore URL parsing errors
    }
  }

  if (Capacitor.isNativePlatform()) {
    // Use a per-download sandbox filename to avoid collisions between concurrent
    // downloads with the same display name. The downloaded file is streamed
    // directly to app-private storage by Filesystem.downloadFile. We use a
    // single-segment name (no subdirectory) because Filesystem does not
    // auto-create parent directories on the native side.
    const sandboxPath = `${Date.now()}_${safeName}`;
    try {
      // Stage 1: Stream the network resource into the app's internal sandbox.
      // This avoids any JS-heap allocation of the file body.
      await Filesystem.downloadFile({
        url: cleanUrl,
        path: sandboxPath,
        directory: Directory.Data,
      });

      // Resolve to an absolute file:// URI. FileSharer's Android implementation
      // expects either a content://, file://, or _capacitor_file_ URI — a raw
      // relative path would be resolved against the JVM cwd and silently fail.
      const { uri: sandboxUri } = await Filesystem.getUri({
        path: sandboxPath,
        directory: Directory.Data,
      });

      // Stage 2: Hand the sandbox file directly to the native file sharer.
      // The plugin opens a FileInputStream and copies the bytes straight into
      // MediaStore.Downloads on Android Q+, so nothing has to be base64-encoded
      // in JS memory. This is the path that makes the file appear in the
      // device's public /Download/ folder.
      const { uri: savedUri } = await FileSharer.save({
        filename: safeName,
        path: sandboxUri,
        contentType: getMimeType(safeName),
        android: {
          saveDirectory: 'downloads',
          relativePath: 'Download',
        },
      });

      if (!savedUri) {
        throw new Error('FileSharer did not return a saved URI.');
      }
      return;
    } finally {
      // Stage 3: Clean up the sandbox copy. The public MediaStore entry is the
      // canonical one — this is just the temporary working file.
      await Filesystem.deleteFile({
        path: sandboxPath,
        directory: Directory.Data,
      }).catch(() => null);
    }
  }

  // Web fallback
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
