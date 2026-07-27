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
    const sandboxPath = safeName;
    try {
      // Stage 1: Fetch file via standard HTTP (handles redirects, CORS, etc.)
      const response = await fetch(cleanUrl);
      if (!response.ok) {
        throw new Error(`Download failed: HTTP ${response.status}`);
      }
      const blob = await response.blob();

      // Stage 2: Convert blob to base64
      const arrayBuffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Data = btoa(binary);

      // Stage 3: Write to sandbox filesystem
      await Filesystem.writeFile({
        path: sandboxPath,
        data: base64Data,
        directory: Directory.Data,
      });

      // Stage 4: Export to public Downloads via MediaStore
      await FileSharer.save({
        filename: safeName,
        contentType: getMimeType(safeName),
        base64Data: base64Data,
        android: {
          saveDirectory: 'downloads',
          relativePath: 'Download',
        },
      });
      return;
    } finally {
      // Stage 5: Cleanup sandbox copy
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
