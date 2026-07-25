# Plan: Refactor App.tsx Monolith for RN Migration

## Context

`src/app/App.tsx` is ~6000 lines — all types, data, utils, hooks, and every component in one file. The user wants to migrate to React Native Expo (EAS binary + Vercel web). The migration is mechanical but painful when everything is tangled together.

The goal of this refactor is **not** to change any behaviour — the web app stays identical. The goal is to **separate the portable layer from the UI layer** so that:

- `types/`, `data/`, `utils/`, `hooks/` → copy-paste directly into the RN project (zero changes)
- `components/` files → serve as 1:1 blueprints, one component per file, easy to port one at a time
- `App.tsx` → shrinks to state + handlers + root JSX only (~1000 lines)

---

## Target File Structure

```
src/
├── types/
│   └── index.ts              # All TS interfaces and type aliases
├── data/
│   └── index.ts              # INITIAL_COURSES, INITIAL_ACTIVITIES, PAST_ACTIVITIES, INITIAL_RESOURCES
├── constants/
│   └── index.ts              # TODAY_STR, TODAY_MS, TOMORROW_STR, MONTHS, WD,
│                             # HOURS_ARR, MINS_ARR, AMPM_ARR, D_H, D_VIS,
│                             # RESOURCE_CATEGORIES, BLANK_FORM,
│                             # CARD, SHEET, inputCls (web-only, but fine to keep)
├── utils/
│   ├── format.ts             # formatDate, formatNotifDateTime, dateLabel
│   ├── activity.ts           # typeConfig, daysUntil, defaultNotif, parseActivityDt
│   └── calendar.ts           # getCalendarDays
├── hooks/
│   └── useLongPress.ts       # useLongPress (pointer-events based; note in comment
│                             # that RN version uses PanResponder/Gesture Handler)
└── components/
    ├── ui/                   # Tiny shared primitives
    │   ├── Backdrop.tsx
    │   ├── ConfirmDialog.tsx
    │   ├── FormField.tsx
    │   ├── MenuItem.tsx
    │   ├── SelectDot.tsx
    │   ├── ResIcon.tsx
    │   └── CatIcon.tsx
    ├── cards/
    │   ├── ActivityCard.tsx
    │   ├── ResourceCard.tsx
    │   └── CourseCard.tsx
    ├── lists/
    │   ├── ActivitiesList.tsx
    │   ├── ResourcesList.tsx
    │   ├── CalendarView.tsx
    │   └── CourseList.tsx
    ├── details/
    │   ├── ActivityDetail.tsx
    │   └── ResourcePopup.tsx
    ├── forms/
    │   ├── ActivityFormSheet.tsx
    │   ├── ResourceFormSheet.tsx
    │   ├── CourseFormSheet.tsx
    │   ├── PickerSheet.tsx
    │   └── UploaderPickerSheet.tsx
    ├── notif/
    │   ├── Drum.tsx
    │   ├── CalendarPicker.tsx
    │   └── NotifConfigSheet.tsx
    └── profile/
        └── ProfileSheet.tsx
└── app/
    └── App.tsx               # State, handlers, computed values, root JSX only
```

---

## What's Portable to RN (zero or near-zero changes)

| File                    | Portability | Notes                                                                                      |
| ----------------------- | ----------- | ------------------------------------------------------------------------------------------ |
| `types/index.ts`        | ✅ 100%     | Pure TypeScript, copy as-is                                                                |
| `data/index.ts`         | ✅ 100%     | Plain JS objects, copy as-is                                                               |
| `constants/index.ts`    | ✅ 95%      | Drop `CARD`/`SHEET`/`inputCls` Tailwind strings; keep everything else                      |
| `utils/format.ts`       | ✅ 100%     | Pure string/date logic                                                                     |
| `utils/activity.ts`     | ✅ 100%     | Pure logic, no DOM                                                                         |
| `utils/calendar.ts`     | ✅ 100%     | Pure math                                                                                  |
| `hooks/useLongPress.ts` | ⚠️ 70%      | Logic portable; swap `pointer` events for `PanResponder` or `react-native-gesture-handler` |

---

