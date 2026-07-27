import React, { useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { SHEET, SHEET_MD, inputCls } from "../../constants";
import { Backdrop } from "../ui/Backdrop";
import { FormField } from "../ui/FormField";

export function CourseFormSheet({
  mode = "create",
  initial,
  onClose,
  onSubmit,
}: {
  mode?: "create" | "edit";
  initial?: { code: string; name: string; instructor: string };
  onClose: () => void;
  onSubmit: (data: {
    code: string;
    name: string;
    instructor: string;
  }) => void;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [instructor, setInstructor] = useState(
    initial?.instructor ?? "",
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({ code, name, instructor });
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
        <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
          <h2 className="font-extrabold text-base">
            {mode === "create" ? "Add Course" : "Edit Course"}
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
          className="px-4 py-2 space-y-4"
        >
          <FormField label="Course Code">
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. CSE 3109"
              className={inputCls}
            />
          </FormField>
          <FormField label="Course Name">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Operating Systems"
              className={inputCls}
            />
          </FormField>
          <FormField label="Instructor">
            <input
              required
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="e.g. Dr. N. Islam"
              className={inputCls}
            />
          </FormField>
          <button
            type="submit"
            className="w-full bg-primary text-primary-foreground font-bold py-3.5 rounded-xl text-sm shadow-[0_4px_14px_rgba(79,70,229,0.35)] active:scale-[0.98] transition-all"
          >
            {mode === "create" ? "Add Course" : "Save Changes"}
          </button>
          <div className="h-6" />
        </form>
      </motion.div>
    </>
  );
}
