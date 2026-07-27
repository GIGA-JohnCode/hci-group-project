import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  Link2,
  Upload,
  ChevronDown,
  FolderPlus,
} from "lucide-react";
import { Resource, ResourceCategory } from "../../types";
import {
  SHEET,
  SHEET_MD,
  inputCls,
  CARD,
  RESOURCE_CATEGORIES,
} from "../../constants";
import { Backdrop } from "../ui/Backdrop";
import { FormField } from "../ui/FormField";
import { CatIcon } from "../ui/CatIcon";

export function ResourceFormSheet({
  mode,
  initial,
  canAddExisting,
  onAddExisting,
  onClose,
  isSubmitting,
  onSubmit,
}: {
  mode: "create" | "edit";
  initial: {
    name: string;
    type: Resource["type"];
    category: ResourceCategory;
    url: string;
    description: string;
  };
  canAddExisting: boolean;
  onAddExisting: () => void;
  onClose: () => void;
  isSubmitting?: boolean;
  onSubmit: (data: {
    name: string;
    type: Resource["type"];
    category: ResourceCategory;
    url: string;
    description: string;
    size?: string;
    file?: File;
  }) => void;
}) {
  const [kind, setKind] = useState<"link" | "file">(
    initial.type === "link" ? "link" : "file",
  ); // "file" is default for new resources
  const [name, setName] = useState(initial.name);
  const [category, setCategory] = useState<ResourceCategory>(
    initial.category,
  );
  const [url, setUrl] = useState(initial.url);
  const [desc, setDesc] = useState(initial.description);
  const [fileName, setFileName] = useState(
    mode === "edit" && initial.type !== "link"
      ? initial.name
      : "",
  );
  const [file, setFile] = useState<File | undefined>(undefined);
  const [showCatMenu, setShowCatMenu] = useState(false);
  const [catRect, setCatRect] = useState<DOMRect | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (kind === "link") {
      onSubmit({
        name: name || url,
        type: "link",
        category,
        url,
        description: desc,
      });
    } else {
      onSubmit({
        name: name || fileName || "Untitled file",
        type: "pdf",
        category,
        url: "",
        description: desc,
        file,
      });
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
        className={`absolute bottom-0 left-0 right-0 z-50 max-h-[92%] md:max-h-[85vh] flex flex-col ${SHEET} ${SHEET_MD}`}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
          <h2 className="font-extrabold text-base">
            {mode === "create"
              ? "Add Resource"
              : "Edit Resource"}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary active:scale-90 transition-all"
          >
            <X size={16} className="text-muted-foreground" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto flex-1 px-4 py-2 space-y-4"
        >
          {mode === "create" && (
            <div className="grid grid-cols-2 gap-2 bg-secondary p-1 rounded-xl">
              {(["link", "file"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all ${
                    kind === k
                      ? "bg-card text-primary shadow-[0_1px_4px_rgba(0,0,0,0.1)]"
                      : "text-muted-foreground"
                  }`}
                >
                  {k === "link" ? (
                    <Link2 size={14} />
                  ) : (
                    <Upload size={14} />
                  )}
                  {k === "link" ? "Link" : "File"}
                </button>
              ))}
            </div>
          )}

          <FormField label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Resource name"
              className={inputCls}
            />
          </FormField>

          <FormField label="Category">
            <button
              type="button"
              onClick={(e) => {
                setCatRect(
                  (
                    e.currentTarget as HTMLElement
                  ).getBoundingClientRect(),
                );
                setShowCatMenu((v) => !v);
              }}
              className={`${inputCls} flex items-center justify-between`}
            >
              <span className="flex items-center gap-2 text-foreground">
                <CatIcon
                  category={category}
                  size={14}
                  className="shrink-0 text-primary"
                />
                {category}
              </span>
              <ChevronDown
                size={14}
                className={`text-muted-foreground transition-transform shrink-0 ${showCatMenu ? "rotate-180" : ""}`}
              />
            </button>
            <AnimatePresence>
              {showCatMenu && catRect && (
                <>
                  <div
                    className="fixed inset-0 z-[80]"
                    onClick={() => setShowCatMenu(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.93, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.93, y: -4 }}
                    transition={{ duration: 0.12 }}
                    style={{
                      position: "fixed",
                      top: catRect.bottom + 4,
                      left: catRect.left,
                      width: catRect.width,
                      zIndex: 81,
                    }}
                    className="bg-card rounded-2xl p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.18)] ring-1 ring-black/5"
                  >
                    {RESOURCE_CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setCategory(c);
                          setShowCatMenu(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors ${
                          category === c
                            ? "bg-primary/10"
                            : "hover:bg-secondary"
                        }`}
                      >
                        <CatIcon
                          category={c}
                          size={14}
                          className={`shrink-0 ${category === c ? "text-primary" : "text-muted-foreground"}`}
                        />
                        <span
                          className={`text-sm font-semibold ${category === c ? "text-primary" : "text-foreground"}`}
                        >
                          {c}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </FormField>

          {kind === "link" ? (
            <FormField label="URL">
              <input
                required
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className={inputCls}
              />
            </FormField>
          ) : (
            <FormField label="File">
              <label className="w-full flex flex-col items-center justify-center gap-2 bg-secondary rounded-xl py-8 cursor-pointer active:scale-[0.98] transition-all">
                <Upload size={22} className="text-primary" />
                <span className="text-sm font-semibold text-foreground">
                  {fileName || "Tap to upload from storage"}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  PDF, DOC, or image
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setFile(f);
                      setFileName(f.name);
                      if (!name) setName(f.name.replace(/\.[^.]+$/, ""));
                    }
                  }}
                />
              </label>
            </FormField>
          )}

          <FormField label="Description (optional)">
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="What is this resource about?"
              rows={2}
              className={`${inputCls} resize-none`}
            />
          </FormField>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary text-primary-foreground font-bold py-3.5 rounded-xl text-sm shadow-[0_4px_14px_rgba(79,70,229,0.35)] active:scale-[0.98] transition-all disabled:opacity-60 disabled:scale-100"
          >
            {isSubmitting
              ? "Uploading…"
              : mode === "create"
                ? "Save Resource"
                : "Save Changes"}
          </button>

          {mode === "create" && canAddExisting && (
            <>
              <div className="flex items-center gap-2 pt-1">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
                  or
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <button
                type="button"
                onClick={onAddExisting}
                className="w-full flex items-center justify-center gap-2 bg-secondary rounded-xl py-3 text-sm font-bold text-foreground active:scale-[0.98] transition-all"
              >
                <FolderPlus
                  size={15}
                  className="text-primary"
                />
                Add from course resources
              </button>
            </>
          )}
          <div className="h-6" />
        </form>
      </motion.div>
    </>
  );
}