## What Needs Rewriting in RN (use as blueprints)

Every file in `components/` needs its JSX rewritten but the **props interface and internal logic are correct**. Key translations:

| Web pattern                  | RN equivalent                            |
| ---------------------------- | ---------------------------------------- |
| `div` / `span`               | `View` / `Text`                          |
| `button`                     | `Pressable`                              |
| `input`                      | `TextInput`                              |
| Tailwind classes             | NativeWind v4 classes (same syntax)      |
| `motion/react`               | `react-native-reanimated` + `moti`       |
| Scroll-snap `Drum`           | `FlatList` with `snapToInterval`         |
| Sonner `toast`               | `sonner-native`                          |
| `<input type="date">`        | `@react-native-community/datetimepicker` |
| Radix / custom bottom sheets | `@gorhom/bottom-sheet`                   |
| Lucide React                 | `lucide-react-native`                    |

---

## Implementation Steps

Each step keeps the web app fully working (no regressions).

1. **Create `src/types/index.ts`** — move all type aliases and interfaces (lines ~54–115); update App.tsx import.

2. **Create `src/data/index.ts`** — move `INITIAL_COURSES`, `INITIAL_ACTIVITIES`, `PAST_ACTIVITIES`, `INITIAL_RESOURCES` (lines ~119–427); update App.tsx import.

3. **Create `src/constants/index.ts`** — move `TODAY_STR`, `TODAY_MS`, `TOMORROW_STR`, `MONTHS`, `WD`, drum arrays (`HOURS_ARR`, `MINS_ARR`, `AMPM_ARR`, `D_H`, `D_VIS`), `RESOURCE_CATEGORIES`, `BLANK_FORM`, `CARD`, `SHEET`, `inputCls`; update all imports.

4. **Create `src/utils/format.ts`** — move `formatDate`, `formatNotifDateTime`; update imports.

5. **Create `src/utils/activity.ts`** — move `typeConfig`, `daysUntil`, `defaultNotif`, `parseActivityDt`; update imports.

6. **Create `src/utils/calendar.ts`** — move `getCalendarDays`; update imports.

7. **Create `src/hooks/useLongPress.ts`** — move `useLongPress`; add comment about RN adaptation; update imports.

8. **Create `src/components/ui/`** — extract `Backdrop`, `ConfirmDialog`, `FormField`, `MenuItem`, `SelectDot`, `ResIcon`, `CatIcon` into individual files; update imports.

9. **Extract `components/notif/`** — `Drum`, `CalendarPicker`, `NotifConfigSheet` (these share drum constants, keep them co-located or import from constants).

10. **Extract `components/forms/`** — `ActivityFormSheet`, `ResourceFormSheet`, `CourseFormSheet`, `PickerSheet`, `UploaderPickerSheet`.

11. **Extract `components/cards/`** — `ActivityCard`, `ResourceCard`, `CourseCard`.

12. **Extract `components/lists/` and `components/details/`** — `ActivitiesList`, `ResourcesList`, `CalendarView`, `CourseList`, `ActivityDetail`, `ResourcePopup`.

13. **Extract `components/profile/ProfileSheet.tsx`**.

14. **App.tsx final state** — only imports, state declarations (~50 useState), handler functions (~40), computed values (~30), and root JSX. Target: ~1200 lines.

---

## Key Implementation Notes

- Every extracted file needs its own React + motion/react + lucide imports — do not rely on re-exports from App.tsx.
- All components that use types must import from `../../types`.
- Components referencing `isAdmin` or top-level state receive them as **props** — the prop interfaces are already defined implicitly in the current code; make them explicit with TypeScript.
- The `CardMenu` and `ConfirmState` types (currently near line 3660) move to `types/index.ts`.
- `BLANK_FORM` (line 3650) moves to `constants/index.ts`.
- Do steps 1–7 first (zero risk — just moving non-UI code), verify web app still works, then tackle components.

---

## Verification

After each extraction step:

- The web app in the Figma Make preview should render identically with no console errors.
- TypeScript should report no new errors (all imports resolve).
- Final check: exercise all major flows — login, activity CRUD, resource add, notification config, course management, calendar — to confirm no regressions.