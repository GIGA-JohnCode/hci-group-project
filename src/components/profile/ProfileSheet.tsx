import React, { useState, useRef } from "react";
import { motion } from "motion/react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  LogOut,
  Camera,
  BookMarked,
  DatabaseZap,
} from "lucide-react";
import { Resource } from "../../types";
import { SHEET_MD } from "../../constants";
import { Backdrop } from "../ui/Backdrop";
import { ResIcon } from "../ui/ResIcon";

export function ProfileSheet({
  displayName,
  email,
  profilePic,
  isAdmin,
  onChangeName,
  onChangePic,
  myResources,
  onDeleteResource,
  onEditResource,
  onSeedDatabase,
  onLogout,
  onClose,
}: {
  displayName: string;
  email: string;
  profilePic: string | null;
  isAdmin: boolean;
  onChangeName: (n: string) => void;
  onChangePic: (url: string) => void;
  myResources: Resource[];
  onDeleteResource: (id: string) => void;
  onEditResource: (r: Resource) => void;
  onSeedDatabase?: () => void;
  onLogout: () => void;
  onClose: () => void;
}) {
  const [editMode, setEditMode] = useState(false);
  const [nameInput, setNameInput] = useState(displayName);
  const [showUploads, setShowUploads] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handlePicChange(
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result)
        onChangePic(ev.target.result as string);
    };
    reader.readAsDataURL(f);
  }

  const initials = displayName.slice(0, 2).toUpperCase();

  if (showUploads) {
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
          className={`absolute bottom-0 left-0 right-0 z-50 max-h-[85%] md:max-h-[85vh] flex flex-col bg-card rounded-t-3xl md:rounded-2xl shadow-[0_-8px_40px_rgba(0,0,0,0.16)] md:shadow-[0_16px_48px_rgba(0,0,0,0.22)] ${SHEET_MD}`}
        >
          <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
            <button
              onClick={() => setShowUploads(false)}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary active:scale-90"
            >
              <ChevronLeft
                size={16}
                className="text-muted-foreground"
              />
            </button>
            <h2 className="font-extrabold text-base">
              My Uploads
            </h2>
            <div className="w-8" />
          </div>
          <div className="overflow-y-auto flex-1 px-4 pb-8 space-y-2.5">
            {myResources.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-12">
                You haven't uploaded anything yet
              </p>
            ) : (
              myResources.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center gap-3 px-4 py-3.5 bg-card rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.05)]`}
                >
                  <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                    <ResIcon type={r.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {r.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {r.courseCode}
                    </p>
                  </div>
                  <button
                    onClick={() => onEditResource(r)}
                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-secondary text-muted-foreground active:scale-90 transition-all"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => onDeleteResource(r.id)}
                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-50 text-red-500 active:scale-90 transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </>
    );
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
        className={`absolute bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl md:rounded-2xl shadow-[0_-8px_40px_rgba(0,0,0,0.16)] md:shadow-[0_16px_48px_rgba(0,0,0,0.22)] ${SHEET_MD}`}
      >
        <div className="w-10 h-1 bg-border rounded-full mx-auto mt-3" />

        {/* Header row with close + edit */}
        <div className="flex items-center justify-between px-4 pt-3 pb-1">
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-secondary active:scale-90 transition-all"
          >
            <X size={16} className="text-muted-foreground" />
          </button>
          <button
            onClick={() => {
              setEditMode((e) => !e);
              setNameInput(displayName);
            }}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all active:scale-90 ${editMode ? "bg-primary/10 text-primary" : "hover:bg-secondary text-muted-foreground"}`}
          >
            <Pencil size={15} />
          </button>
        </div>

        {/* Profile section */}
        <div className="flex flex-col items-center px-6 pt-2 pb-6">
          {/* Avatar */}
          <div className="relative mb-4">
            {profilePic ? (
              <img
                src={profilePic}
                alt="Profile"
                className="w-20 h-20 rounded-full object-cover"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-2xl font-extrabold text-primary">
                  {initials}
                </span>
              </div>
            )}
            {editMode && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center shadow-[0_2px_8px_rgba(79,70,229,0.4)] active:scale-90 transition-all"
              >
                <Camera size={13} />
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePicChange}
            />
          </div>

          {editMode ? (
            <div className="w-full space-y-3">
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Display name"
                className="w-full bg-secondary rounded-xl px-3 py-2.5 text-sm text-foreground text-center font-semibold placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                onClick={() => {
                  onChangeName(nameInput);
                  setEditMode(false);
                }}
                className="w-full bg-primary text-primary-foreground font-bold py-2.5 rounded-xl text-sm shadow-[0_4px_14px_rgba(79,70,229,0.3)] active:scale-[0.98] transition-all"
              >
                Save
              </button>
            </div>
          ) : (
            <>
              <p className="font-extrabold text-lg text-foreground">
                {displayName}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {email}
              </p>
              {isAdmin && (
                <span className="mt-2 text-[9px] font-bold text-primary-foreground bg-primary rounded-full px-2 py-0.5 uppercase tracking-widest">
                  Admin
                </span>
              )}
            </>
          )}
        </div>

        {/* Actions */}
        {!editMode && (
          <div className="px-4 pb-8 space-y-2">
            <button
              onClick={() => setShowUploads(true)}
              className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl bg-secondary active:scale-[0.98] transition-all text-left"
            >
              <BookMarked size={18} className="text-primary" />
              <span className="text-sm font-semibold">
                My Uploads
              </span>
              <ChevronRight
                size={16}
                className="text-muted-foreground ml-auto"
              />
            </button>
            {isAdmin && onSeedDatabase && (
              <button
                onClick={onSeedDatabase}
                className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl bg-secondary active:scale-[0.98] transition-all text-left"
              >
                <DatabaseZap size={18} className="text-primary" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-semibold">Seed Database</span>
                  <p className="text-xs text-muted-foreground">Add sample courses & activities</p>
                </div>
              </button>
            )}
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl bg-secondary active:scale-[0.98] transition-all text-left"
            >
              <LogOut size={18} className="text-red-500" />
              <span className="text-sm font-semibold text-red-500">
                Sign Out
              </span>
            </button>
          </div>
        )}
      </motion.div>
    </>
  );
}
