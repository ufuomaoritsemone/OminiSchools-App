# OminiSchools App Development Steps & History

This file documents the development steps, architectural decisions, and current implementation progress of the **OminiSchools App**—a modern, multi-tenant school management application designed for school administrators, teachers, students, and parents.

---

## 📂 Directory Structure & Modules

The project is structured as a monorepo containing three primary sub-projects and environment configurations:

*   **`backend/`**: A NestJS API backend supplying JSON endpoints.
*   **`frontend-web/`**: A Next.js Web client with customized themes and dashboards for admin, teacher, and student portals.
*   **`frontend-mobile/`**: An Expo / React Native project shell for mobile client access (primarily for parent notifications and pupil metrics).
*   **[docker-compose.yml](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/docker-compose.yml)**: Local infrastructure orchestration (PostgreSQL database).

---

## 🛠️ Step-by-Step Development Log

### Phase 1: Local Infrastructure Setup
1.  **Initialized Monorepo Structure**: Arranged folders for backend services, web, and mobile frontends.
2.  **Configured Docker Compose Container**:
    *   Created [docker-compose.yml](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/docker-compose.yml) hosting a PostgreSQL 15 database instance (`omni-schools-db`).
    *   Wired the container to auto-run [schema.sql](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/database/schema.sql) on container launch via `/docker-entrypoint-initdb.d` volume mounts.

### Phase 2: Database Modeling & Seeding
1.  **Designed Multi-Tenant Database Schema**:
    *   Created [schema.sql](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/database/schema.sql) supporting UUID primary keys and proper indexes.
    *   *Tables defined:*
        *   `schools`: The multi-tenant root representing individual tenant schools.
        *   `users`: Structured for five key roles (`super_admin`, `admin`, `teacher`, `student`, `parent`) with Clerk/Supabase auth mapping hook `auth_provider_id`.
        *   `classes`: Academic courses assigned to teachers.
        *   `enrollments`: Many-to-many relationship mapping students to classes.
        *   `parent_student_mappings`: Links parent user accounts to student user accounts.
        *   `assignments` and `grades`: Homework assignments and homework grading/submission records.
        *   `invoices`: Tuition invoices with statuses (`unpaid`, `partially_paid`, `paid`, `voided`).
        *   `messages` and `merits`: Communications log and behavioral student merits (badges).
2.  **Prepared Seed Data**:
    *   Created [seed.sql](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/database/seed.sql) to inject template schools, user profiles, classes, merits, and assignments for quick environment initialization.

### Phase 3: Backend API Development (NestJS)
1.  **Set Up NestJS App**:
    *   Configured dependencies including NestJS common, core, jwt, and node-postgres package `pg`.
2.  **Implemented Database Connection Service**:
    *   Created [DatabaseService](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/database/database.service.ts) inside [database.module.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/database/database.module.ts) to manage connection pooling pointing to local/remote PostgreSQL.
3.  **Built Multi-Tenancy Router Interceptor**:
    *   Wrote [TenantMiddleware](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/common/middleware/tenant.middleware.ts) to intercept incoming HTTP calls.
    *   Enforces an `X-School-Id` or `X-Tenant-Id` header on all non-public requests, extracting and attaching the `schoolId` to the request object.
4.  **Coded Schools Resource Endpoint**:
    *   Built [SchoolsController](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/schools/schools.controller.ts) and [SchoolsService](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/schools/schools.service.ts) to support school registration, listing, and updates.
5.  **Coded Scoped Users Resource Endpoint**:
    *   Built [UsersController](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/users/users.controller.ts) and [UsersService](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/users/users.service.ts).
    *   All user CRUD actions (Create, Read, Update, Delete) are scoped strictly under the requester's `schoolId` context.

### Phase 4: Web Client Development (Next.js)
1.  **Next.js Workspace Initialized**:
    *   Set up App Router routing and TailwindCSS configurations inside [tailwind.config.js](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/tailwind.config.js).
2.  **Implemented Visual Identity (Dark Glassmorphism)**:
    *   Coded [globals.css](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/globals.css) setting up background gradients, custom scrollbars, and reusable classes for blur cards (`.glass-panel` & `.glass-card`) utilizing the 'Outfit' Google Font.
