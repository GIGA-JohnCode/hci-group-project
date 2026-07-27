import React, { useState, useEffect, useCallback, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { AnimatePresence, motion } from "motion/react";
import { Toaster, toast } from "sonner";
import {
  Search,
  CalendarDays,
  BookOpen,
  ListChecks,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Pencil,
  Trash2,
  GraduationCap,
  ListPlus,
  CheckSquare,
  BellRing,
  BellOff,
  UserCircle2,
} from "lucide-react";

import {
  Activity,
  ActivityNotif,
  ActivityType,
  Course,
  Resource,
  ResourceCategory,
  Tab,
} from "../types";
import * as AuthService from "../services/auth";
import * as CourseService from "../services/courses";
import * as ActivityService from "../services/activities";
import * as ResourceService from "../services/resources";
import { seedDatabase } from "../services/seed";
import { supabase } from "../lib/supabase";
import { CARD, RESOURCE_CATEGORIES } from "../constants";
import { typeConfig, defaultNotif, parseActivityDt } from "../utils/activity";
import { formatDate, formatNotifDateTime } from "../utils/format";
import { downloadFile } from "../utils/download";
import { initOneSignal, logoutOneSignal } from "../services/onesignal";
import { notifToIso } from "../services/activities";

import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { MenuItem } from "../components/ui/MenuItem";
import { ResIcon } from "../components/ui/ResIcon";
import { CatIcon } from "../components/ui/CatIcon";
import { TabBtn } from "../components/ui/TabBtn";
import { NotifConfigSheet } from "../components/notif/NotifConfigSheet";
import { ActivityFormSheet } from "../components/forms/ActivityFormSheet";
import { ResourceFormSheet } from "../components/forms/ResourceFormSheet";
import { CourseFormSheet } from "../components/forms/CourseFormSheet";
import { PickerSheet } from "../components/forms/PickerSheet";
import { UploaderPickerSheet } from "../components/forms/UploaderPickerSheet";
import { ActivitiesList } from "../components/lists/ActivitiesList";
import { ResourcesList } from "../components/lists/ResourcesList";
import { CalendarView } from "../components/lists/CalendarView";
import { CourseList } from "../components/lists/CourseList";
import { ActivityDetail } from "../components/details/ActivityDetail";
import { ResourcePopup } from "../components/details/ResourcePopup";
import { ProfileSheet } from "../components/profile/ProfileSheet";
import { FormField } from "../components/ui/FormField";
import { inputCls } from "../constants";

// ─── Main App ─────────────────────────────────────────────────────────────────

const BLANK_FORM = {
  title: "",
  type: "Class Test" as ActivityType,
  courseCode: "CSE 3101",
  date: "",
  time: "10:00 AM",
  scope: "",
  description: "",
};

type CardMenu =
  | { kind: "activity"; item: Activity; rect: DOMRect }
  | { kind: "resource"; item: Resource; rect: DOMRect }
  | { kind: "course"; item: Course; rect: DOMRect }
  | null;

type ConfirmState = {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
} | null;

export default function App() {
  // Auth
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userName, setUserName] = useState("You");
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  // Profile
  const [displayName, setDisplayName] = useState("You");
  const [profilePic, setProfilePic] = useState<string | null>(
    null,
  );
  const [showProfile, setShowProfile] = useState(false);
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [showMyUploads, setShowMyUploads] = useState(false);

  // Navigation
  const [tab, setTab] = useState<Tab>("activities");

  // Courses state
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseFormMode, setCourseFormMode] = useState<
    "create" | "edit"
  >("create");
  const [editingCourse, setEditingCourse] =
    useState<Course | null>(null);
  const [courseSelectMode, setCourseSelectMode] =
    useState(false);
  const [selectedCourseIds, setSelectedCourseIds] = useState<
    Set<string>
  >(new Set());

  // Activities state
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selected, setSelected] = useState<Activity | null>(
    null,
  );
  const [showResources, setShowResources] = useState(false);
  const [resFromCard, setResFromCard] = useState(false);
  const [showPast, setShowPast] = useState(false);

  // Activity selection
  const [actSelectMode, setActSelectMode] = useState(false);
  const [selectedActIds, setSelectedActIds] = useState<
    Set<string>
  >(new Set());

  // Activity form
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">(
    "create",
  );
  const [formInitial, setFormInitial] = useState(BLANK_FORM);
  const [editingActId, setEditingActId] = useState<
    string | null
  >(null);
  const [actSubmitting, setActSubmitting] = useState(false);

  // Calendar
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(7);
  const [calSelDate, setCalSelDate] = useState<string | null>(
    null,
  );

  // Resources state
  const [resources, setResources] = useState<Resource[]>([]);
  const [selCourse, setSelCourse] = useState<Course | null>(
    null,
  );
  const [resFilter, setResFilter] = useState<
    Resource["type"] | "all"
  >("all");
  const [resCategoryFilter, setResCategoryFilter] = useState<
    ResourceCategory | "all"
  >("all");
  const [resSortNewest, setResSortNewest] = useState(false);
  const [resourcePopup, setResourcePopup] =
    useState<Resource | null>(null);

  // Resource selection
  const [resSelectMode, setResSelectMode] = useState(false);
  const [selectedResIds, setSelectedResIds] = useState<
    Set<string>
  >(new Set());

  // Resource form + pickers
  const [resSubmitting, setResSubmitting] = useState(false);
  const [resForm, setResForm] = useState<
    | {
        mode: "create";
        courseCode: string;
        activityId?: string;
      }
    | { mode: "edit"; resource: Resource }
    | null
  >(null);
  const [existingPicker, setExistingPicker] = useState<{
    courseCode: string;
    activityId: string;
    resFormSnapshot: typeof resForm;
  } | null>(null);
  const [assignPicker, setAssignPicker] = useState<
    string[] | null
  >(null);

  // Card options menu
  const [cardMenu, setCardMenu] = useState<CardMenu>(null);

  // Notification config sheet
  const [notifConfig, setNotifConfig] =
    useState<Activity | null>(null);

  // Confirm dialog
  const [confirmState, setConfirmState] =
    useState<ConfirmState>(null);

  // Activity filter
  const [actFilter, setActFilter] = useState<
    ActivityType | "all"
  >("all");
  const [actFilterPopup, setActFilterPopup] =
    useState<DOMRect | null>(null);

  // Resource filter (type + uploader)
  const [resFilterPopup, setResFilterPopup] =
    useState<DOMRect | null>(null);
  const [resUploaderFilter, setResUploaderFilter] = useState<
    string | null
  >(null);
  const [showUploaderPicker, setShowUploaderPicker] =
    useState(false);

  // Overlays
  const [showSearch, setShowSearch] = useState(false);
  const [searchQ, setSearchQ] = useState("");

  // ── Data loading ──────────────────────────────────────────────────────────

  const loadData = useCallback(async (uid: string) => {
    setDataLoading(true);
    try {
      const [c, a, r] = await Promise.all([
        CourseService.fetchCourses(),
        ActivityService.fetchActivities(uid),
        ResourceService.fetchResources(),
      ]);
      setCourses(c);
      setActivities(a.sort((x, y) => x.date.localeCompare(y.date)));
      setResources(r);
    } catch (err) {
      toast.error("Failed to load data");
      console.error(err);
    } finally {
      setDataLoading(false);
    }
  }, []);

  // ── Session restore on mount ───────────────────────────────────────────────

  useEffect(() => {
    AuthService.getSession()
      .then((user) => {
        if (user) {
          setIsLoggedIn(true);
          setIsAdmin(user.role === "admin");
          setUserName(user.displayName);
          setDisplayName(user.displayName);
          setUserId(user.id);
          if (user.profilePicUrl) setProfilePic(user.profilePicUrl);
          loadData(user.id);
          initOneSignal(user.id).catch(console.error);
        }
      })
      .catch(console.error)
      .finally(() => setAuthLoading(false));
  }, [loadData]);

  // ── Supabase Realtime — sync activities & resources across devices ────────
  useEffect(() => {
    if (!isLoggedIn) return;
    // Subscribe to INSERT/UPDATE/DELETE on activities table
    const channel = supabase
      .channel("realtime:app")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "activities" },
        () => {
          // Re-fetch so we get full joins (courses, due_notifications)
          if (userId) ActivityService.fetchActivities(userId).then((a) =>
            setActivities(a.sort((x, y) => x.date.localeCompare(y.date))),
          ).catch(console.error);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "activities" },
        () => {
          if (userId) ActivityService.fetchActivities(userId).then((a) =>
            setActivities(a.sort((x, y) => x.date.localeCompare(y.date))),
          ).catch(console.error);
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "activities" },
        (payload) => {
          setActivities((prev) => prev.filter((a) => a.id !== payload.old?.id));
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "resources" },
        () => {
          ResourceService.fetchResources().then(setResources).catch(console.error);
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "resources" },
        (payload) => {
          setResources((prev) => prev.filter((r) => r.id !== payload.old?.id));
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isLoggedIn, userId]);

  // ── Auto-past: flip isPast when activity due datetime passes ─────────────
  useEffect(() => {
    function checkPast() {
      const now = Date.now();
      setActivities((prev) => {
        const anyChange = prev.some(
          (a) => !a.isPast && parseActivityDt(a).getTime() <= now,
        );
        if (!anyChange) return prev;
        return prev.map((a) =>
          !a.isPast && parseActivityDt(a).getTime() <= now
            ? { ...a, isPast: true }
            : a,
        );
      });
    }
    checkPast();
    const id = setInterval(checkPast, 30_000);
    return () => clearInterval(id);
  }, []);

  // ── Android Hardware Back Button — centralized dismiss stack ─────────────
  //
  // Priority (highest → lowest):
  //   confirmState → cardMenu → filter popups → search → uploader picker
  //   → resourcePopup → notifConfig → showForm → resForm → showCourseForm
  //   → existingPicker → assignPicker → showProfile → select modes
  //   → navigation back (inActRes → inDetail → inCourseRes)
  //   → switch to activities tab → exitApp
  //
  // Each state ref tracks the latest value so the effect closure never goes stale.
  const confirmStateRef = useRef(confirmState);
  const cardMenuRef = useRef(cardMenu);
  const actFilterPopupRef = useRef(actFilterPopup);
  const resFilterPopupRef = useRef(resFilterPopup);
  const showSearchRef = useRef(showSearch);
  const showUploaderPickerRef = useRef(showUploaderPicker);
  const resourcePopupRef = useRef(resourcePopup);
  const notifConfigRef = useRef(notifConfig);
  const showFormRef = useRef(showForm);
  const resFormRef = useRef(resForm);
  const showCourseFormRef = useRef(showCourseForm);
  const existingPickerRef = useRef(existingPicker);
  const assignPickerRef = useRef(assignPicker);
  const showProfileRef = useRef(showProfile);
  const actSelectModeRef = useRef(actSelectMode);
  const resSelectModeRef = useRef(resSelectMode);
  const courseSelectModeRef = useRef(courseSelectMode);
  const tabRef = useRef(tab);
  const selectedRef = useRef(selected);
  const showResourcesRef = useRef(showResources);
  const selCourseRef = useRef(selCourse);

  const resFromCardRef = useRef(resFromCard);

  // Keep refs in sync with state
  useEffect(() => { confirmStateRef.current = confirmState; }, [confirmState]);
  useEffect(() => { cardMenuRef.current = cardMenu; }, [cardMenu]);
  useEffect(() => { actFilterPopupRef.current = actFilterPopup; }, [actFilterPopup]);
  useEffect(() => { resFilterPopupRef.current = resFilterPopup; }, [resFilterPopup]);
  useEffect(() => { showSearchRef.current = showSearch; }, [showSearch]);
  useEffect(() => { showUploaderPickerRef.current = showUploaderPicker; }, [showUploaderPicker]);
  useEffect(() => { resourcePopupRef.current = resourcePopup; }, [resourcePopup]);
  useEffect(() => { notifConfigRef.current = notifConfig; }, [notifConfig]);
  useEffect(() => { showFormRef.current = showForm; }, [showForm]);
  useEffect(() => { resFormRef.current = resForm; }, [resForm]);
  useEffect(() => { showCourseFormRef.current = showCourseForm; }, [showCourseForm]);
  useEffect(() => { existingPickerRef.current = existingPicker; }, [existingPicker]);
  useEffect(() => { assignPickerRef.current = assignPicker; }, [assignPicker]);
  useEffect(() => { showProfileRef.current = showProfile; }, [showProfile]);
  useEffect(() => { actSelectModeRef.current = actSelectMode; }, [actSelectMode]);
  useEffect(() => { resSelectModeRef.current = resSelectMode; }, [resSelectMode]);
  useEffect(() => { courseSelectModeRef.current = courseSelectMode; }, [courseSelectMode]);
  useEffect(() => { tabRef.current = tab; }, [tab]);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  useEffect(() => { showResourcesRef.current = showResources; }, [showResources]);
  useEffect(() => { selCourseRef.current = selCourse; }, [selCourse]);
  useEffect(() => { resFromCardRef.current = resFromCard; }, [resFromCard]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    function handleAppBack(event: Event) {
      // 1. Confirm dialog
      if (confirmStateRef.current) {
        event.preventDefault();
        setConfirmState(null);
        return;
      }
      // 2. Card context menu
      if (cardMenuRef.current) {
        event.preventDefault();
        setCardMenu(null);
        return;
      }
      // 3. Filter popups
      if (actFilterPopupRef.current || resFilterPopupRef.current) {
        event.preventDefault();
        setActFilterPopup(null);
        setResFilterPopup(null);
        return;
      }
      // 4. Search overlay
      if (showSearchRef.current) {
        event.preventDefault();
        setShowSearch(false);
        setSearchQ("");
        return;
      }
      // 5. Uploader picker
      if (showUploaderPickerRef.current) {
        event.preventDefault();
        setShowUploaderPicker(false);
        return;
      }
      // 6. Resource popup
      if (resourcePopupRef.current) {
        event.preventDefault();
        setResourcePopup(null);
        return;
      }
      // 7. Notification config sheet
      if (notifConfigRef.current) {
        event.preventDefault();
        setNotifConfig(null);
        return;
      }
      // 8. Activity form sheet
      if (showFormRef.current) {
        event.preventDefault();
        setShowForm(false);
        return;
      }
      // 9. Resource form sheet
      if (resFormRef.current) {
        event.preventDefault();
        setResForm(null);
        return;
      }
      // 10. Course form sheet
      if (showCourseFormRef.current) {
        event.preventDefault();
        setShowCourseForm(false);
        setEditingCourse(null);
        return;
      }
      // 11. Existing-resources picker
      if (existingPickerRef.current) {
        event.preventDefault();
        setResForm(existingPickerRef.current.resFormSnapshot);
        setExistingPicker(null);
        return;
      }
      // 12. Assign-to-activity picker
      if (assignPickerRef.current) {
        event.preventDefault();
        setAssignPicker(null);
        return;
      }
      // 13. Profile sheet
      if (showProfileRef.current) {
        event.preventDefault();
        setShowProfile(false);
        return;
      }
      // 14. Exit selection modes
      if (actSelectModeRef.current) {
        event.preventDefault();
        setActSelectMode(false);
        setSelectedActIds(new Set());
        return;
      }
      if (resSelectModeRef.current) {
        event.preventDefault();
        setResSelectMode(false);
        setSelectedResIds(new Set());
        return;
      }
      if (courseSelectModeRef.current) {
        event.preventDefault();
        setCourseSelectMode(false);
        setSelectedCourseIds(new Set());
        return;
      }
      // 15. Navigate back through activity detail / resources / course
      const isInActRes = selectedRef.current !== null && showResourcesRef.current;
      const isInDetail = selectedRef.current !== null && !showResourcesRef.current;
      const isInCourseRes = tabRef.current === "resources" && selCourseRef.current !== null;
      if (isInActRes) {
        event.preventDefault();
        setResSelectMode(false);
        setSelectedResIds(new Set());
        if (resFromCardRef.current) {
          setSelected(null);
          setShowResources(false);
          setResFromCard(false);
        } else {
          setShowResources(false);
        }
        return;
      }
      if (isInDetail) {
        event.preventDefault();
        setSelected(null);
        setShowResources(false);
        setResFromCard(false);
        return;
      }
      if (isInCourseRes) {
        event.preventDefault();
        setSelCourse(null);
        setResSelectMode(false);
        setSelectedResIds(new Set());
        setResFilter("all");
        setResCategoryFilter("all");
        setResUploaderFilter(null);
        return;
      }
      // 16. If not on activities tab, go there first
      if (tabRef.current !== "activities") {
        event.preventDefault();
        setTab("activities");
        return;
      }
      // 17. Nothing left to dismiss — exit the app
      CapacitorApp.exitApp();
    }

    window.addEventListener("app:back", handleAppBack);
    return () => window.removeEventListener("app:back", handleAppBack);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Confirm helper ────────────────────────────────────────────────────────

  function confirm(opts: NonNullable<ConfirmState>) {
    setConfirmState(opts);
  }

  // ── Activity Selection Handlers ────────────────────────────────────────────

  function enterActSelectMode(id: string) {
    setActSelectMode(true);
    setSelectedActIds(new Set([id]));
  }
  function toggleActSelect(id: string) {
    setSelectedActIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function clearActSelect() {
    setActSelectMode(false);
    setSelectedActIds(new Set());
  }
  async function deleteSelectedActivities() {
    try {
      const actContext = activities
        .filter((a) => selectedActIds.has(a.id))
        .map((a) => ({ id: a.id, title: a.title, type: a.type }));
      await ActivityService.deleteActivitiesById([...selectedActIds], userId ?? undefined, actContext);
      setActivities((prev) => prev.filter((a) => !selectedActIds.has(a.id)));
      clearActSelect();
      toast.success("Activities deleted");
    } catch {
      toast.error("Failed to delete activities");
    }
  }

  // ── Resource Selection Handlers ────────────────────────────────────────────

  function enterResSelectMode(id: string) {
    setResSelectMode(true);
    setSelectedResIds(new Set([id]));
  }
  function toggleResSelect(id: string) {
    setSelectedResIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function clearResSelect() {
    setResSelectMode(false);
    setSelectedResIds(new Set());
  }
  async function deleteSelectedResources() {
    try {
      await ResourceService.deleteResourcesById([...selectedResIds]);
      setResources((prev) => prev.filter((r) => !selectedResIds.has(r.id)));
      if (userId) ActivityService.fetchActivities(userId).then(setActivities).catch(console.error);
      clearResSelect();
      toast.success("Resources deleted");
    } catch {
      toast.error("Failed to delete resources");
    }
  }
  async function deleteResource(id: string) {
    try {
      await ResourceService.deleteResource(id);
      setResources((prev) => prev.filter((r) => r.id !== id));
      if (userId) ActivityService.fetchActivities(userId).then(setActivities).catch(console.error);
      toast.success("Resource deleted");
    } catch {
      toast.error("Failed to delete resource");
    }
  }
  function canEditResource(r: Resource) {
    return isAdmin || r.addedBy === userName;
  }
  async function downloadSelectedResources() {
    const chosen = resources.filter((r) => selectedResIds.has(r.id));
    const files = chosen.filter((r) => r.type !== "link" && r.url);
    const links = chosen.length - files.length;
    if (files.length === 0) {
      toast.error("Nothing to download — links can't be downloaded");
      return;
    }
    if (links > 0) {
      toast.info(`${links} link${links > 1 ? "s were" : " was"} skipped`);
    }
    clearResSelect();
    for (const r of files) {
      try {
        await downloadFile(r.url!, r.name);
        toast.success(`Saved: ${r.name}`);
      } catch {
        toast.error(`Failed to download "${r.name}"`);
      }
    }
  }

  // ── Course Selection Handlers ──────────────────────────────────────────────

  function enterCourseSelectMode(id: string) {
    setCourseSelectMode(true);
    setSelectedCourseIds(new Set([id]));
  }
  function toggleCourseSelect(id: string) {
    setSelectedCourseIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function clearCourseSelect() {
    setCourseSelectMode(false);
    setSelectedCourseIds(new Set());
  }
  async function deleteSelectedCourses() {
    const codes = new Set(
      courses.filter((c) => selectedCourseIds.has(c.id)).map((c) => c.code),
    );
    try {
      await CourseService.deleteCoursesById([...selectedCourseIds]);
      setCourses((prev) => prev.filter((c) => !selectedCourseIds.has(c.id)));
      setActivities((prev) => prev.filter((a) => !codes.has(a.courseCode)));
      setResources((prev) => prev.filter((r) => !codes.has(r.courseCode)));
      clearCourseSelect();
      toast.success("Courses deleted");
    } catch {
      toast.error("Failed to delete courses");
    }
  }

  // ── Auth Handlers ──────────────────────────────────────────────────────────

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    try {
      const user = await AuthService.signIn(email, password);
      setIsAdmin(user.role === "admin");
      setUserName(user.displayName);
      setDisplayName(user.displayName);
      setUserId(user.id);
      if (user.profilePicUrl) setProfilePic(user.profilePicUrl);
      setIsLoggedIn(true);
      await loadData(user.id);
      initOneSignal(user.id).catch(console.error);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Login failed";
      setAuthError(msg);
    }
  }

  function handleLogout() {
    confirm({
      title: "Sign out?",
      message:
        "You'll need to sign in again to access ClassSync.",
      confirmLabel: "Sign Out",
      onConfirm: async () => {
        await AuthService.signOut().catch(console.error);
        logoutOneSignal().catch(console.error);
        setIsLoggedIn(false);
        setUserId(null);
        setShowProfile(false);
        setEmail("");
        setPassword("");
        setTab("activities");
        closeActivity();
        setSelCourse(null);
        clearActSelect();
        clearResSelect();
        clearCourseSelect();
        setCourses([]);
        setActivities([]);
        setResources([]);
        setConfirmState(null);
      },
    });
  }

  async function handleSeedDatabase() {
    if (!userId) return;
    const tid = toast.loading("Seeding database…");
    try {
      const result = await seedDatabase(userId);
      toast.dismiss(tid);
      toast.success(`Seeded ${result.courses} courses & ${result.activities} activities`);
      // Reload data
      const [freshCourses, freshActivities] = await Promise.all([
        CourseService.fetchCourses(),
        ActivityService.fetchActivities(userId),
      ]);
      setCourses(freshCourses);
      setActivities(freshActivities);
      setShowProfile(false);
    } catch (err: unknown) {
      toast.dismiss(tid);
      console.error("[seed]", err);
      const msg = err instanceof Error ? err.message : (err as { message?: string })?.message ?? String(err);
      toast.error(`Seed failed: ${msg}`);
    }
  }

  // ── Activity Handlers ──────────────────────────────────────────────────────

  function openActivity(a: Activity) {
    if (actSelectMode) {
      toggleActSelect(a.id);
      return;
    }
    setSelected(a);
    setShowResources(false);
    setResFromCard(false);
    clearActSelect();
  }
  function openActivityResources(a: Activity) {
    setSelected(a);
    setShowResources(true);
    setResFromCard(true);
    clearActSelect();
  }
  function closeActivity() {
    setSelected(null);
    setShowResources(false);
    setResFromCard(false);
  }
  async function deleteActivity(id: string) {
    const act = activities.find((a) => a.id === id);
    try {
      await ActivityService.deleteActivity(id, userId ?? undefined, act?.title, act?.type);
      setActivities((prev) => prev.filter((a) => a.id !== id));
      closeActivity();
      toast.success("Activity deleted");
    } catch {
      toast.error("Failed to delete activity");
    }
  }

  function openEditForm(act: Activity) {
    setFormMode("edit");
    setFormInitial({
      title: act.title,
      type: act.type,
      courseCode: act.courseCode,
      date: act.date,
      time: act.time,
      scope: act.scope,
      description: act.description,
    });
    setEditingActId(act.id);
    setShowForm(true);
  }
  function openCreateForm() {
    setFormMode("create");
    setFormInitial(BLANK_FORM);
    setEditingActId(null);
    setShowForm(true);
  }

  async function handleFormSubmit(data: typeof BLANK_FORM) {
    const course = courses.find((c) => c.code === data.courseCode)!;
    if (!userId) return;
    setActSubmitting(true);
    try {
      if (formMode === "create") {
        const a = await ActivityService.createActivity(
          {
            title: data.title,
            type: data.type,
            courseId: course.id,
            date: data.date,
            time: data.time,
            scope: data.scope,
            description: data.description,
          },
          userId,
        );
        setActivities((prev) => {
          if (prev.some((x) => x.id === a.id)) return prev;
          return [...prev, a].sort((x, y) => x.date.localeCompare(y.date));
        });
        toast.success("Activity created");
        // Broadcast to all users via notification_now table.
        // The send-notifications edge function (or a DB trigger) will pick this up.
        supabase.from("notification_now").insert({
          title: `New ${data.type}: ${data.title}`,
          body: `${data.courseCode} · Due ${data.date}${data.time ? " at " + data.time : ""}`,
          category: "new_activity",
          status: "pending",
          data: { activity_id: a.id },
        }).then(({ error }) => {
          if (error) console.error("[notification_now]", error);
        });

      } else if (editingActId) {
        const prevAct = activities.find((a) => a.id === editingActId);
        const prevNotif = prevAct?.notif ?? defaultNotif(data.date, data.time);
        const updated = await ActivityService.updateActivity(
          editingActId,
          {
            title: data.title,
            type: data.type,
            courseId: course.id,
            date: data.date,
            time: data.time,
            scope: data.scope,
            description: data.description,
          },
          userId,
          prevNotif,
        );
        setActivities((prev) =>
          prev
            .map((a) => (a.id === editingActId ? updated : a))
            .sort((x, y) => x.date.localeCompare(y.date)),
        );
        setSelected((prev) => (prev && prev.id === editingActId ? updated : prev));
        toast.success("Changes saved");
        toast.info("Update pushed to all users");
      }
    } catch {
      toast.error("Failed to save activity");
    } finally {
      setActSubmitting(false);
    }
    setShowForm(false);
  }

  // ── Resource form / add existing / assign ──────────────────────────────────

  function openAddResource(
    courseCode: string,
    activityId?: string,
  ) {
    setResForm({ mode: "create", courseCode, activityId });
  }
  async function handleResourceFormSubmit(data: {
    name: string;
    type: Resource["type"];
    category: ResourceCategory;
    url: string;
    description: string;
    size?: string;
    file?: File;
  }) {
    if (!resForm || !userId) return;
    setResSubmitting(true);
    try {
      if (resForm.mode === "create") {
        const course = courses.find((c) => c.code === resForm.courseCode);
        if (!course) return;
        let uploadedType = data.type;
        let storagePath: string | undefined;
        let fileSizeBytes: number | undefined;
        let fileUrl: string | undefined;
        if (data.file) {
          const up = await ResourceService.uploadResourceFile(data.file, userId);
          uploadedType = up.type;
          storagePath = up.storagePath;
          fileSizeBytes = up.fileSizeBytes;
          fileUrl = up.url;
        }
        const r = await ResourceService.createResource({
          name: data.name,
          type: uploadedType,
          category: data.category,
          courseId: course.id,
          uploadedBy: userId,
          activityId: resForm.activityId,
          storagePath,
          fileSizeBytes,
          size: data.size,
          description: data.description || undefined,
          url: data.url || fileUrl || undefined,
        });
        setResources((prev) => {
          if (prev.some((x) => x.id === r.id)) return prev;
          return [r, ...prev];
        });
        if (resForm.activityId && userId) {
          ActivityService.fetchActivities(userId).then(setActivities).catch(console.error);
        }
        toast.success("Resource added");
      } else {
        const id = resForm.resource.id;
        const updated = await ResourceService.updateResource(id, {
          name: data.name,
          category: data.category,
          description: data.description || undefined,
          url: data.url || resForm.resource.url,
        });
        setResources((prev) => prev.map((r) => (r.id === id ? updated : r)));
        toast.success("Resource updated");
      }
    } catch (err) {
      console.error("[resource save]", err);
      toast.error("Failed to save resource");
    } finally {
      setResSubmitting(false);
    }
    setResForm(null);
  }
  async function confirmAddExisting(ids: string[]) {
    if (!existingPicker) return;
    const { activityId } = existingPicker;
    try {
      await ResourceService.addExistingResourcesToActivity(ids, activityId);
      setResources((prev) =>
        prev.map((r) =>
          ids.includes(r.id) && !r.activityIds.includes(activityId)
            ? { ...r, activityIds: [...r.activityIds, activityId] }
            : r,
        ),
      );
      setExistingPicker(null);
      setResForm(null);
      toast.success(`Added ${ids.length} resource${ids.length > 1 ? "s" : ""}`);
    } catch {
      toast.error("Failed to add resources");
    }
  }
  async function confirmAssignToActivities(activityIds: string[]) {
    if (!assignPicker) return;
    try {
      await ResourceService.assignResourcesToActivity(assignPicker, activityIds[0]);
      // For multiple activities, insert the rest
      for (const aid of activityIds.slice(1)) {
        await ResourceService.assignResourcesToActivity(assignPicker, aid);
      }
      // Refresh resources to get updated activity links
      if (userId) {
        const r = await ResourceService.fetchResources();
        setResources(r);
        ActivityService.fetchActivities(userId).then(setActivities).catch(console.error);
      }
      setAssignPicker(null);
      clearResSelect();
      toast.success("Added to activities");
    } catch {
      toast.error("Failed to assign resources");
    }
  }

  // ── Card menu actions ──────────────────────────────────────────────────────

  function setActivityNotif(id: string, notif: ActivityNotif) {
    setActivities((prev) =>
      prev.map((a) => (a.id === id ? { ...a, notif } : a)),
    );
    setSelected((prev) =>
      prev && prev.id === id ? { ...prev, notif } : prev,
    );
    setNotifConfig((prev) =>
      prev && prev.id === id ? { ...prev, notif } : prev,
    );
    if (userId) {
      ActivityService.updateNotif(id, userId, notif).catch(() =>
        toast.error("Failed to save notification"),
      );
    }
  }

  function handleActivityMenuAction(
    action: string,
    a: Activity,
  ) {
    setCardMenu(null);
    if (action === "edit") {
      setSelected(a);
      setShowResources(false);
      openEditForm(a);
    }
    if (action === "select") enterActSelectMode(a.id);
    if (action === "configureNotif") {
      if (a.notif.status === "off") {
        setConfirmState({
          title: "Notifications are off",
          message: `Enable notifications for "${a.title}" to configure a reminder?`,
          confirmLabel: "Enable & Configure",
          danger: false,
          onConfirm: () => {
            setConfirmState(null);
            // Open sheet with toggle pre-enabled so user sees it in "on" state
            setNotifConfig({
              ...a,
              notif: { ...a.notif, status: "scheduled" },
            });
          },
        });
      } else {
        setNotifConfig(a);
      }
    }
    if (action === "toggleNotif") {
      if (a.notif.status === "off") {
        // Check whether the default 24h reminder is still in the future.
        // If it is already past, we can't silently enable without causing an
        // instant spurious notification — open the config sheet instead.
        const candidateNotif = defaultNotif(a.date, a.time);
        const candidateIso = notifToIso(candidateNotif);
        const isInFuture = candidateIso && new Date(candidateIso) > new Date();
        if (isInFuture) {
          setActivityNotif(a.id, { ...candidateNotif, status: "scheduled" });
          toast.success("Notifications enabled");
        } else {
          // Default time already passed — let user pick a valid future time
          setNotifConfig({ ...a, notif: { ...a.notif, status: "scheduled" } });
          toast.info("Pick a reminder time (default 24h window has passed).");
        }
      } else {
        setActivityNotif(a.id, { ...a.notif, status: "off" });
        toast.success("Notifications disabled");
      }
    }
    if (action === "delete") {
      confirm({
        title: "Delete activity?",
        message: `"${a.title}" will be permanently removed.`,
        confirmLabel: "Delete",
        onConfirm: async () => {
          try {
            await ActivityService.deleteActivity(a.id, userId ?? undefined, a.title, a.type);
            setActivities((prev) => prev.filter((x) => x.id !== a.id));
            if (selected?.id === a.id) closeActivity();
            toast.success("Activity deleted");
          } catch {
            toast.error("Failed to delete activity");
          }
          setConfirmState(null);
        },
      });
    }
  }
  function handleResourceMenuAction(
    action: string,
    r: Resource,
  ) {
    setCardMenu(null);
    if (action === "assign") setAssignPicker([r.id]);
    if (action === "select") enterResSelectMode(r.id);
    if (action === "download") {
      toast.info("Starting download...");
      downloadFile(r.url!, r.name)
        .then(() => toast.success(`Saved: ${r.name}`))
        .catch(() => toast.error(`Failed to download ${r.name}`));
    }
    if (action === "edit")
      setResForm({ mode: "edit", resource: r });
    if (action === "delete") {
      confirm({
        title: "Delete resource?",
        message: `"${r.name}" will be permanently removed.`,
        confirmLabel: "Delete",
        onConfirm: async () => {
          await deleteResource(r.id);
          setConfirmState(null);
        },
      });
    }
  }

  function openCreateCourse() {
    setCourseFormMode("create");
    setEditingCourse(null);
    setShowCourseForm(true);
  }
  function openEditCourse(c: Course) {
    setCourseFormMode("edit");
    setEditingCourse(c);
    setShowCourseForm(true);
  }
  function handleCourseMenuAction(action: string, c: Course) {
    setCardMenu(null);
    if (action === "edit") openEditCourse(c);
    if (action === "select") enterCourseSelectMode(c.id);
    if (action === "delete") {
      confirm({
        title: "Delete course?",
        message: `"${c.code} · ${c.name}" and all its activities and resources will be permanently removed.`,
        confirmLabel: "Delete",
        onConfirm: async () => {
          try {
            await CourseService.deleteCourse(c.id);
            const code = c.code;
            setCourses((prev) => prev.filter((x) => x.id !== c.id));
            setActivities((prev) => prev.filter((a) => a.courseCode !== code));
            setResources((prev) => prev.filter((r) => r.courseCode !== code));
            toast.success("Course deleted");
          } catch {
            toast.error("Failed to delete course");
          }
          setConfirmState(null);
        },
      });
    }
  }

  // ── Calendar Handlers ──────────────────────────────────────────────────────

  function prevMonth() {
    if (calMonth === 1) {
      setCalMonth(12);
      setCalYear((y) => y - 1);
    } else setCalMonth((m) => m - 1);
  }
  function nextMonth() {
    if (calMonth === 12) {
      setCalMonth(1);
      setCalYear((y) => y + 1);
    } else setCalMonth((m) => m + 1);
  }

  // ── Derived ───────────────────────────────────────────────────────────────

  const actDates = new Set(activities.map((a) => a.date));

  function actResources(id: string) {
    return resources.filter((r) => r.activityIds?.includes(id));
  }
  function courseResources(code: string) {
    let all = resources.filter((r) => r.courseCode === code);
    if (resFilter !== "all")
      all = all.filter((r) => r.type === resFilter);
    if (resCategoryFilter !== "all")
      all = all.filter((r) => r.category === resCategoryFilter);
    if (resUploaderFilter)
      all = all.filter((r) => r.addedBy === resUploaderFilter);
    return all;
  }
  function courseLevelResources(code: string, excludeActivityId?: string) {
    return resources.filter(
      (r) =>
        r.courseCode === code &&
        (excludeActivityId
          ? !r.activityIds.includes(excludeActivityId)
          : r.activityIds.length === 0),
    );
  }
  const resCount = (code: string) =>
    resources.filter((r) => r.courseCode === code).length;
  const actCount = (code: string) =>
    activities.filter((a) => a.courseCode === code).length;

  const filteredActivities =
    actFilter === "all"
      ? activities
      : activities.filter((a) => a.type === actFilter);

  const courseUploaders = selCourse
    ? [
        ...new Set(
          resources
            .filter((r) => r.courseCode === selCourse.code)
            .map((r) => r.addedBy),
        ),
      ]
    : [];

  // ── View flags ────────────────────────────────────────────────────────────

  const inDetail = selected !== null && !showResources;
  const inActRes = selected !== null && showResources;
  const inCourseRes = tab === "resources" && selCourse !== null;

  function handleBack() {
    setResFilterPopup(null);
    setActFilterPopup(null);
    if (inActRes) {
      clearResSelect();
      if (resFromCard) {
        closeActivity();
      } else {
        setShowResources(false);
      }
      return;
    }
    if (inDetail) {
      closeActivity();
      return;
    }
    if (inCourseRes) {
      setSelCourse(null);
      clearResSelect();
      setResFilter("all");
      setResCategoryFilter("all");
      setResUploaderFilter(null);
      return;
    }
  }

  const showBack = inDetail || inActRes || inCourseRes;

  const headerTitle = inActRes
    ? "Resources"
    : inDetail
      ? selected!.courseCode
      : inCourseRes
        ? selCourse!.code
        : "ClassSync";

  const onCalendarTab =
    tab === "calendar" && !inDetail && !inActRes;

  // Visible items for select-all toggle
  const visibleActivities: Activity[] =
    tab === "activities" && !inDetail && !inActRes
      ? activities
      : onCalendarTab && calSelDate
        ? activities.filter((a) => a.date === calSelDate)
        : [];
  const visibleResources: Resource[] = inActRes
    ? actResources(selected!.id)
    : inCourseRes
      ? courseResources(selCourse!.code)
      : [];
  const visibleCourses: Course[] =
    tab === "resources" &&
    !inCourseRes &&
    !inDetail &&
    !inActRes
      ? courses
      : [];

  // Toggle: if all visible are already selected, deselect all; otherwise select all
  function toggleSelectAllActivities() {
    const visibleIds = visibleActivities.map((a) => a.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedActIds.has(id));
    if (allSelected) {
      setSelectedActIds(new Set());
    } else {
      setSelectedActIds(new Set(visibleIds));
    }
  }
  function toggleSelectAllResources() {
    const visibleIds = visibleResources.map((r) => r.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedResIds.has(id));
    if (allSelected) {
      setSelectedResIds(new Set());
    } else {
      setSelectedResIds(new Set(visibleIds));
    }
  }
  function toggleSelectAllCourses() {
    const visibleIds = visibleCourses.map((c) => c.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedCourseIds.has(id));
    if (allSelected) {
      setSelectedCourseIds(new Set());
    } else {
      setSelectedCourseIds(new Set(visibleIds));
    }
  }

  // ── Context-aware search ──────────────────────────────────────────────────

  const searchScope:
    | "activities"
    | "actResources"
    | "courseResources"
    | "allResources" = inActRes
    ? "actResources"
    : inCourseRes
      ? "courseResources"
      : tab === "resources"
        ? "allResources"
        : "activities";

  const searchPlaceholder =
    searchScope === "actResources"
      ? `Search in "${selected?.title}" resources...`
      : searchScope === "courseResources"
        ? `Search in ${selCourse?.name || "course"}...`
        : searchScope === "allResources"
          ? "Search all resources..."
          : "Search activities...";

  const searchedActivities =
    searchScope === "activities" && searchQ.length > 1
      ? activities.filter((a) =>
          [a.title, a.course, a.type, a.courseCode].some((s) =>
            s.toLowerCase().includes(searchQ.toLowerCase()),
          ),
        )
      : [];

  const searchedResources =
    searchScope !== "activities" && searchQ.length > 1
      ? (searchScope === "actResources"
          ? actResources(selected!.id)
          : searchScope === "courseResources"
            ? courseResources(selCourse!.code)
            : resources
        ).filter((r) =>
          [r.name, r.courseCode, r.addedBy, r.type].some((s) =>
            s.toLowerCase().includes(searchQ.toLowerCase()),
          ),
        )
      : [];

  // ── Is all-selected (for toggle button visual) ────────────────────────────
  const actAllSelected =
    visibleActivities.length > 0 &&
    visibleActivities.every((a) => selectedActIds.has(a.id));
  const resAllSelected =
    visibleResources.length > 0 &&
    visibleResources.every((r) => selectedResIds.has(r.id));
  const courseAllSelected =
    visibleCourses.length > 0 &&
    visibleCourses.every((c) => selectedCourseIds.has(c.id));
  const hasDownloadable = resources.some(
    (r) => selectedResIds.has(r.id) && r.type !== "link",
  );

  // ─── Login Screen ─────────────────────────────────────────────────────────

  if (authLoading) {
    return (
      <div className="w-full h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading ClassSync…</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="w-full h-screen bg-background flex flex-col items-center justify-center px-6">
        <Toaster position="top-center" richColors />
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary shadow-[0_8px_24px_rgba(79,70,229,0.35)] mb-5">
              <GraduationCap
                size={30}
                className="text-primary-foreground"
              />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              ClassSync
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              MBSTU · CSE Department
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <FormField label="University Email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="2002xxx@mbstu.ac.bd"
                className={inputCls}
              />
            </FormField>
            <FormField label="Password">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputCls}
              />
            </FormField>
            {authError && (
              <p className="text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2">
                {authError}
              </p>
            )}
            <button
              type="submit"
              className="w-full bg-primary text-primary-foreground font-bold py-3.5 rounded-xl text-sm shadow-[0_4px_14px_rgba(79,70,229,0.35)] active:scale-[0.98] transition-all mt-2"
            >
              Sign In
            </button>
          </form>

          <p className="text-xs text-center text-muted-foreground/60 mt-8">
            Demo:{" "}
            <span className="text-primary/70">
              admin@mbstu.ac.bd
            </span>{" "}
            for admin · any 6+ char password
          </p>
        </div>
      </div>
    );
  }

  // ─── Main App ─────────────────────────────────────────────────────────────

  const inSelectMode =
    actSelectMode || resSelectMode || courseSelectMode;

  return (
    <div className="w-full h-screen bg-background text-foreground flex flex-col overflow-hidden">
      <Toaster position="top-center" richColors />

      {/* ── Top Bar — swaps to WhatsApp-style selection header ── */}
      <AnimatePresence mode="wait">
        {inSelectMode ? (
          /* Selection header — exactly same height as normal header */
          <motion.header
            key="select-header"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            className="flex items-center gap-2 px-4 min-h-[60px] bg-card shadow-[0_1px_8px_rgba(0,0,0,0.05)] z-10 shrink-0 md:max-w-3xl md:mx-auto md:w-full"
          >
            {/* Cancel */}
            <button
              onClick={() => {
                actSelectMode
                  ? clearActSelect()
                  : resSelectMode
                    ? clearResSelect()
                    : clearCourseSelect();
              }}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-secondary active:scale-90 transition-all shrink-0"
            >
              <X size={20} className="text-foreground" />
            </button>

            {/* Count */}
            <span className="font-bold text-base flex-1 truncate">
              {actSelectMode
                ? selectedActIds.size
                : resSelectMode
                  ? selectedResIds.size
                  : selectedCourseIds.size}{" "}
              selected
            </span>

            {/* Activity selection actions */}
            {actSelectMode && (
              <div className="flex items-center gap-1">
                {isAdmin && (
                  <button
                    onClick={toggleSelectAllActivities}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 ${
                      actAllSelected
                        ? "bg-primary text-white"
                        : "bg-secondary text-foreground"
                    }`}
                  >
                    <CheckSquare size={14} /> All
                  </button>
                )}
                {/* Manage notif — greyed when multiple selected */}
                <button
                  onClick={() => {
                    if (selectedActIds.size !== 1) return;
                    const act = activities.find(
                      (a) => a.id === [...selectedActIds][0],
                    );
                    if (act) {
                      clearActSelect();
                      setNotifConfig(act);
                    }
                  }}
                  disabled={selectedActIds.size !== 1}
                  title="Manage notification"
                  className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all ${
                    selectedActIds.size === 1
                      ? "bg-secondary text-foreground active:scale-95"
                      : "text-muted-foreground/25 cursor-not-allowed"
                  }`}
                >
                  <BellRing size={17} />
                </button>
                {/* Toggle notif on/off for all selected */}
                <button
                  onClick={() => {
                    const acts = activities.filter((a) =>
                      selectedActIds.has(a.id),
                    );
                    const allOff = acts.every(
                      (a) => a.notif.status === "off",
                    );
                    setActivities((prev) =>
                      prev.map((a) =>
                        selectedActIds.has(a.id)
                          ? {
                              ...a,
                              notif: {
                                ...a.notif,
                                status: allOff
                                  ? "scheduled"
                                  : "off",
                              },
                            }
                          : a,
                      ),
                    );
                    toast.success(
                      allOff
                        ? "Notifications enabled"
                        : "Notifications disabled",
                    );
                    clearActSelect();
                  }}
                  title="Toggle notifications"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-secondary text-foreground active:scale-95 transition-all"
                >
                  <BellOff size={17} />
                </button>
                {isAdmin && (
                  <>
                    <button
                      onClick={() => {
                        const id = [...selectedActIds][0];
                        const act = activities.find(
                          (a) => a.id === id,
                        );
                        if (act) {
                          clearActSelect();
                          openEditForm(act);
                        }
                      }}
                      disabled={selectedActIds.size !== 1}
                      className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all ${
                        selectedActIds.size === 1
                          ? "bg-secondary text-foreground active:scale-95"
                          : "text-muted-foreground/25 cursor-not-allowed"
                      }`}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() =>
                        confirm({
                          title: "Delete activities?",
                          message: `${selectedActIds.size} activit${selectedActIds.size > 1 ? "ies" : "y"} will be permanently removed.`,
                          confirmLabel: "Delete",
                          onConfirm: () => {
                            deleteSelectedActivities();
                            setConfirmState(null);
                          },
                        })
                      }
                      className="w-9 h-9 flex items-center justify-center rounded-xl bg-secondary text-red-500 active:scale-95 transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Resource selection actions */}
            {resSelectMode && (
              <div className="flex items-center gap-1">
                <button
                  onClick={toggleSelectAllResources}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 ${
                    resAllSelected
                      ? "bg-primary text-white"
                      : "bg-secondary text-foreground"
                  }`}
                >
                  <CheckSquare size={14} /> All
                </button>
                <button
                  onClick={() => {
                    if (selectedResIds.size)
                      setAssignPicker([...selectedResIds]);
                  }}
                  disabled={selectedResIds.size === 0}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                    selectedResIds.size > 0
                      ? "bg-secondary text-foreground active:scale-95"
                      : "text-muted-foreground/30 cursor-not-allowed"
                  }`}
                >
                  <ListPlus size={14} /> Add
                </button>
                {hasDownloadable && (
                  <button
                    onClick={downloadSelectedResources}
                    className="w-9 h-9 flex items-center justify-center rounded-full bg-primary text-white shadow-[0_2px_8px_rgba(79,70,229,0.3)] active:scale-90 transition-all"
                  >
                    <Download size={16} />
                  </button>
                )}
                {isAdmin && (
                  <button
                    onClick={() =>
                      confirm({
                        title: "Delete resources?",
                        message: `${selectedResIds.size} resource${selectedResIds.size > 1 ? "s" : ""} will be permanently removed.`,
                        confirmLabel: "Delete",
                        onConfirm: () => {
                          deleteSelectedResources();
                          setConfirmState(null);
                        },
                      })
                    }
                    className="w-9 h-9 flex items-center justify-center rounded-xl bg-secondary text-red-500 active:scale-95 transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            )}

            {/* Course selection actions */}
            {courseSelectMode && (
              <div className="flex items-center gap-1">
                <button
                  onClick={toggleSelectAllCourses}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 ${
                    courseAllSelected
                      ? "bg-primary text-white"
                      : "bg-secondary text-foreground"
                  }`}
                >
                  <CheckSquare size={14} /> All
                </button>
                <button
                  onClick={() => {
                    const id = [...selectedCourseIds][0];
                    const c = courses.find((x) => x.id === id);
                    if (c) {
                      clearCourseSelect();
                      openEditCourse(c);
                    }
                  }}
                  disabled={selectedCourseIds.size !== 1}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                    selectedCourseIds.size === 1
                      ? "bg-secondary text-foreground active:scale-95"
                      : "text-muted-foreground/30 cursor-not-allowed"
                  }`}
                >
                  <Pencil size={14} /> Edit
                </button>
                <button
                  onClick={() =>
                    confirm({
                      title: "Delete courses?",
                      message: `${selectedCourseIds.size} course${selectedCourseIds.size > 1 ? "s" : ""} and all their activities and resources will be permanently removed.`,
                      confirmLabel: "Delete",
                      onConfirm: () => {
                        deleteSelectedCourses();
                        setConfirmState(null);
                      },
                    })
                  }
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-secondary text-red-500 active:scale-95 transition-all"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}
          </motion.header>
        ) : (
          /* Normal header */
          <motion.header
            key="normal-header"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            className="flex items-center justify-between px-4 min-h-[60px] bg-card shadow-[0_1px_8px_rgba(0,0,0,0.05)] z-10 shrink-0 md:max-w-3xl md:mx-auto md:w-full"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {showBack && (
                <button
                  onClick={handleBack}
                  className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-secondary active:scale-90 transition-all -ml-1"
                >
                  <ChevronLeft
                    size={22}
                    className="text-foreground"
                  />
                </button>
              )}
              {!showBack && (
                <div className="w-10 h-10 grid place-items-center shrink-0">
                  <GraduationCap
                    size={26}
                    className="text-primary"
                  />
                </div>
              )}
              <span className="font-extrabold text-lg tracking-tight truncate">
                {headerTitle}
              </span>
              {isAdmin && !showBack && (
                <span className="text-[9px] font-bold text-primary-foreground bg-primary rounded-full px-2 py-0.5 uppercase tracking-widest shrink-0">
                  Admin
                </span>
              )}
            </div>
            <div className="flex items-center gap-0.5">
              {/* Activities filter — only on main activities list */}
              {tab === "activities" &&
                !inDetail &&
                !inActRes && (
                  <button
                    onClick={(e) => {
                      const r = (
                        e.currentTarget as HTMLElement
                      ).getBoundingClientRect();
                      setActFilterPopup((p) => (p ? null : r));
                    }}
                    className={`w-10 h-10 flex items-center justify-center rounded-full transition-all active:scale-90 ${
                      actFilter !== "all"
                        ? "text-primary bg-primary/10"
                        : "text-foreground hover:bg-secondary"
                    }`}
                  >
                    <Filter size={20} />
                  </button>
                )}
              {/* Resources filter — only on course resources view */}
              {inCourseRes && (
                <button
                  onClick={(e) => {
                    const r = (
                      e.currentTarget as HTMLElement
                    ).getBoundingClientRect();
                    setResFilterPopup((p) => (p ? null : r));
                  }}
                  className={`w-10 h-10 flex items-center justify-center rounded-full transition-all active:scale-90 ${
                    resFilter !== "all" ||
                    resCategoryFilter !== "all" ||
                    resUploaderFilter
                      ? "text-primary bg-primary/10"
                      : "text-foreground hover:bg-secondary"
                  }`}
                >
                  <Filter size={20} />
                </button>
              )}
              <button
                onClick={() => setShowSearch(true)}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary active:scale-90 transition-all shrink-0"
              >
                <Search size={22} className="text-foreground" />
              </button>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Content */}
      <main
        className={`flex-1 ${onCalendarTab ? "overflow-hidden" : "overflow-y-auto overscroll-contain"} md:max-w-3xl md:mx-auto md:w-full md:order-3`}
      >
        {tab === "activities" && !inDetail && !inActRes && (
          <ActivitiesList
            activities={filteredActivities.filter((a) => !a.isPast)}
            pastActivities={activities.filter((a) => a.isPast)}
            showPast={showPast}
            onTogglePast={() => setShowPast((v) => !v)}
            showMenu={true}
            onSelect={openActivity}
            onResources={openActivityResources}
            onMenu={(a, rect) =>
              setCardMenu({ kind: "activity", item: a, rect })
            }
            actSelectMode={actSelectMode}
            selectedActIds={selectedActIds}
            onEnterActSelectMode={enterActSelectMode}
            onToggleActSelect={toggleActSelect}
          />
        )}

        {inDetail && (
          <ActivityDetail
            activity={selected!}
            resources={actResources(selected!.id)}
            isAdmin={isAdmin}
            onShowResources={() => setShowResources(true)}
            onDelete={() => deleteActivity(selected!.id)}
            onModify={() => openEditForm(selected!)}
            onConfigureNotif={() => setNotifConfig(selected!)}
          />
        )}

        {inActRes && (
          <ResourcesList
            resources={actResources(selected!.id)}
            onTapResource={setResourcePopup}
            onMenuResource={(r, rect) =>
              setCardMenu({ kind: "resource", item: r, rect })
            }
            resSelectMode={resSelectMode}
            selectedResIds={selectedResIds}
            onEnterResSelectMode={enterResSelectMode}
            onToggleResSelect={toggleResSelect}
            onAddResource={() =>
              openAddResource(
                selected!.courseCode,
                selected!.id,
              )
            }
            sortNewest={resSortNewest}
            onToggleSort={() => setResSortNewest((s) => !s)}
          />
        )}

        {onCalendarTab && (
          <CalendarView
            year={calYear}
            month={calMonth}
            activityDates={actDates}
            activities={activities}
            onPrev={prevMonth}
            onNext={nextMonth}
            onPickMonth={(y, m) => {
              setCalYear(y);
              setCalMonth(m);
            }}
            selDate={calSelDate}
            setSelDate={setCalSelDate}
            onSelectActivity={openActivity}
            onResources={openActivityResources}
            onMenu={(a, rect) =>
              setCardMenu({ kind: "activity", item: a, rect })
            }
            actSelectMode={actSelectMode}
            selectedActIds={selectedActIds}
            onEnterActSelectMode={enterActSelectMode}
            onToggleActSelect={toggleActSelect}
            isAdmin={isAdmin}
          />
        )}

        {tab === "resources" &&
          !inCourseRes &&
          !inDetail &&
          !inActRes && (
            <CourseList
              courses={courses}
              onSelect={(c) => {
                setSelCourse(c);
                clearResSelect();
              }}
              resCount={resCount}
              actCount={actCount}
              isAdmin={isAdmin}
              onAdd={openCreateCourse}
              onMenu={(c, rect) =>
                setCardMenu({ kind: "course", item: c, rect })
              }
              selectMode={courseSelectMode}
              selectedIds={selectedCourseIds}
              onEnterSelectMode={enterCourseSelectMode}
              onToggleSelect={toggleCourseSelect}
            />
          )}

        {inCourseRes && !inDetail && !inActRes && (
          <div>
            <div className="px-4 pt-4 pb-2">
              <h2 className="font-extrabold text-lg leading-tight">
                {selCourse!.name}
              </h2>
              <p className="text-xs text-muted-foreground">
                {selCourse!.instructor}
              </p>
              {(resFilter !== "all" ||
                resCategoryFilter !== "all" ||
                resUploaderFilter) && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {resFilter !== "all" && (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-primary bg-primary/10 rounded-full px-2 py-0.5">
                      {resFilter.toUpperCase()}
                      <button
                        onClick={() => setResFilter("all")}
                        className="ml-0.5"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  )}
                  {resCategoryFilter !== "all" && (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-primary bg-primary/10 rounded-full px-2 py-0.5 uppercase">
                      {resCategoryFilter}
                      <button
                        onClick={() =>
                          setResCategoryFilter("all")
                        }
                        className="ml-0.5"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  )}
                  {resUploaderFilter && (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-primary bg-primary/10 rounded-full px-2 py-0.5">
                      {resUploaderFilter}
                      <button
                        onClick={() =>
                          setResUploaderFilter(null)
                        }
                        className="ml-0.5"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  )}
                </div>
              )}
            </div>

            <ResourcesList
              resources={courseResources(selCourse!.code)}
              onTapResource={setResourcePopup}
              onMenuResource={(r, rect) =>
                setCardMenu({ kind: "resource", item: r, rect })
              }
              resSelectMode={resSelectMode}
              selectedResIds={selectedResIds}
              onEnterResSelectMode={enterResSelectMode}
              onToggleResSelect={toggleResSelect}
              onAddResource={() =>
                openAddResource(selCourse!.code)
              }
              sortNewest={resSortNewest}
              onToggleSort={() => setResSortNewest((s) => !s)}
            />
          </div>
        )}
      </main>

      {/* Bottom Tab Bar */}
      <nav className="shrink-0 bg-card shadow-[0_-2px_12px_rgba(0,0,0,0.06)] md:shadow-[0_1px_8px_rgba(0,0,0,0.05)] md:order-2 md:max-w-3xl md:mx-auto md:w-full md:rounded-b-2xl">
        <div className="flex items-center justify-around px-2 py-1.5">
          <TabBtn
            icon={<ListChecks size={22} />}
            label="Activities"
            active={tab === "activities" && !showProfile}
            onClick={() => {
              setTab("activities");
              closeActivity();
              setSelCourse(null);
              setShowProfile(false);
              clearActSelect();
              clearResSelect();
              clearCourseSelect();
              setResFilterPopup(null);
              setActFilterPopup(null);
            }}
          />
          <TabBtn
            icon={<CalendarDays size={22} />}
            label="Calendar"
            active={tab === "calendar" && !showProfile}
            onClick={() => {
              setTab("calendar");
              closeActivity();
              setSelCourse(null);
              setShowProfile(false);
              clearActSelect();
              clearResSelect();
              clearCourseSelect();
            }}
          />
          {isAdmin && (
            <button
              onClick={openCreateForm}
              className="flex items-center justify-center w-12 h-12 md:w-auto md:h-auto md:px-3 md:py-1.5 md:rounded-xl rounded-full bg-primary shadow-[0_4px_14px_rgba(79,70,229,0.4)] active:scale-90 transition-all"
            >
              <Plus
                size={24}
                className="text-primary-foreground"
              />
            </button>
          )}
          <TabBtn
            icon={<BookOpen size={22} />}
            label="Resources"
            active={tab === "resources" && !showProfile}
            onClick={() => {
              setTab("resources");
              closeActivity();
              setShowProfile(false);
              clearActSelect();
              clearResSelect();
              clearCourseSelect();
            }}
          />
          <TabBtn
            icon={<UserCircle2 size={22} />}
            label="Profile"
            active={showProfile}
            onClick={() => setShowProfile(!showProfile)}
          />
        </div>
      </nav>

      {/* Profile Sheet */}
      <AnimatePresence>
        {showProfile && (
          <ProfileSheet
            displayName={displayName}
            email={email}
            profilePic={profilePic}
            isAdmin={isAdmin}
            onChangeName={(n) => {
              setDisplayName(n);
              setUserName(n);
              if (userId) {
                AuthService.updateDisplayName(userId, n).catch(() =>
                  toast.error("Failed to save display name"),
                );
              }
            }}
            onChangePic={(url) => {
              setProfilePic(url);
              if (userId) AuthService.updateProfilePic(userId, url).catch(console.error);
            }}
            myResources={resources.filter(
              (r) => r.addedBy === userName,
            )}
            onDeleteResource={(id) => {
              confirm({
                title: "Delete resource?",
                message:
                  "This resource will be permanently removed.",
                confirmLabel: "Delete",
                onConfirm: () => {
                  deleteResource(id);
                  setConfirmState(null);
                },
              });
            }}
            onEditResource={(r) => {
              setResForm({ mode: "edit", resource: r });
              setShowProfile(false);
            }}
            onSeedDatabase={isAdmin ? handleSeedDatabase : undefined}
            onLogout={handleLogout}
            onClose={() => setShowProfile(false)}
          />
        )}
      </AnimatePresence>

      {/* Search backdrop (desktop only) */}
      {showSearch && (
        <div
          className="fixed inset-0 bg-black/30 z-[49] hidden md:block"
          onClick={() => { setShowSearch(false); setSearchQ(""); }}
        />
      )}

      {/* Search Overlay */}
      <AnimatePresence>
        {showSearch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-background z-50 flex flex-col md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[90vw] md:max-w-lg md:h-[70vh] md:rounded-2xl md:shadow-[0_16px_48px_rgba(0,0,0,0.22)] md:border md:border-border md:overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 bg-card shadow-[0_1px_8px_rgba(0,0,0,0.05)]">
              <Search
                size={18}
                className="text-muted-foreground shrink-0"
              />
              <input
                autoFocus
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={searchPlaceholder}
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
              />
              <button
                onClick={() => {
                  setShowSearch(false);
                  setSearchQ("");
                }}
              >
                <X
                  size={20}
                  className="text-muted-foreground"
                />
              </button>
            </div>

            {/* Scope indicator */}
            <div className="px-4 pt-3 pb-1">
              <span className="text-[10px] font-bold text-primary bg-primary/10 rounded-full px-2.5 py-1 uppercase tracking-widest">
                {searchScope === "activities"
                  ? "Activities"
                  : searchScope === "actResources"
                    ? `${selected?.title} resources`
                    : searchScope === "courseResources"
                      ? `${selCourse?.name} resources`
                      : "All resources"}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
              {searchQ.length > 1 &&
                searchedActivities.length === 0 &&
                searchedResources.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground mt-16">
                    No results
                  </p>
                )}

              {/* Activity results */}
              {searchedActivities.map((a) => {
                const tc = typeConfig(a.type);
                return (
                  <button
                    key={a.id}
                    onClick={() => {
                      openActivity(a);
                      if (!a.isPast) setTab("activities");
                      setShowSearch(false);
                      setSearchQ("");
                    }}
                    className={`w-full px-4 py-3 flex items-center gap-3 active:scale-[0.98] text-left ${CARD}`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${tc.text}`}
                    >
                      {a.type}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {a.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {a.courseCode} · {formatDate(a.date)}
                      </p>
                    </div>
                    {a.isPast && (
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        Past
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Resource results */}
              {searchedResources.map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    setResourcePopup(r);
                    setShowSearch(false);
                    setSearchQ("");
                  }}
                  className={`w-full px-4 py-3 flex items-center gap-3 active:scale-[0.98] text-left ${CARD}`}
                >
                  <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                    <ResIcon type={r.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {r.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {r.courseCode} · {r.addedBy}
                    </p>
                  </div>
                </button>
              ))}

              {searchQ.length <= 1 && (
                <p className="text-center text-sm text-muted-foreground mt-16">
                  Type to search
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Activity Form Sheet */}
      <AnimatePresence>
        {showForm && (
          <ActivityFormSheet
            mode={formMode}
            initial={formInitial}
            courses={courses}
            onClose={() => setShowForm(false)}
            onSubmit={handleFormSubmit}
            isSubmitting={actSubmitting}
          />
        )}
      </AnimatePresence>

      {/* Resource Form Sheet */}
      <AnimatePresence>
        {resForm && (
          <ResourceFormSheet
            mode={resForm.mode}
            initial={
              resForm.mode === "edit"
                ? {
                    name: resForm.resource.name,
                    type: resForm.resource.type,
                    category: resForm.resource.category,
                    url: resForm.resource.url || "",
                    description:
                      resForm.resource.description || "",
                  }
                : {
                    name: "",
                    type: "pdf",
                    category: "Notes",
                    url: "",
                    description: "",
                  }
            }
            canAddExisting={
              resForm.mode === "create" && !!resForm.activityId
            }
            onAddExisting={() => {
              if (
                resForm.mode === "create" &&
                resForm.activityId
              ) {
                const snapshot = resForm;
                setResForm(null);
                setExistingPicker({
                  courseCode: resForm.courseCode,
                  activityId: resForm.activityId,
                  resFormSnapshot: snapshot,
                });
              }
            }}
            onClose={() => setResForm(null)}
            isSubmitting={resSubmitting}
            onSubmit={handleResourceFormSubmit}
          />
        )}
      </AnimatePresence>

      {/* Course Form Sheet */}
      <AnimatePresence>
        {showCourseForm && (
          <CourseFormSheet
            mode={courseFormMode}
            initial={
              editingCourse
                ? {
                    code: editingCourse.code,
                    name: editingCourse.name,
                    instructor: editingCourse.instructor,
                  }
                : undefined
            }
            onClose={() => {
              setShowCourseForm(false);
              setEditingCourse(null);
            }}
            onSubmit={async (data) => {
              try {
                if (courseFormMode === "edit" && editingCourse) {
                  const oldCode = editingCourse.code;
                  const updated = await CourseService.updateCourse(editingCourse.id, data);
                  setCourses((prev) =>
                    prev.map((c) => (c.id === editingCourse.id ? updated : c)),
                  );
                  if (data.code !== oldCode) {
                    setActivities((prev) =>
                      prev.map((a) =>
                        a.courseCode === oldCode
                          ? { ...a, courseCode: data.code, course: data.name }
                          : a,
                      ),
                    );
                    setResources((prev) =>
                      prev.map((r) =>
                        r.courseCode === oldCode ? { ...r, courseCode: data.code } : r,
                      ),
                    );
                  }
                  setSelCourse((prev) =>
                    prev && prev.id === editingCourse.id ? updated : prev,
                  );
                  toast.success("Course updated");
                } else {
                  const created = await CourseService.createCourse(data);
                  setCourses((prev) => [...prev, created]);
                  toast.success("Course added");
                }
              } catch {
                toast.error("Failed to save course");
              }
              setShowCourseForm(false);
              setEditingCourse(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Add existing course resources to activity */}
      <AnimatePresence>
        {existingPicker && (
          <PickerSheet<Resource>
            title="Add from course"
            items={courseLevelResources(
              existingPicker.courseCode,
              existingPicker.activityId,
            )}
            emptyLabel="No course-level resources available"
            confirmLabel={(n) =>
              n === 0
                ? "Select resources"
                : `Add ${n} resource${n > 1 ? "s" : ""}`
            }
            onClose={() => {
              setResForm(existingPicker.resFormSnapshot);
              setExistingPicker(null);
            }}
            onConfirm={confirmAddExisting}
            renderItem={(r) => (
              <div className="flex items-center gap-2.5">
                <ResIcon type={r.type} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {r.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {r.addedBy}
                    {r.size ? ` · ${r.size}` : ""}
                  </p>
                </div>
              </div>
            )}
          />
        )}
      </AnimatePresence>

      {/* Assign selected resources to activities */}
      <AnimatePresence>
        {assignPicker && (
          <PickerSheet<Activity>
            title="Add to which activities?"
            items={activities.filter((a) => {
              if (a.isPast) return false;
              const codes = new Set(
                assignPicker.map(
                  (rid) =>
                    resources.find((r) => r.id === rid)
                      ?.courseCode,
                ),
              );
              return codes.has(a.courseCode);
            })}
            emptyLabel="No activities in this course"
            confirmLabel={(n) =>
              n === 0
                ? "Select activities"
                : `Add to ${n} activit${n > 1 ? "ies" : "y"}`
            }
            onClose={() => setAssignPicker(null)}
            onConfirm={confirmAssignToActivities}
            renderItem={(a) => {
              const tc = typeConfig(a.type);
              return (
                <div>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${tc.text}`}
                    >
                      {a.type}
                    </span>
                    <p className="text-sm font-semibold truncate">
                      {a.title}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {a.courseCode} · {formatDate(a.date)}
                  </p>
                </div>
              );
            }}
          />
        )}
      </AnimatePresence>

      {/* Resource Popup */}
      <AnimatePresence>
        {resourcePopup && (
          <ResourcePopup
            resource={resourcePopup}
            onClose={() => setResourcePopup(null)}
          />
        )}
      </AnimatePresence>

      {/* Notification Config Sheet */}
      <AnimatePresence>
        {notifConfig && (
          <NotifConfigSheet
            activity={notifConfig}
            onClose={() => setNotifConfig(null)}
            onSave={(notif) => {
              setActivityNotif(notifConfig.id, notif);
              setNotifConfig(null);
              toast.success(
                notif.status === "off"
                  ? "Notifications disabled"
                  : `Reminder set: ${formatNotifDateTime(notif)}`,
              );
            }}
          />
        )}
      </AnimatePresence>

      {/* Card Options (3-dot) — floating popover */}
      <AnimatePresence>
        {cardMenu && (
          <>
            <div
              className="fixed inset-0 z-[60]"
              onClick={() => setCardMenu(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -4 }}
              transition={{ duration: 0.12 }}
              style={{
                position: "fixed",
                top: Math.min(
                  cardMenu.rect.bottom + 6,
                  window.innerHeight - 200,
                ),
                right: Math.max(
                  window.innerWidth - cardMenu.rect.right,
                  8,
                ),
                transformOrigin: "top right",
              }}
              className="z-[61] w-44 bg-card rounded-2xl p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.18)] ring-1 ring-black/5"
            >
              {cardMenu.kind === "activity" && (
                <>
                  <MenuItem
                    icon={<CheckSquare size={16} />}
                    label="Select"
                    onClick={() =>
                      handleActivityMenuAction(
                        "select",
                        cardMenu.item,
                      )
                    }
                  />
                  <MenuItem
                    icon={<BellRing size={16} />}
                    label="Manage notification"
                    onClick={() =>
                      handleActivityMenuAction(
                        "configureNotif",
                        cardMenu.item,
                      )
                    }
                  />
                  <MenuItem
                    icon={
                      cardMenu.item.notif.status === "off" ? (
                        <BellRing size={16} />
                      ) : (
                        <BellOff size={16} />
                      )
                    }
                    label={
                      cardMenu.item.notif.status === "off"
                        ? "Enable notification"
                        : "Disable notification"
                    }
                    onClick={() =>
                      handleActivityMenuAction(
                        "toggleNotif",
                        cardMenu.item,
                      )
                    }
                  />
                  {isAdmin && (
                    <MenuItem
                      icon={<Pencil size={16} />}
                      label="Edit"
                      onClick={() =>
                        handleActivityMenuAction(
                          "edit",
                          cardMenu.item,
                        )
                      }
                    />
                  )}
                  {isAdmin && (
                    <MenuItem
                      icon={<Trash2 size={16} />}
                      label="Delete"
                      danger
                      onClick={() =>
                        handleActivityMenuAction(
                          "delete",
                          cardMenu.item,
                        )
                      }
                    />
                  )}
                </>
              )}
              {cardMenu.kind === "course" && (
                <>
                  <MenuItem
                    icon={<CheckSquare size={16} />}
                    label="Select"
                    onClick={() =>
                      handleCourseMenuAction(
                        "select",
                        cardMenu.item,
                      )
                    }
                  />
                  <MenuItem
                    icon={<Pencil size={16} />}
                    label="Edit"
                    onClick={() =>
                      handleCourseMenuAction(
                        "edit",
                        cardMenu.item,
                      )
                    }
                  />
                  <MenuItem
                    icon={<Trash2 size={16} />}
                    label="Delete"
                    danger
                    onClick={() =>
                      handleCourseMenuAction(
                        "delete",
                        cardMenu.item,
                      )
                    }
                  />
                </>
              )}
              {cardMenu.kind === "resource" && (
                <>
                  <MenuItem
                    icon={<ListPlus size={16} />}
                    label="Add to activity"
                    onClick={() =>
                      handleResourceMenuAction(
                        "assign",
                        cardMenu.item,
                      )
                    }
                  />
                  <MenuItem
                    icon={<CheckSquare size={16} />}
                    label="Select"
                    onClick={() =>
                      handleResourceMenuAction(
                        "select",
                        cardMenu.item,
                      )
                    }
                  />
                  {cardMenu.item.url && (
                    <MenuItem
                      icon={<Download size={16} />}
                      label="Download"
                      onClick={() =>
                        handleResourceMenuAction(
                          "download",
                          cardMenu.item,
                        )
                      }
                    />
                  )}
                  {canEditResource(cardMenu.item) && (
                    <MenuItem
                      icon={<Pencil size={16} />}
                      label="Edit"
                      onClick={() =>
                        handleResourceMenuAction(
                          "edit",
                          cardMenu.item,
                        )
                      }
                    />
                  )}
                  {canEditResource(cardMenu.item) && (
                    <MenuItem
                      icon={<Trash2 size={16} />}
                      label="Delete"
                      danger
                      onClick={() =>
                        handleResourceMenuAction(
                          "delete",
                          cardMenu.item,
                        )
                      }
                    />
                  )}
                </>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Activity Type Filter Popup */}
      <AnimatePresence>
        {actFilterPopup && (
          <>
            <div
              className="fixed inset-0 z-[60]"
              onClick={() => setActFilterPopup(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: -4 }}
              transition={{ duration: 0.12 }}
              style={{
                position: "fixed",
                top: actFilterPopup.bottom + 6,
                right: Math.max(
                  window.innerWidth - actFilterPopup.right,
                  8,
                ),
                transformOrigin: "top right",
              }}
              className="z-[61] w-48 bg-card rounded-2xl p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.16)] ring-1 ring-black/5"
            >
              {(
                [
                  "all",
                  "Class Test",
                  "Lab Task",
                  "Assignment",
                  "Quiz",
                ] as const
              ).map((t) => {
                const active = actFilter === t;
                const color =
                  t === "all" ? "" : typeConfig(t).text;
                return (
                  <button
                    key={t}
                    onClick={() => {
                      setActFilter(t);
                      setActFilterPopup(null);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors ${
                      active
                        ? "bg-primary/10"
                        : "hover:bg-secondary"
                    }`}
                  >
                    <span
                      className={`text-[11px] font-bold tracking-wider ${active ? "text-primary" : t === "all" ? "text-foreground" : color}`}
                    >
                      {t === "all"
                        ? "ALL TYPES"
                        : t.toUpperCase()}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Resource Filter Popup */}
      <AnimatePresence>
        {resFilterPopup && !showUploaderPicker && (
          <>
            <div
              className="fixed inset-0 z-[60]"
              onClick={() => setResFilterPopup(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: -4 }}
              transition={{ duration: 0.12 }}
              style={{
                position: "fixed",
                top: resFilterPopup.bottom + 6,
                right: Math.max(
                  window.innerWidth - resFilterPopup.right,
                  8,
                ),
                transformOrigin: "top right",
              }}
              className="z-[61] w-52 max-h-[70vh] overflow-y-auto bg-card rounded-2xl p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.16)] ring-1 ring-black/5"
            >
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest px-3 pt-1.5 pb-1">
                Resource Type
              </p>
              {(["all", ...RESOURCE_CATEGORIES] as const).map(
                (t) => {
                  const active = resCategoryFilter === t;
                  return (
                    <button
                      key={t}
                      onClick={() => {
                        setResCategoryFilter(
                          t as ResourceCategory | "all",
                        );
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-colors ${
                        active
                          ? "bg-primary/10"
                          : "hover:bg-secondary"
                      }`}
                    >
                      {t !== "all" && (
                        <CatIcon
                          category={t as ResourceCategory}
                          size={14}
                        />
                      )}
                      <span
                        className={`text-sm font-semibold ${active ? "text-primary" : "text-foreground"}`}
                      >
                        {t === "all" ? "All Types" : t}
                      </span>
                      {active && (
                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />
                      )}
                    </button>
                  );
                },
              )}
              <div className="h-px bg-border my-1.5 mx-2" />
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest px-3 pt-1 pb-1">
                File Type
              </p>
              {(
                ["all", "pdf", "doc", "image", "link"] as const
              ).map((t) => {
                const active = resFilter === t;
                return (
                  <button
                    key={t}
                    onClick={() => {
                      setResFilter(t);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-colors ${
                      active
                        ? "bg-primary/10"
                        : "hover:bg-secondary"
                    }`}
                  >
                    <span
                      className={`text-sm font-semibold ${active ? "text-primary" : "text-foreground"}`}
                    >
                      {t === "all"
                        ? "All Files"
                        : t.toUpperCase()}
                    </span>
                    {active && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />
                    )}
                  </button>
                );
              })}
              <div className="h-px bg-border my-1.5 mx-2" />
              <button
                onClick={() => {
                  setResFilterPopup(null);
                  setShowUploaderPicker(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left hover:bg-secondary transition-colors"
              >
                <span
                  className={`text-sm font-semibold ${resUploaderFilter ? "text-primary" : "text-foreground"}`}
                >
                  By Uploader
                  {resUploaderFilter
                    ? `: ${resUploaderFilter}`
                    : ""}
                </span>
                <ChevronRight
                  size={14}
                  className="text-muted-foreground ml-auto"
                />
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Uploader Picker Sheet */}
      <AnimatePresence>
        {showUploaderPicker && (
          <UploaderPickerSheet
            uploaders={courseUploaders}
            currentFilter={resUploaderFilter}
            onSelect={(uploader) => {
              setResUploaderFilter(uploader);
              setShowUploaderPicker(false);
            }}
            onClose={() => setShowUploaderPicker(false)}
          />
        )}
      </AnimatePresence>

      {/* Global Confirm Dialog */}
      <AnimatePresence>
        {confirmState && (
          <ConfirmDialog
            title={confirmState.title}
            message={confirmState.message}
            confirmLabel={confirmState.confirmLabel}
            danger={confirmState.danger ?? true}
            onCancel={() => setConfirmState(null)}
            onConfirm={confirmState.onConfirm}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
