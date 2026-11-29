# MockMate Pro — Career Section Improvement Report (`Companies` & `Job Roles`)

**Date:** 2026-11-29  
**Module Scope:** Career Section — Companies (`/companies`) & Job Roles (`/job-roles`)  
**Resume Exclusion Status:** **PROTECTED / UNTOUCHED** (`src/app/resume` and `src/lib/services/resumeService.ts` verified unmodified via `git status`)  
**QA Baseline Integrity SHA-256:** `5928434b1582e2d49a3d3d945278dfcab7ccf9bb26476dafe16ef299b89debc9` (Verified INTACT across 260 baseline cases)

---

## 1. Initial Audit & Root Causes

1. **Incomplete Company–Role Data Relationships & Missing Metadata:**
   - 6 of 26 companies (`DoorDash`, `Shopify`, `Spotify`, `CrowdStrike`, `MongoDB`, `Zomato`) had **0** cataloged `JobRole` records in `JOB_ROLES_DATASET` despite listing `popularRoles` in `COMPANIES_DATASET`.
   - **0 of 26** companies had `techStack` or `cultureNotes` populated, causing the existing `techStack` badge rendering and search logic in `companies/page.tsx` and `companyService.ts` to silently evaluate empty arrays.
   - `companyService.getCompanies()` (`length <= 6`) and `jobRoleService.getJobRoles()` (`length <= 7`) only upgraded tiny legacy seeds, preventing incremental catalog updates from hydrating previously cached browser catalogs.
2. **Duplicate & Limited Search, Filtering, and Sorting:**
   - UI components duplicated filtering locally instead of using unified service filters and missed fields (`industry`, `tagline`, `popularRoles` on Companies; `description`, `responsibilities`, `preferredSkills`, `experienceLevel` on Job Roles).
   - Both pages lacked multi-attribute filtering (Region, Size, Company, Experience Level, Required Skill, Bookmarked Only) and Sorting (`Name`/`Title`, `Compensation High–Low / Low–High`, `Hiring Bar`, `Roles Count`, `Prep Duration`, `Questions Count`, `Bookmarked First`).
   - Company logos were never rendered (`COMP-010`: `logoUrl` was ignored in favor of plain first-letter text boxes), and `/companies` displayed 25 ungrouped industry pill buttons while inaccurately claiming `"10 industries"` in header copy.
3. **Disconnected Workflows & Native Accessibility Gaps:**
   - Clicking "Start Mock Interview" in either modal invoked `interviewService.createSession(...)` before routing to `/video-interview?company=...` without passing `sessionId`, creating phantom `in-progress` orphan sessions.
   - There was no bidirectional navigation between `/companies` and `/job-roles`, no persistence of **"Set as Target Company"** / **"Set as Target Role"** into `profileService`, and overlays used plain `div` containers instead of native `<dialog>` with `Esc` and backdrop light-dismiss.
4. **Missing UI States:**
   - Neither page provided loading skeletons, catalog-empty vs. search/filter-empty states with reset controls, or user feedback banners for bookmarks/target preferences.

---

## 2. Architecture, Data & UI Improvements Implemented

