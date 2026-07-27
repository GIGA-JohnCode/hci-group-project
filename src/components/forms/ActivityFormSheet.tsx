import React, { useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { ActivityType, Course } from "../../types";
import { SHEET, SHEET_MD, inputCls, TODAY_STR } from "../../constants";
import { Backdrop } from "../ui/Backdrop";
import { FormField } from "../ui/FormField";

export function ActivityFormSheet({
  mode,
  initial,
  courses,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  mode: "create" | "edit";
  initial: {
    title: string;
    type: ActivityType;
    courseCode: string;
    date: string;
    time: string;
    scope: string;
    description: string;
  };
  courses: Course[];
  onClose: () => void;
  onSubmit: (data: typeof initial) => void;
  isSubmitting?: boolean;
}) {
  const [form, setForm] = useState(initial);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    onSubmit(form);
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
              ? "New Activity"
              : "Edit Activity"}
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
          <FormField label="Title">
            <input
              required
              value={form.title}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  title: e.target.value,
                }))
              }
              placeholder="e.g. Class Test 2"
              className={inputCls}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Type">
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    type: e.target.value as ActivityType,
                  }))
                }
                className={inputCls}
              >
                {(
                  [
                    "Class Test",
                    "Lab Task",
                    "Assignment",
                    "Quiz",
                  ] as const
                ).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Course">
              <select
                value={form.courseCode}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    courseCode: e.target.value,
                  }))
                }
                className={inputCls}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Date">
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    date: e.target.value,
                  }))
                }
                min={mode === "create" ? TODAY_STR : undefined}
                className={inputCls}
              />
            </FormField>
            <FormField label="Time">
              <input
                value={form.time}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    time: e.target.value,
                  }))
                }
                placeholder="10:00 AM"
                className={inputCls}
              />
            </FormField>
          </div>
          <FormField label="Scope / Syllabus">
            <textarea
              required
              value={form.scope}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  scope: e.target.value,
                }))
              }
              placeholder="Topics covered..."
              rows={3}
              className={`${inputCls} resize-none`}
            />
          </FormField>
          <FormField label="Notes (optional)">
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  description: e.target.value,
                }))
              }
              placeholder="Extra instructions..."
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
              ? mode === "create" ? "Creating…" : "Saving…"
              : mode === "create"
                ? "Create Activity"
                : "Save Changes"}
          </button>
          <div className="h-6" />
        </form>
      </motion.div>
    </>
  );
}
