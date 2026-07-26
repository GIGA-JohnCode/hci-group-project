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
    const sandboxPath = safeName;
    try {
      // Stage 1: Ingest network resource into isolated context
      await Filesystem.downloadFile({
        url: cleanUrl,
        path: sandboxPath,
        directory: Directory.Data,
      });

      // Stage 2: Extract binary state out of the sandbox
      const payloadBuffer = await Filesystem.readFile({
        path: sandboxPath,
        directory: Directory.Data,
      });

      // Remove Data URI header if present - WAIT! The plugin supports data URI prefixes.
      // Do NOT strip it manually because split(',') creates huge memory copies for large files
      // which can cause Out Of Memory or ERR_PARAM_DATA_INVALID.
      const base64Data = payloadBuffer.data as string;

      // Stage 3: Request MediaStore abstraction layer mapping
      await FileSharer.save({
        filename: safeName,
        contentType: getMimeType(safeName),
        base64Data: base64Data,
        android: {
          saveDirectory: 'downloads',
        },
      });
      return;
    } finally {
      // Stage 4: Enforce deterministic cleanup of sandboxed resource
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