### Data & Service Layer
- **[src/data/datasets/companies.ts](file:///e:/Projects/MockMate%20Prototype/src/data/datasets/companies.ts):** Populated authentic `techStack` and `cultureNotes` arrays for all 26 reference companies while preserving all existing identifiers, metadata, and `isSyntheticDemo: true` disclosures.
- **[src/data/datasets/jobRoles.ts](file:///e:/Projects/MockMate%20Prototype/src/data/datasets/jobRoles.ts):** Added 12 complete `JobRole` records (2 each for `DoorDash`, `Shopify`, `Spotify`, `CrowdStrike`, `MongoDB`, `Zomato`), expanding the catalog from 44 to **56 roles** and achieving **26/26 (100%)** company-to-role coverage with zero orphaned `companyId` references.
- **[src/lib/services/companyService.ts](file:///e:/Projects/MockMate%20Prototype/src/lib/services/companyService.ts):**
  - Added seed-merge hydration with user-scoped bookmark isolation (`company_bookmarks_<userId>`) and corrupted-storage fallback recovery.
  - Added `extractCompanyRegion()`, `getRegions()`, `getSizes()`, `setTargetCompany()`, `getTargetCompanies()`, and unified `filterAndSortCompanies()`.
- **[src/lib/services/jobRoleService.ts](file:///e:/Projects/MockMate%20Prototype/src/lib/services/jobRoleService.ts):**
  - Added seed-merge hydration with user-scoped bookmark isolation (`role_bookmarks_<userId>`) and corrupted-storage recovery.
  - Added `parseSalaryRangeLpa()`, `getCompanyNames()`, `getSkillsList()`, `setTargetRole()`, `getTargetRole()`, and unified `filterAndSortRoles()`.

### Shared Career UI Components
- **[src/components/career/CompanyLogo.tsx](file:///e:/Projects/MockMate%20Prototype/src/components/career/CompanyLogo.tsx):** Renders `company.logoUrl` with proper alt attributes and graceful `Building2` SVG icon fallback on missing/broken images (`COMP-010`).
- **[src/components/career/AccessibleCareerDialog.tsx](file:///e:/Projects/MockMate%20Prototype/src/components/career/AccessibleCareerDialog.tsx):** Native `<dialog closedby="any">` modal using `showModal()`, `aria-labelledby`, scroll containment (`overscroll-behavior: contain` in [globals.css](file:///e:/Projects/MockMate%20Prototype/src/app/globals.css)), keyboard `Esc`, and light-dismiss fallback for browsers lacking `closedby`.

### Companies Page ([src/app/companies/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/companies/page.tsx))
- SaaS header with real summary KPIs (Total/Matching Companies, Linked Roles across catalog, Saved Bookmarks, Active Target Company) and reference catalog disclosure.
- Real-time search across Name, Industry, Tagline, Description, Headquarters, Tech Stack, Popular Roles, and Interview Stages.
- Multi-filters (Industry, Hiring Bar, Location/Region, Company Size, Bookmarked Only) + Clear Filters + Sort selector + Cards / Responsive Sortable Comparison Table view switcher.
- Detailed `<dialog>` showing Overview, Tech Stack, Culture Signals, Numbered Hiring Stages (`COMP-002`), Official Careers external link, `"Set as Target Company"` (`profileService`), cataloged linked `JobRole` items linking directly to `/job-roles?company=...&role=...`, and clean Practice / Video Mock / Study Plan launches without phantom session creation.
- Handles `?company=...` query parameter to highlight/open specific companies when navigated from `/job-roles`.

### Job Roles Page ([src/app/job-roles/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/job-roles/page.tsx))
- SaaS header with KPIs (Total/Matching Roles, Employer Coverage & Track Count, Saved Bookmarks, Active Target Role) and bidirectional link to Companies Directory.
- Real-time search across Role Title, Company, Department, Category, Description, Responsibilities, Required/Preferred Skills, and Interview Topics.
- Simultaneous filters (Category quick pills + Company, Experience Level, Difficulty, Required Skill, Bookmarked Only) + Clear Filters + numeric Compensation/Difficulty/Prep/Question-count sorting + Cards / Responsive Sortable Comparison Table view.
- Handles `?company=`, `?role=`, `?category=`, and `?skill=` URL parameters with an active company context bar linking cleanly back to `/companies?company=...`.
- Detailed `<dialog>` with Benchmarks, Responsibilities, Required vs. Preferred Skills, Interview Topics, `"Set as Target Role"` (`profileService`), `"View {Company} Profile →"` navigation, and direct Career Preparation triggers (`/preparation-plans/create`, `/question-generator`, `/practice`, `/video-interview`).

---

## 3. Files Changed

- Modified: [src/data/datasets/companies.ts](file:///e:/Projects/MockMate%20Prototype/src/data/datasets/companies.ts)
- Modified: [src/data/datasets/jobRoles.ts](file:///e:/Projects/MockMate%20Prototype/src/data/datasets/jobRoles.ts)
- Modified: [src/lib/services/companyService.ts](file:///e:/Projects/MockMate%20Prototype/src/lib/services/companyService.ts)
- Modified: [src/lib/services/jobRoleService.ts](file:///e:/Projects/MockMate%20Prototype/src/lib/services/jobRoleService.ts)
- Created: [src/components/career/CompanyLogo.tsx](file:///e:/Projects/MockMate%20Prototype/src/components/career/CompanyLogo.tsx)
- Created: [src/components/career/AccessibleCareerDialog.tsx](file:///e:/Projects/MockMate%20Prototype/src/components/career/AccessibleCareerDialog.tsx)
- Modified: [src/app/globals.css](file:///e:/Projects/MockMate%20Prototype/src/app/globals.css)
- Modified: [src/app/companies/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/companies/page.tsx)
- Modified: [src/app/job-roles/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/job-roles/page.tsx)
- Created Tests: [scripts/test-career-modules.ts](file:///e:/Projects/MockMate%20Prototype/scripts/test-career-modules.ts), [scripts/verify-career-browser.mjs](file:///e:/Projects/MockMate%20Prototype/scripts/verify-career-browser.mjs)

**Resume Protection Verification:** `git status --short -- "src/app/resume" "src/lib/services/resumeService.ts"` returned empty (zero changes).

---

## 4. Test & Verification Results

| Check / Suite | Scope | Exact Outcome | Status |
| :--- | :--- | :--- | :--- |
| `npx.cmd tsx scripts/verify-baseline-integrity.ts` | Immutable `QA_TEST_BASELINE.md` SHA-256 audit | `260` cases intact; SHA-256 unchanged | `PASS` |
| `npx.cmd tsx scripts/test-career-modules.ts` | `CAR-001`..`CAR-008` (26/26 role linkage, search, multi-filters, numeric salary sorting, target preferences, account isolation, corrupt JSON recovery) | `8/8 PASSED` | `PASS` |
| `node scripts/verify-career-browser.mjs` | Live browser (`http://localhost:3001`): Companies grid/table/search/filter/sort/empty/`<dialog>` `Esc`/target company + Company→Roles + Job Roles grid/table/search/filter/sort/empty/Role→Company/Practice launch + 768px/375px responsiveness + `/resume` route intact | `25/25 PASSED` (`0` page errors) | `PASS` |
| `npx.cmd tsx scripts/test-auth-dashboard-audit.ts` | Auth, account isolation & Dashboard stats | `20/20 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-interview-practice-audit.ts` | Practice workflow baseline (`INT-001`..`INT-025`) | `25/25 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-video-interview-audit.ts` | Video Interview (`VID-001`..`10` + `SUP-VID-01`..`22`) | `32/32 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-history-audit.ts` | History audit (`HIST-001`..`10` + `SUP-HIST-01`..`04`) | `14/14 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-analytics-audit.ts` | Analytics (`ANLY-001`..`15` + `SUP-ANLY`) | `19/19 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-evaluation-audit.ts` | Answer Evaluation (`EVAL-001`..`25`) | `25/25 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-plan-module.ts` | Preparation Plans cross-module check | `22 PASSED / 1 FAIL` (pre-existing `Activity score calculated: Score: 0`, unrelated to Career) | `FAIL` |
| `npx.cmd tsx scripts/test-question-generator-audit.ts` | Question Generator cross-module check | `77 PASSED / 6 FAIL` (pre-existing legacy client-key checks `GEM-02..05/09` & `Phase 7.6`, unrelated to Career) | `FAIL` |
| `node scripts/verify-realism.mjs` | Legacy full-app script | `0/2 PASSED` (`AuthGuard` redirects unauthenticated `/dashboard` to `/login`; superseded by authenticated `verify-career-browser.mjs`) | `FAIL` |
| `npx.cmd tsc --noEmit` | Full repo TypeScript check | `0` errors in Career files; pre-existing errors in legacy test scripts & `src/lib/mock-data.ts(202,14)` only | `FAIL` |

---

## 5. Browser Verification Screenshots

- `screenshots/career-companies-01-desktop.png` — Companies directory SaaS header, KPI strip, filters & cards (1440×900)
- `screenshots/career-companies-02-modal.png` — Native `<dialog>` DoorDash profile showing Tech Stack, Culture Signals, Stages, Target Company & Linked Job Roles
- `screenshots/career-integration-01-company-to-roles.png` — Bidirectional navigation to `/job-roles?company=DoorDash` with active company context bar
- `screenshots/career-roles-01-desktop.png` — Job Roles catalog grid, category pills, multi-filters & salary benchmarks
- `screenshots/career-roles-02-modal.png` — Native `<dialog>` Google SDE-1 Role Details showing Target Role, View Company Profile & Prep Workflows
- `screenshots/career-roles-03-mobile.png` — Responsive mobile (375×812) Job Roles layout with zero horizontal overflow

---

## 6. Remaining Issues

- Pre-existing unrelated issues outside Career scope observed during broad regression runs: `test-plan-module.ts` (`Activity score calculated: Score: 0`), `test-question-generator-audit.ts` (legacy client-side key tests `GEM-02..05/09` & `Phase 7.6`), `verify-realism.mjs` unauthenticated `/dashboard` check, and `src/lib/mock-data.ts(202,14)` missing `questionsAnswered`/`skippedQuestionsCount` on mock `AnalyticsSummary`.
- Note on `QA_TEST_BASELINE.md` `COMP-001` wording vs. dataset: `COMPANIES_DATASET` remains focused on the 26 tech companies directory tested across the app (does not inject unverified legacy IT services records), while supporting custom companies dynamically in Practice/Question Generator.