3.  **Wired Global HTTP Client Layer**:
    *   Created [api.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/lib/api.ts) wrapper that intercepts calls, checks `localStorage` for `selected_school_id`, and appends it to headers under `x-school-id` automatically.
4.  **Designed Root Portal Portal Selector Page**:
    *   Developed homepage [page.tsx](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/page.tsx) with a forms layout for signing into specific schools under chosen user roles, and registering new schools.
    *   Includes automatic offline-fallback detection that falls back to demo mode with mock schools and mock users if the API backend is down.
5.  **Designed Layout Template Component**:
    *   Created [DashboardLayout.tsx](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/components/DashboardLayout.tsx) to supply sidebar navigations and headers that adapt automatically to the signed-in role (Admin, Teacher, Student).
6.  **Built Role-Based Dashboards**:
    *   **Admin Console [admin/page.tsx]**(file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/admin/page.tsx): Stat cards (enrollments, classes, billing summary), active user registry table fetched from the database, and user invitation forms.
    *   **Teacher Portal [teacher/page.tsx]**(file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/teacher/page.tsx): Stat counters, classes coursework overview, and assignment distribution dashboard forms.
    *   **Student Portal [student/page.tsx]**(file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/student/page.tsx): GPA metrics, homework coursework planner list, homework submission widgets, and behavioral merit points dashboard.

### Phase 5: Mobile Frontend Initialization
1.  **Created Expo Project Scaffold**:
    *   Created the [package.json (Mobile)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-mobile/package.json) containing React Native 0.74.1, Expo 51, and TypeScript dependencies.

### Phase 6: School-Agnostic Login Implementation
1.  **Configured Tenant Middleware Bypass**:
    *   Updated [TenantMiddleware](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/common/middleware/tenant.middleware.ts) to bypass tenant checks for auth routes matching `/api/auth/*` or `/auth/*`.
2.  **Built Backend Authentication Module (`AuthModule`)**:
    *   Created [AuthService](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/auth/auth.service.ts) to perform global email lookup and sign custom JWT session tokens.
    *   Created [AuthController](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/auth/auth.controller.ts) to expose `/api/auth/login` and `/api/auth/me` endpoints.
    *   Created [AuthModule](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/auth/auth.module.ts) to configure JwtModule parameters, registered inside [AppModule](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/app.module.ts).
3.  **Wired Authentication State Interceptor**:
    *   Modified [api.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/lib/api.ts) to store JWT session tokens, auto-inject the `Authorization: Bearer <token>` header, and clear user session data on `401 Unauthorized` responses.
4.  **Revamped Login UI Form**:
    *   Redesigned [page.tsx](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/page.tsx) replacing manual dropdowns with Email and Password credentials fields. Integrated API-based login with fallback mock matching for offline development.

### Phase 7: Google Classroom Integration
1.  **Database Schema Enhancements**: Updated [schema.sql](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/database/schema.sql) adding Google identifiers and the credentials mapping table.
2.  **Built Backend APIs**: Created [GoogleClassroomService](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/google-classroom/google-classroom.service.ts) and [GoogleClassroomController](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/google-classroom/google-classroom.controller.ts) supporting Google OAuth, roster enrollment syncs, assignment syncs, and grade syncs.
3.  **Wired Next.js Auth Gates**: Added Google SSO button to [page.tsx (Home Selector)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/page.tsx).
4.  **Polished Sync Dashboards**: Designed sleek sync panels in [page.tsx (Teacher)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/teacher/page.tsx) and coursework link badges in [page.tsx (Student)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/student/page.tsx).

### Phase 8: Class Notes Sharing Feature
1.  **Database Migration**: Added the `class_notes` table to [schema.sql](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/database/schema.sql) with appropriate indexes.
2.  **Built Backend APIs**: Created [ClassNotesService](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/class-notes/class-notes.service.ts) and [ClassNotesController](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/class-notes/class-notes.controller.ts) supporting note creation, updates, and class list retrieval. Registered [ClassNotesModule](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/class-notes/class-notes.module.ts) inside [AppModule](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/app.module.ts).
3.  **Expanded Portal Dashboards**: Integrated tab switches and study notes forms/readers inside [page.tsx (Teacher)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/teacher/page.tsx) and [page.tsx (Student)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/student/page.tsx) respectively.

