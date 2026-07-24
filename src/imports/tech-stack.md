# Tech Stack Specification & Implementation Architecture

## 1. Stack Overview

| Layer | Technology Choice | Primary Role in Project |
| :--- | :--- | :--- |
| **Frontend Framework** | **Expo / React Native Web** | Single codebase targeting Mobile (Android/iOS) and Web (PC/Laptop) |
| **UI Component Library** | **React Native Paper** or **Tamagui** | Cross-platform UI components (cards, tabs, popups, grids) |
| **Backend & Database** | **Supabase** | Relational Database (PostgreSQL), Authentication, and File Storage |
| **Push Notifications** | **OneSignal** | Instant creation alerts & scheduled event reminders |
| **Web Hosting & CI/CD** | **Vercel** / **Netlify** | Hosting the desktop web web application directly from Git |
| **Mobile Build Service** | **EAS (Expo Application Services)** | Remote cloud builds for Android (`.apk`) without complex local tooling |

---

## 2. Layer Justification

### 2.1 Frontend Architecture: Universal Expo (React Native + Web)
* **Why this choice:** Instead of building and maintaining two separate codebases (a web app and a mobile app), Expo allows writing **one codebase** in React / TypeScript that compiles natively to Android/iOS and as a Web app.
* **Realization of Requirements & UI:**
  * **Adaptive UI:** Handles platform-specific UI patterns cleanly. The mobile view renders bottom tab bars and vertical stacked cards, while the desktop web view automatically adapts to render side navigation and responsive grid tiles.
  * **Cross-Platform Compatibility:** Teammates running Windows or Linux can develop and test simultaneously using standard web browsers or local mobile emulators/devices.
  * **Ease of Implementation:** Reduces implementation effort by nearly half compared to writing separate React (Web) and React Native (Mobile) projects.

### 2.2 Backend, Data Storage & Auth: Supabase
* **Why this choice:** The domain data is strongly relational—courses have activities, activities have resources, and resources can belong to both courses and activities. PostgreSQL in Supabase handles these relationships cleanly compared to document/NoSQL stores like Firebase.
* **Realization of Requirements & UI:**
  * **Database:** Manages tables for `Users`, `Courses`, `Activities`, and `Resources` with clear relational links.
  * **Authentication:** Built-in email/password auth using university emails (`@mbstu.ac.bd`) out of the box.
  * **Access Control (Row Level Security):** Enforces admin-only privileges (adding/editing/deleting activities) directly at the database level, ensuring security regardless of whether requests come from mobile or web.
  * **Resource Storage:** Provides 1 GB of free file storage for hosting uploaded PDFs, images, and study materials, accessible instantly across both mobile and web.

### 2.3 Push Notification Pipeline: OneSignal
* **Why this choice:** Sending scheduled reminders (e.g., "Event is approaching in 24 hours") typically requires setting up custom backend servers or CRON jobs. OneSignal offers a built-in `send_after` parameter on its free tier, eliminating the need to write and host a custom scheduler.
* **Realization of Requirements & UI:**
  * **Instant Alerts:** Triggered via Supabase Database Webhooks / Edge Functions whenever an admin creates or modifies an activity.
  * **Scheduled Reminders:** Automatically scheduled at the moment of event creation to fire at the user's preferred lead time.
  * **Cross-Platform Delivery:** Works reliably across mobile devices without requiring extra native configuration logic.

### 2.4 Build, Deployment & Hosting Infrastructure
* **Web Hosting (Vercel):** Connects directly to the Git repository. Any push to the main branch automatically deploys the updated web application for laptop/PC users.
* **Mobile Distribution (EAS Build):** Generates mobile testing binaries (`.apk` files) in the cloud. Team members do not need to configure heavy local mobile development environments or native toolchains regardless of their operating system.