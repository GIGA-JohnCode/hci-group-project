import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  Download,
  Copy,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { Resource } from "../../types";
import { SHEET, SHEET_MD } from "../../constants";
import { Backdrop } from "../ui/Backdrop";
import { ResIcon } from "../ui/ResIcon";
import { downloadFile } from "../../utils/download";

export function ResourcePopup({
  resource,
  onClose,
}: {
  resource: Resource;
  onClose: () => void;
}) {
  const [downloading, setDownloading] = useState(false);
  const isLink = resource.type === "link";
  const url = resource.url ?? "";

  function copyLink() {
    navigator.clipboard?.writeText(url).then(
      () => toast.success("Link copied to clipboard"),
      () => toast.error("Couldn't copy link"),
    );
  }

  async function triggerDownload() {
    if (!url) {
      toast.error("No file URL available for this resource");
      return;
    }
    setDownloading(true);
    try {
      await downloadFile(url, resource.name);
      toast.success(`Downloaded ${resource.name}`);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Download failed";
      toast.error(msg);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <Backdrop onClose={onClose} />
      <motion.div
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
        transition={{
          type: "spring",
          damping: 28,
          stiffness: 280,
        }}
        className={`absolute bottom-0 left-0 right-0 z-50 ${SHEET} ${SHEET_MD}`}
      >
        <div className="w-10 h-1 bg-border rounded-full mx-auto mt-3 mb-4" />
        <div className="px-4 pb-8 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-secondary flex items-center justify-center shrink-0 mt-0.5">
              <ResIcon type={resource.type} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-base text-foreground leading-snug">
                {resource.name}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {resource.addedBy}
                {resource.size ? ` · ${resource.size}` : ""}
              </p>
            </div>
          </div>

          {resource.description && (
            <div className="bg-secondary rounded-2xl px-4 py-3">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5">
                About
              </p>
              <p className="text-sm leading-relaxed text-foreground">
                {resource.description}
              </p>
            </div>
          )}

          {isLink ? (
            <div className="space-y-3">
              <div className="bg-secondary rounded-2xl px-4 py-3">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5">
                  Link
                </p>
                <p className="text-sm text-primary font-medium break-all">
                  {url}
                </p>
              </div>
              <div className="flex items-center justify-center gap-5 pt-1">
                <div className="flex flex-col items-center gap-1.5">
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="w-12 h-12 flex items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_4px_14px_rgba(79,70,229,0.35)] active:scale-90 transition-all"
                  >
                    <ExternalLink size={19} />
                  </a>
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    Open
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    onClick={copyLink}
                    className="w-12 h-12 flex items-center justify-center rounded-full bg-secondary text-foreground shadow-[0_2px_8px_rgba(0,0,0,0.08)] active:scale-90 transition-all"
                  >
                    <Copy size={18} />
                  </button>
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    Copy
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <button
              onClick={triggerDownload}
              disabled={downloading}
              className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-xl py-3.5 font-bold text-sm shadow-[0_4px_14px_rgba(79,70,229,0.35)] active:scale-[0.98] transition-all disabled:opacity-60 disabled:scale-100"
            >
              {downloading
                ? <><Loader2 size={15} className="animate-spin" /> Downloading…</>
                : <><Download size={15} /> Download</>}
            </button>
          )}
        </div>
      </motion.div>
    </>
  );
}