### Phase 9: Session Course Planner & Google Calendar Sync
1.  **Database Migration**: Added the `syllabus_events` table to [schema.sql](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/database/schema.sql) with appropriate indexes.
2.  **Extended Scopes**: Added `https://www.googleapis.com/auth/calendar.events` to Google Classroom credentials consent flow to enable reading/writing classroom calendar events.
3.  **Built Backend APIs**: Created [CalendarService](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/calendar/calendar.service.ts) and [CalendarController](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/calendar/calendar.controller.ts) supporting local syllabus scheduling, Classroom calendar ID fetches, and calendar events queries/inserts. Registered [CalendarModule](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/calendar/calendar.module.ts).
4.  **Created Monthly Calendars**: Added a month grid navigation page under [page.tsx (Teacher Calendar)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/teacher/calendar/page.tsx) and [page.tsx (Student Calendar)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/student/calendar/page.tsx) respectively, allowing syllabus creation and pre-class guides checks.

---

## 📈 Current Development Status

| Module / Component | Status | Source Link | Notes / Description |
| :--- | :---: | :--- | :--- |
| **Local PostgreSQL** | Complete | [docker-compose.yml](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/docker-compose.yml) | Runs DB and mounts schema definitions. |
| **DB Schema Model** | Complete | [schema.sql](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/database/schema.sql) | Scoped multi-tenancy structure is set up. |
| **API DB Module** | Complete | [database.service.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/database/database.service.ts) | Custom pooling query client. |
| **Tenant Middleware** | Complete | [tenant.middleware.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/common/middleware/tenant.middleware.ts) | Scopes requests. Bypasses auth endpoints. |
| **Backend Auth Module**| Complete | `backend/src/auth` | JWT issuance, global email queries, and login/me routes. |
| **Schools Endpoint** | Complete | [schools.controller.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/schools/schools.controller.ts) | Allows school management. |
| **Users Endpoint** | Complete | [users.controller.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/users/users.controller.ts) | School-scoped user operations. |
| **Classes Endpoint** | Complete | [classes.controller.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/classes/classes.controller.ts) | Class listings, teacher workload analysis, and assignments. |
| **Assignments Endpoint**| Complete | [assignments.controller.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/assignments/assignments.controller.ts) | Assignment listings, grading submissions, and Google Classroom sync hooks. |
| **Web UI Glassmorphism**| Complete | [globals.css](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/globals.css) | Custom theme styles. |
| **Web API client** | Complete | [api.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/lib/api.ts) | Manages Bearer JWT and selected tenant school headers. |
| **Portal Gate Page** | Complete | [page.tsx](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/page.tsx) | Credentials-based school-agnostic login portal. |
| **Admin Console UI** | Complete | [page.tsx (Admin)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/admin/page.tsx) | Dynamic database user viewer and creation form. |
| **Teacher Portal UI** | Complete | [page.tsx (Teacher)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/teacher/page.tsx) | Coursework viewer and local state submission. |
| **Student Portal UI** | Complete | [page.tsx (Student)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-web/src/app/student/page.tsx) | Coursework submission, merits viewer. |
| **Google Classroom API**| Complete | [google-classroom.controller.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/google-classroom/google-classroom.controller.ts) | Custom courses, rosters, coursework, and grades sync. |
| **Class Notes Endpoint**| Complete | [class-notes.controller.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/class-notes/class-notes.controller.ts) | Note creation, class sharing, updates, and deletion. |
| **Class Calendar Endpoint**| Complete | [calendar.controller.ts](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/backend/src/calendar/calendar.controller.ts) | Syllabus schedule logs and Google Calendar sync updates. |
| **Mobile Expo Shell** | Complete | [package.json (Mobile)](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/frontend-mobile/package.json) | Workspace base initialized. |

---

## 📝 Guidelines for Updating This Log

When making new changes to this workspace:
1.  **Mark Tasks on Progressions**: After creating modules, controllers, or pages, add a detailed item under **Step-by-Step Development Log**.
2.  **Update Component Status Table**: Toggle any "In Progress" rows to "Complete" and update references to source files.
3.  **Include File Links**: Ensure all new files are linked correctly using standard absolute file URLs formatted for Windows systems (e.g. `[filename](file:///c:/Users/ufuom/OneDrive/Documents/OminiSchools%20App/...)` with forward slashes).
