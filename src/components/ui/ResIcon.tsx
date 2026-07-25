import { FileText, Link2, FileImage, File } from "lucide-react";
import { Resource } from "../../types";

export function ResIcon({ type }: { type: Resource["type"] }) {
  if (type === "pdf")
    return (
      <FileText size={15} className="shrink-0 text-red-500" />
    );
  if (type === "link")
    return (
      <Link2 size={15} className="shrink-0 text-blue-500" />
    );
  if (type === "image")
    return (
      <FileImage
        size={15}
        className="shrink-0 text-purple-500"
      />
    );
  return (
    <File size={15} className="shrink-0 text-indigo-500" />
  );
}
