# MOCKMATE PROTOTYPE — PERMANENT QA TEST CASE BASELINE
**Document ID:** `QA_TEST_BASELINE`  
**Version:** `1.0.0`  
**Status:** `PERMANENT & IMMUTABLE`  
**Governance:** Non-Negotiable Quality Baseline. Modification, renumbering, weakening, or deletion of test cases is strictly prohibited without explicit project-owner authorization.

---

## TABLE OF CONTENTS
1. [Authentication (`AUTH-001` - `AUTH-015`)](#1-authentication)
2. [Dashboard (`DASH-001` - `DASH-015`)](#2-dashboard)
3. [Profile (`PROF-001` - `PROF-010`)](#3-profile)
4. [Companies (`COMP-001` - `COMP-010`)](#4-companies)
5. [Job Roles (`ROLE-001` - `ROLE-010`)](#5-job-roles)
6. [AI Question Generator (`QGEN-001` - `QGEN-020`)](#6-ai-question-generator)
7. [Preparation Plans (`PLAN-001` - `PLAN-020`)](#7-preparation-plans)
8. [Interview Practice (`INT-001` - `INT-025`)](#8-interview-practice)
9. [AI Video Interview (`VID-001` - `VID-010`)](#9-ai-video-interview)
10. [Answer Evaluation (`EVAL-001` - `EVAL-025`)](#10-answer-evaluation)
11. [Interview History (`HIST-001` - `HIST-010`)](#11-interview-history)
12. [Analytics (`ANLY-001` - `ANLY-015`)](#12-analytics)
13. [Resume Management (`RES-001` - `RES-010`)](#13-resume-management)
14. [Notifications (`NOTIF-001` - `NOTIF-010`)](#14-notifications)
15. [Settings (`SET-001` - `SET-010`)](#15-settings)
16. [Cross-Module Integration (`XMOD-001` - `XMOD-015`)](#16-cross-module-integration)
17. [Data Persistence and Account Isolation (`DATA-001` - `DATA-015`)](#17-data-persistence-and-account-isolation)
18. [Security and Validation (`SEC-001` - `SEC-015`)](#18-security-and-validation)

---

## 1. AUTHENTICATION

### AUTH-001
- **Test ID:** AUTH-001
- **Module:** Authentication
- **Test condition:** Registration form validation rejects empty fields.
- **Preconditions:** User is on `/register` page and unauthenticated.
- **Test steps:**
  1. Open registration page.
  2. Leave Name, Email, Password, and College blank.
  3. Click "Create Account" button.
- **Test input:** `{ name: "", email: "", password: "", college: "" }`
- **Expected result:** Form submission is blocked; field-specific validation error messages appear for Name, Email, Password, and College.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-002
- **Test ID:** AUTH-002
- **Module:** Authentication
- **Test condition:** Registration rejects invalid email syntax.
- **Preconditions:** User is on `/register` page.
- **Test steps:**
  1. Fill Name with "Valid Candidate", Password with "Secure123!", College with "NIT Surathkal".
  2. Fill Email with "not-an-email".
  3. Submit form.
- **Test input:** `{ email: "not-an-email" }`
- **Expected result:** Form submission is blocked; specific error "Please enter a valid email address" is displayed below Email field.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-003
- **Test ID:** AUTH-003
- **Module:** Authentication
- **Test condition:** Registration rejects password shorter than 6 characters.
- **Preconditions:** User is on `/register` page.
- **Test steps:**
  1. Fill all valid fields with password set to "123".
  2. Fill confirm password with "123".
  3. Submit form.
- **Test input:** `{ password: "123", confirmPassword: "123" }`
- **Expected result:** Registration blocked; error "Password must be at least 6 characters" is displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-004
- **Test ID:** AUTH-004
- **Module:** Authentication
- **Test condition:** Registration rejects mismatched password confirmation.
- **Preconditions:** User is on `/register` page.
- **Test steps:**
  1. Fill Password with "Password123!".
  2. Fill Confirm Password with "DifferentPassword456!".
  3. Submit form.
- **Test input:** `{ password: "Password123!", confirmPassword: "DifferentPassword456!" }`
- **Expected result:** Registration blocked; error "Passwords do not match" is displayed below Confirm Password field.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-005
- **Test ID:** AUTH-005
- **Module:** Authentication
- **Test condition:** Valid registration creates new isolated account and logs user in.
- **Preconditions:** User is on `/register` page; email has never been registered.
- **Test steps:**
  1. Fill valid name, unique email, password, and college.
  2. Click "Create Account".
- **Test input:** `{ name: "Alice Test", email: "alice_unique@test.edu", password: "Password123!", college: "IIT Bombay" }`
- **Expected result:** Account created, stored in user registry, session authenticated, and user redirected to `/dashboard` or `/onboarding`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-006
- **Test ID:** AUTH-006
- **Module:** Authentication
- **Test condition:** Duplicate email registration is rejected with clear error.
- **Preconditions:** User with email `alice_unique@test.edu` already exists.
- **Test steps:**
  1. Fill registration form with the existing email `alice_unique@test.edu`.
  2. Click "Create Account".
- **Test input:** `{ email: "alice_unique@test.edu" }`
- **Expected result:** Registration rejected; error "An account with this email already exists" is displayed; existing user data is untouched.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-007
- **Test ID:** AUTH-007
- **Module:** Authentication
- **Test condition:** Password is never stored in plaintext in the registry.
- **Preconditions:** An account is registered with known password.
- **Test steps:**
  1. Register user with password "SecretPassword123!".
  2. Inspect the stored user registry in storage.
- **Test input:** Password string "SecretPassword123!"
- **Expected result:** Registry stores `passwordHash` derived with salt; property `password` is undefined or absent; plaintext string never appears in storage.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-008
- **Test ID:** AUTH-008
- **Module:** Authentication
- **Test condition:** Login with incorrect password returns clear rejection.
- **Preconditions:** User `alice@test.edu` is registered.
- **Test steps:**
  1. Navigate to `/login`.
  2. Enter registered email and wrong password "WrongPassword999!".
  3. Click "Sign In".
- **Test input:** `{ email: "alice@test.edu", password: "WrongPassword999!" }`
- **Expected result:** Login fails; session is not created; error message "Incorrect password" is displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-009
- **Test ID:** AUTH-009
- **Module:** Authentication
- **Test condition:** Login with unregistered email returns clear rejection.
- **Preconditions:** Email `nonexistent@test.edu` does not exist in registry.
- **Test steps:**
  1. Navigate to `/login`.
  2. Enter `nonexistent@test.edu` and any password.
  3. Click "Sign In".
- **Test input:** `{ email: "nonexistent@test.edu", password: "AnyPassword123!" }`
- **Expected result:** Login fails; error "No account found with this email" is displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-010
- **Test ID:** AUTH-010
- **Module:** Authentication
- **Test condition:** Login with valid credentials creates active authenticated session.
- **Preconditions:** User `alice@test.edu` exists with password "Password123!".
- **Test steps:**
  1. Enter valid email and password on `/login`.
  2. Click "Sign In".
- **Test input:** `{ email: "alice@test.edu", password: "Password123!" }`
- **Expected result:** Login succeeds; `auth_current_user` is set in storage; user is redirected to `/dashboard`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-011
- **Test ID:** AUTH-011
- **Module:** Authentication
- **Test condition:** 1-Click Demo Login logs in as default evaluator user with populated seed data.
- **Preconditions:** User is on `/login` page.
- **Test steps:**
  1. Click "1-Click Demo Login" button.
- **Test input:** Click action
- **Expected result:** User authenticated as "Arjun Sharma" (`user_demo_01`); default seed plans, sessions, and profile are accessible; redirects to `/dashboard`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### AUTH-012
- **Test ID:** AUTH-012
- **Module:** Authentication
- **Test condition:** Logout terminates active session and redirects to login.
- **Preconditions:** User is authenticated on `/dashboard`.
- **Test steps:**
  1. Click User Menu in sidebar / header.
  2. Click "Sign Out".
- **Test input:** Click Sign Out
- **Expected result:** `auth_current_user` is removed; `isAuthenticated()` returns false; browser is redirected to `/login`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-013
- **Test ID:** AUTH-013
- **Module:** Authentication
- **Test condition:** Unauthenticated access to protected routes redirects to `/login`.
- **Preconditions:** Storage contains no active user session (`auth_current_user` is null).
- **Test steps:**
  1. Directly navigate to `/dashboard`, `/practice`, `/preparation-plans`, `/history`, or `/analytics`.
- **Test input:** Direct URL navigation
- **Expected result:** Application redirects unauthenticated user to `/login` with clean query or direct redirect; no private data rendered.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### AUTH-014
- **Test ID:** AUTH-014
- **Module:** Authentication
- **Test condition:** Active session persists across browser page reloads.
- **Preconditions:** User is logged in on `/dashboard`.
- **Test steps:**
  1. Refresh the browser page (`F5` or `Ctrl+R`).
- **Test input:** Page reload
- **Expected result:** User remains authenticated; session state is read from `localStorage`; dashboard remains rendered without redirecting to `/login`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### AUTH-015
- **Test ID:** AUTH-015
- **Module:** Authentication
- **Test condition:** Password reset / update updates stored hash and validates old credentials.
- **Preconditions:** User is logged in.
- **Test steps:**
  1. Change password in profile/security settings.
  2. Verify new password works and old password fails on next login.
- **Test input:** `{ oldPassword: "Password123!", newPassword: "NewPassword456!" }`
- **Expected result:** Stored password hash updated; old password rejected; new password authenticates successfully.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 2. DASHBOARD

### DASH-001
- **Test ID:** DASH-001
- **Module:** Dashboard
- **Test condition:** Fresh registered user dashboard displays exact 0 metrics (no phantom data).
- **Preconditions:** Newly registered user with 0 completed sessions and 0 plans.
- **Test steps:**
  1. Log in as fresh user.
  2. Navigate to `/dashboard`.
  3. Inspect top KPI cards: Completed Interviews, Total Questions Practiced, Average Score.
- **Test input:** New user session
- **Expected result:** Completed Interviews = `0`; Total Questions Practiced = `0`; Overall Average Score = `0%`; no seed data from other users shown.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DASH-002
- **Test ID:** DASH-002
- **Module:** Dashboard
- **Test condition:** Fresh user weekly performance trend chart displays 7 days of 0% scores.
- **Preconditions:** Fresh user with 0 completed interviews.
- **Test steps:**
  1. Inspect the "Weekly Performance Trend" chart on `/dashboard`.
- **Test input:** Fresh user account
- **Expected result:** Chart displays 7 chronological days; every day has score `0`; empty state indicator or flat baseline rendered cleanly.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DASH-003
- **Test ID:** DASH-003
- **Module:** Dashboard
- **Test condition:** Single completed interview updates KPI cards with exact values.
- **Preconditions:** User completes 1 interview (Google SDE-1, 2 questions answered, score 82%).
- **Test steps:**
  1. Complete interview and navigate to `/dashboard`.
  2. Inspect KPI cards.
- **Test input:** 1 completed session: `{ questionsCount: 2, score: 82 }`
- **Expected result:** Completed Interviews = `1`; Total Questions Practiced = `2`; Overall Average Score = `82%`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DASH-004
- **Test ID:** DASH-004
- **Module:** Dashboard
- **Test condition:** Multiple completed interviews compute correct unweighted arithmetic mean.
- **Preconditions:** User has 3 completed interviews with scores 70%, 80%, and 90%.
- **Test steps:**
  1. Inspect Average Score card on `/dashboard`.
- **Test input:** Completed sessions with scores `[70, 80, 90]`
- **Expected result:** Overall Average Score displays `80%` (arithmetic mean: (70+80+90)/3 = 80).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DASH-005
- **Test ID:** DASH-005
- **Module:** Dashboard
- **Test condition:** Genuine 0% interview score is included in count and average calculation.
- **Preconditions:** User has 1 completed interview where candidate scored 0%.
- **Test steps:**
  1. Inspect KPI metrics on `/dashboard`.
- **Test input:** 1 completed session with score `0`
- **Expected result:** Completed Interviews = `1`; Average Score = `0%` (not NaN, not omitted, not N/A).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DASH-006
- **Test ID:** DASH-006
- **Module:** Dashboard
- **Test condition:** In-progress and abandoned sessions are excluded from completed interview metrics.
- **Preconditions:** User has 1 completed session (80%), 1 in-progress session, and 1 abandoned session.
- **Test steps:**
  1. Inspect `/dashboard` statistics.
- **Test input:** 3 sessions: `[completed(80), in-progress, abandoned]`
- **Expected result:** Completed Interviews = `1`; Average Score = `80%`; in-progress and abandoned sessions do not distort completed count or score.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DASH-007
- **Test ID:** DASH-007
- **Module:** Dashboard
- **Test condition:** Multiple interviews on the same day average together for that day's trend point.
- **Preconditions:** User completes 2 interviews on today's date with scores 60% and 80%.
- **Test steps:**
  1. Inspect the trend point for today on the Weekly Performance chart.
- **Test input:** Two same-day sessions: `60%` and `80%`
- **Expected result:** Today's trend data point displays `70%` ((60+80)/2).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DASH-008
- **Test ID:** DASH-008
- **Module:** Dashboard
- **Test condition:** Target company and role badge accurately reflect candidate profile.
- **Preconditions:** User profile has target company "Amazon" and role "SDE-2".
- **Test steps:**
  1. Navigate to `/dashboard`.
  2. Inspect candidate welcome header / target banner.
- **Test input:** Profile `{ targetCompany: "Amazon", targetRole: "SDE-2" }`
- **Expected result:** Banner displays "Targeting Amazon · SDE-2" with matching company icon.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DASH-009
- **Test ID:** DASH-009
- **Module:** Dashboard
- **Test condition:** Active preparation plan card displays exact current day and progress percentage.
- **Preconditions:** User has an active 15-day plan with 3 of 15 activities completed (20%).
- **Test steps:**
  1. Inspect "Active Preparation Roadmap" widget on `/dashboard`.
- **Test input:** Plan `{ totalDays: 15, completedActivities: 3 }`
- **Expected result:** Widget shows "20% Completed", displays current active day, and "Resume Plan" button linking to `/preparation-plans/[id]`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DASH-010
- **Test ID:** DASH-010
- **Module:** Dashboard
- **Test condition:** Recent activity table lists completed interviews in reverse chronological order.
- **Preconditions:** User has 3 completed interviews created at T1, T2, T3 (T3 most recent).
- **Test steps:**
  1. Inspect "Recent Interview Activity" list on `/dashboard`.
- **Test input:** 3 sessions with distinct timestamps
- **Expected result:** Sessions listed with T3 first, then T2, then T1; each shows company, role, track, date, score badge, and "View Details" action.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DASH-011
- **Test ID:** DASH-011
- **Module:** Dashboard
- **Test condition:** Empty recent activity state provides direct CTA to start practice.
- **Preconditions:** Fresh user with 0 interview sessions.
- **Test steps:**
  1. Inspect Recent Activity section on `/dashboard`.
- **Test input:** 0 sessions
- **Expected result:** Clean empty state illustration rendered; text "No interview sessions yet"; CTA button "Start First Practice" links to `/practice`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### DASH-012
- **Test ID:** DASH-012
- **Module:** Dashboard
- **Test condition:** Dashboard readiness score calculation reflects multi-factor formula.
- **Preconditions:** User has completed interviews and answered questions.
- **Test steps:**
  1. Inspect "Interview Readiness" gauge/card on `/dashboard`.
- **Test input:** User analytics summary
- **Expected result:** Readiness score between 0% and 100% computed from weighted combination of average score, question count, and plan completion; never displays undefined or NaN.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DASH-013
- **Test ID:** DASH-013
- **Module:** Dashboard
- **Test condition:** Quick actions navigate to correct target modules.
- **Preconditions:** User is on `/dashboard`.
- **Test steps:**
  1. Click "AI Practice Session" -> verify `/practice`.
  2. Click "Question Generator" -> verify `/question-generator`.
  3. Click "Preparation Roadmap" -> verify `/preparation-plans`.
- **Test input:** User clicks on quick action cards
- **Expected result:** Each card routes to its corresponding functional page without 404 or page error.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DASH-014
- **Test ID:** DASH-014
- **Module:** Dashboard
- **Test condition:** Dashboard is fully responsive across mobile, tablet, and desktop viewports.
- **Preconditions:** User is on `/dashboard`.
- **Test steps:**
  1. Test viewport 1440x900 (desktop): verify 4-column KPI grid and sidebar.
  2. Test viewport 768x1024 (tablet): verify 2-column KPI grid and collapsible nav.
  3. Test viewport 375x812 (mobile): verify single-column layout with no horizontal overflow.
- **Test input:** Viewports: 1440px, 768px, 375px
- **Expected result:** Layout adapts cleanly at all breakpoints without horizontal scrollbar or clipped text.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DASH-015
- **Test ID:** DASH-015
- **Module:** Dashboard
- **Test condition:** In-progress practice session alert banner appears on dashboard when session is active.
- **Preconditions:** User has an active uncompleted session with status `in-progress`.
- **Test steps:**
  1. Navigate to `/dashboard` while a practice session is active.
- **Test input:** Active session in storage
- **Expected result:** Prominent banner appears: "You have an interview in progress"; includes "Resume Session" button linking to `/practice?session=[id]`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

---

## 3. PROFILE

### PROF-001
- **Test ID:** PROF-001
- **Module:** Profile
- **Test condition:** User profile displays current user data accurately.
- **Preconditions:** Authenticated user is on `/profile`.
- **Test steps:**
  1. Load profile page.
  2. Verify Name, Email, College, Education, Branch, and Target Company/Role match user record.
- **Test input:** Current user object
- **Expected result:** All profile fields are populated with accurate user values.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PROF-002
- **Test ID:** PROF-002
- **Module:** Profile
- **Test condition:** Profile update persists changes to storage.
- **Preconditions:** User is on `/profile`.
- **Test steps:**
  1. Change Target Company to "Microsoft" and Target Role to "Frontend Engineer".
  2. Click "Save Profile".
  3. Reload page.
- **Test input:** `{ targetCompany: "Microsoft", targetRole: "Frontend Engineer" }`
- **Expected result:** Saved changes persist in storage; reloaded profile displays Microsoft and Frontend Engineer.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PROF-003
- **Test ID:** PROF-003
- **Module:** Profile
- **Test condition:** Technical skills tag list supports adding new skills.
- **Preconditions:** User is on `/profile`.
- **Test steps:**
  1. Type "Docker" in skill input and press Enter.
  2. Save profile.
- **Test input:** Skill string "Docker"
- **Expected result:** "Docker" tag added to user skills array; persisted to storage; rendered with remove badge.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### PROF-004
- **Test ID:** PROF-004
- **Module:** Profile
- **Test condition:** Technical skills tag list supports removing skills.
- **Preconditions:** User has "Docker" in skills list.
- **Test steps:**
  1. Click "x" button on "Docker" skill badge.
  2. Save profile.
- **Test input:** Remove action on "Docker"
- **Expected result:** "Docker" removed from user skills array; change persisted to storage.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### PROF-005
- **Test ID:** PROF-005
- **Module:** Profile
- **Test condition:** Profile completion score dynamically updates based on filled fields.
- **Preconditions:** User is on `/profile`.
- **Test steps:**
  1. Inspect profile completion percentage gauge.
  2. Fill optional fields (GitHub, LinkedIn, Resume upload).
- **Test input:** Adding optional profile fields
- **Expected result:** Profile completion percentage recalculates accurately and reaches up to 100%.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### PROF-006
- **Test ID:** PROF-006
- **Module:** Profile
- **Test condition:** Profile data is completely isolated between users.
- **Preconditions:** User A edits profile; User B logs in.
- **Test steps:**
  1. User A sets Target Company = "Google".
  2. User B logs in and navigates to `/profile`.
- **Test input:** Cross-user profile inspection
- **Expected result:** User B sees only their own target company; User A's data is never displayed or leaked.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PROF-007
- **Test ID:** PROF-007
- **Module:** Profile
- **Test condition:** Social / portfolio links validate URL formats.
- **Preconditions:** User is on `/profile`.
- **Test steps:**
  1. Enter "not-a-url" into GitHub URL field.
  2. Click Save.
- **Test input:** `{ githubUrl: "not-a-url" }`
- **Expected result:** Validation warning displayed: "Please enter a valid URL (e.g. https://github.com/username)".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### PROF-008
- **Test ID:** PROF-008
- **Module:** Profile
- **Test condition:** Experience level selection updates default interview difficulty recommendation.
- **Preconditions:** User edits experience level.
- **Test steps:**
  1. Set Experience Level = "Senior / Lead (5+ years)".
  2. Navigate to `/practice`.
- **Test input:** Experience level = "Senior"
- **Expected result:** Practice configuration defaults to "hard" difficulty and senior-level question templates.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### PROF-009
- **Test ID:** PROF-009
- **Module:** Profile
- **Test condition:** Profile photo avatar fallback displays initials cleanly.
- **Preconditions:** User has no uploaded avatar image.
- **Test steps:**
  1. Inspect user avatar in profile and sidebar header.
- **Test input:** User name "Alice Engineer"
- **Expected result:** Circular avatar displays initials "AE" on an emerald background; no broken image icon.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### PROF-010
- **Test ID:** PROF-010
- **Module:** Profile
- **Test condition:** Reset profile restores demo user to original seed defaults.
- **Preconditions:** Demo user modified profile.
- **Test steps:**
  1. Trigger `profileService.resetToDefault()`.
- **Test input:** Reset trigger
- **Expected result:** Target company restored to "Google", role to "Software Engineer", skills to default seed skills.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 4. COMPANIES

### COMP-001
- **Test ID:** COMP-001
- **Module:** Companies
- **Test condition:** Supported company list includes major tech enterprises and service firms.
- **Preconditions:** Navigate to company directory / selection.
- **Test steps:**
  1. Inspect company list.
- **Test input:** Company directory lookup
- **Expected result:** Directory includes Google, Amazon, Microsoft, Meta, Apple, Netflix, TCS, Infosys, Wipro, and Accenture.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### COMP-002
- **Test ID:** COMP-002
- **Module:** Companies
- **Test condition:** Company cards display correct hiring tracks and round structure.
- **Preconditions:** Select company "Google".
- **Test steps:**
  1. View Google company details.
- **Test input:** Company ID: "google"
- **Expected result:** Displays round structure: Technical Phone Screen, Coding Round 1 & 2, System Design / Architecture, and Googliness & Leadership.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### COMP-003
- **Test ID:** COMP-003
- **Module:** Companies
- **Test condition:** Company selection dynamically updates available job roles.
- **Preconditions:** User changes company in a dropdown selector.
- **Test steps:**
  1. Select "Google" -> inspect roles (e.g. SDE-1, SDE-2, ML Engineer).
  2. Select "TCS" -> inspect roles (e.g. Systems Engineer, Ninja, Digital, Prime).
- **Test input:** Company changes
- **Expected result:** Role dropdown updates dynamically to match the selected company's specific hierarchy.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### COMP-004
- **Test ID:** COMP-004
- **Module:** Companies
- **Test condition:** Company filter in question bank accurately isolates questions for that company.
- **Preconditions:** Question bank has questions tagged with multiple companies.
- **Test steps:**
  1. Filter questions by "Amazon".
- **Test input:** Filter: `{ company: "Amazon" }`
- **Expected result:** Only Amazon-relevant or Amazon-tagged questions returned; Leadership Principles questions included.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### COMP-005
- **Test ID:** COMP-005
- **Module:** Companies
- **Test condition:** Company culture and preparation guide renders valid markdown/formatting.
- **Preconditions:** User opens company prep guide for "Amazon".
- **Test steps:**
  1. Inspect Leadership Principles and interview tips.
- **Test input:** Amazon prep guide
- **Expected result:** All 16 Leadership Principles listed with STAR method advice; no unrendered raw markdown tags.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### COMP-006
- **Test ID:** COMP-006
- **Module:** Companies
- **Test condition:** Search bar in company list filters companies by name in real-time.
- **Preconditions:** Company list view open.
- **Test steps:**
  1. Type "micro" in company search input.
- **Test input:** Query: "micro"
- **Expected result:** Only "Microsoft" is displayed; others filtered out; instant filter response.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### COMP-007
- **Test ID:** COMP-007
- **Module:** Companies
- **Test condition:** Setting target company from company card updates user target preference.
- **Preconditions:** User clicks "Set as Target Company" on Amazon card.
- **Test steps:**
  1. Click "Set as Target Company".
  2. Verify dashboard banner.
- **Test input:** Company selection action
- **Expected result:** Target company updated to Amazon; dashboard banner reflects new target.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### COMP-008
- **Test ID:** COMP-008
- **Module:** Companies
- **Test condition:** Company mock interview track pre-configures practice session.
- **Preconditions:** User clicks "Start Google Mock Interview".
- **Test steps:**
  1. Click mock interview button from company page.
- **Test input:** Direct mock trigger
- **Expected result:** Routes to `/practice` with company preselected as Google and track set to "Company Mock".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### COMP-009
- **Test ID:** COMP-009
- **Module:** Companies
- **Test condition:** Custom company input allowed with graceful fallback to industry-standard questions.
- **Preconditions:** User inputs custom/startup company "Acme Corp".
- **Test steps:**
  1. Enter "Acme Corp" in practice configuration.
  2. Generate questions.
- **Test input:** Custom company: "Acme Corp"
- **Expected result:** Practice session created successfully; questions tailored to selected role using standard industry competencies.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### COMP-010
- **Test ID:** COMP-010
- **Module:** Companies
- **Test condition:** Company logo images render with proper alt text and fallback icon.
- **Preconditions:** Inspect company cards.
- **Test steps:**
  1. Verify company avatars/logos.
- **Test input:** Image render check
- **Expected result:** Clear logo rendered; if image fails to load, styled building/company SVG fallback appears without broken image frame.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 5. JOB ROLES

### ROLE-001
- **Test ID:** ROLE-001
- **Module:** Job Roles
- **Test condition:** Supported roles include SDE, Frontend, Backend, Fullstack, DevOps, and Data Science.
- **Preconditions:** Inspect role catalog.
- **Test steps:**
  1. View available job roles.
- **Test input:** Catalog lookup
- **Expected result:** Core engineering, data, and design roles available with difficulty tiers.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### ROLE-002
- **Test ID:** ROLE-002
- **Module:** Job Roles
- **Test condition:** Role selection updates required competencies and skill tags.
- **Preconditions:** Switch role from "Frontend Engineer" to "Backend Engineer".
- **Test steps:**
  1. Select "Backend Engineer".
  2. Inspect suggested focus topics.
- **Test input:** Role selection: "Backend Engineer"
- **Expected result:** Focus skills update to include APIs, Database Indexing, Caching, Concurrency, and System Design.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### ROLE-003
- **Test ID:** ROLE-003
- **Module:** Job Roles
- **Test condition:** Role seniority levels adjust interview duration and question complexity.
- **Preconditions:** Select SDE-1 (Junior) vs SDE-3 (Principal).
- **Test steps:**
  1. Compare default question sets between SDE-1 and SDE-3.
- **Test input:** Seniority comparison
- **Expected result:** SDE-1 focuses on core data structures and syntax; SDE-3 focuses on large-scale distributed systems and tradeoff analysis.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ROLE-004
- **Test ID:** ROLE-004
- **Module:** Job Roles
- **Test condition:** Role search filter quickly locates specific role titles.
- **Preconditions:** Role dropdown open.
- **Test steps:**
  1. Type "devops" in search.
- **Test input:** Query: "devops"
- **Expected result:** "DevOps / Site Reliability Engineer" displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ROLE-005
- **Test ID:** ROLE-005
- **Module:** Job Roles
- **Test condition:** Role roadmap highlights essential skills and milestone checklist.
- **Preconditions:** User opens role roadmap for "Frontend Engineer".
- **Test steps:**
  1. Inspect role guide.
- **Test input:** Frontend roadmap
- **Expected result:** Displays checklist: HTML/CSS semantics, JavaScript Event Loop, React/Frameworks, Performance CWV, and Web Security.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ROLE-006
- **Test ID:** ROLE-006
- **Module:** Job Roles
- **Test condition:** Role change in practice configuration resets incompatible focus topics.
- **Preconditions:** Focus topic "CSS Flexbox" is selected for Frontend role.
- **Test steps:**
  1. Switch role to "Machine Learning Engineer".
- **Test input:** Role switch
- **Expected result:** Focus topic resets or updates to ML topics (e.g. PyTorch, Gradient Descent); no stale CSS topics remain selected.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ROLE-007
- **Test ID:** ROLE-007
- **Module:** Job Roles
- **Test condition:** Role salary and industry benchmark card renders valid currency/data.
- **Preconditions:** View role details.
- **Test steps:**
  1. Inspect compensation and hiring outlook.
- **Test input:** Role data lookup
- **Expected result:** Realistic benchmark data formatted cleanly; no broken template tags or NaN values.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P3

### ROLE-008
- **Test ID:** ROLE-008
- **Module:** Job Roles
- **Test condition:** Custom role input supported with fallback to software engineering fundamentals.
- **Preconditions:** User inputs custom role "Quantum Software Engineer".
- **Test steps:**
  1. Submit custom role in practice setup.
- **Test input:** Custom role: "Quantum Software Engineer"
- **Expected result:** System accepts custom role and synthesizes relevant technical questions.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ROLE-009
- **Test ID:** ROLE-009
- **Module:** Job Roles
- **Test condition:** Role card displays typical interview stages and format.
- **Preconditions:** Inspect role card.
- **Test steps:**
  1. Verify interview stage badges (OA, Technical Round, System Design, HR).
- **Test input:** Stage inspection
- **Expected result:** Stages render clearly with estimated durations.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ROLE-010
- **Test ID:** ROLE-010
- **Module:** Job Roles
- **Test condition:** Target role badge appears consistently in app header and sidebar.
- **Preconditions:** Target role set to "Fullstack Engineer".
- **Test steps:**
  1. Navigate across pages.
- **Test input:** Navigation
- **Expected result:** User badge shows "Fullstack Engineer" across all screens.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 6. AI QUESTION GENERATOR

### QGEN-001
- **Test ID:** QGEN-001
- **Module:** AI Question Generator
- **Test condition:** Generation form validates all mandatory fields.
- **Preconditions:** User is on `/question-generator`.
- **Test steps:**
  1. Leave Company, Role, and Topic empty.
  2. Click "Generate Questions".
- **Test input:** Empty form input
- **Expected result:** Validation error triggers; submission blocked; required fields highlighted.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-002
- **Test ID:** QGEN-002
- **Module:** AI Question Generator
- **Test condition:** Question count is constrained between 1 and 10.
- **Preconditions:** User enters count `< 1` or `> 10`.
- **Test steps:**
  1. Enter count = 0 or count = 15.
  2. Attempt generation.
- **Test input:** `{ count: 0 }` and `{ count: 15 }`
- **Expected result:** Form enforces bounds (clamps to 1-10 or displays validation error); generation rejects out-of-bound counts.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-003
- **Test ID:** QGEN-003
- **Module:** AI Question Generator
- **Test condition:** Curated Demo Mode operates offline and returns valid structured questions.
- **Preconditions:** No Gemini API key configured (Curated Demo Mode active).
- **Test steps:**
  1. Select Google, SDE-1, Technical, Algorithms, 3 questions.
  2. Click "Generate Questions".
- **Test input:** `{ company: "Google", jobRole: "SDE-1", count: 3, mode: "demo" }`
- **Expected result:** Returns exactly 3 contextual, high-quality questions; each has ID, text, category, difficulty, expected answer, and tags; `isDemoMode: true`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-004
- **Test ID:** QGEN-004
- **Module:** AI Question Generator
- **Test condition:** Generated questions reject duplicate or trivial prompts.
- **Preconditions:** Question engine generates batch.
- **Test steps:**
  1. Verify question prompt text lengths and uniqueness in batch.
- **Test input:** Batch of generated questions
- **Expected result:** Every question text is at least 15 characters long; no duplicate questions exist in the returned list.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-005
- **Test ID:** QGEN-005
- **Module:** AI Question Generator
- **Test condition:** API key validation endpoint validates real key against Google ModelService.
- **Preconditions:** Call `POST /api/gemini/validate`.
- **Test steps:**
  1. Send mock invalid key `AQ.mockInvalidKey1234567890123456789012345`.
- **Test input:** `{ apiKey: "AQ.mockInvalidKey..." }`
- **Expected result:** Returns `{ valid: false, errorType: "invalid_key", message: "..." }`; never exposes key in logs or response URL.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-006
- **Test ID:** QGEN-006
- **Module:** AI Question Generator
- **Test condition:** API key containing `...` is rejected with Google AI Studio copy hint.
- **Preconditions:** Call validation endpoint.
- **Test steps:**
  1. Send key string ending in `...` (e.g. `AQ.Ab8RN6KQI9vF...`).
- **Test input:** `{ apiKey: "AQ.Ab8RN6KQI9vF..." }`
- **Expected result:** Validation rejects key with message indicating key is truncated and instructing user to copy full string from Google AI Studio.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-007
- **Test ID:** QGEN-007
- **Module:** AI Question Generator
- **Test condition:** API key shorter than 25 characters is rejected as truncated.
- **Preconditions:** Call validation endpoint.
- **Test steps:**
  1. Send short key string `AQ.Ab8RN6KQI9vF`.
- **Test input:** `{ apiKey: "AQ.Ab8RN6KQI9vF" }`
- **Expected result:** Validation rejects key with truncation warning (`errorType: "invalid_key"`).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-008
- **Test ID:** QGEN-008
- **Module:** AI Question Generator
- **Test condition:** Gemini quota exhaustion (429) returns friendly quota message.
- **Preconditions:** Trigger error classifier with HTTP status 429.
- **Test steps:**
  1. Call `classifyGeminiResponse(429, ...)`.
- **Test input:** HTTP 429 response
- **Expected result:** `errorType` is `"quota_exceeded"`; message clearly informs user that Gemini quota has been reached without exposing internal stack trace.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-009
- **Test ID:** QGEN-009
- **Module:** AI Question Generator
- **Test condition:** Network failure returns connection error message.
- **Preconditions:** Trigger error classifier with network abort / fetch failure.
- **Test steps:**
  1. Call `classifyGeminiResponse(503, null, new Error("Failed to fetch"))`.
- **Test input:** Fetch error
- **Expected result:** `errorType` is `"network_error"`; message advises checking internet connection; status code is 503.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-010
- **Test ID:** QGEN-010
- **Module:** AI Question Generator
- **Test condition:** Unsupported model (404) returns clear model error.
- **Preconditions:** Trigger error classifier with 404 model not found.
- **Test steps:**
  1. Call `classifyGeminiResponse(404, ...)`.
- **Test input:** HTTP 404 response
- **Expected result:** `errorType` is `"model_error"`; message indicates requested model is unavailable.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### QGEN-011
- **Test ID:** QGEN-011
- **Module:** AI Question Generator
- **Test condition:** Malformed JSON from LLM falls back to curated questions safely.
- **Preconditions:** Gemini endpoint returns non-JSON or garbled string.
- **Test steps:**
  1. Pass garbled string to response parser.
- **Test input:** Raw response: `This is not json { [ ...`
- **Expected result:** Parser catches syntax error gracefully; falls back to curated questions engine; no application crash or unhandled promise rejection.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-012
- **Test ID:** QGEN-012
- **Module:** AI Question Generator
- **Test condition:** Save Question saves question to user's question bank.
- **Preconditions:** Questions generated on page.
- **Test steps:**
  1. Click "Save to Bank" on a question card.
  2. Inspect user question bank in storage.
- **Test input:** Click Save action
- **Expected result:** Question added to `user_question_bank_${userId}`; button state changes to "Saved" with checkmark icon.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### QGEN-013
- **Test ID:** QGEN-013
- **Module:** AI Question Generator
- **Test condition:** Duplicate save to question bank is prevented.
- **Preconditions:** Question already exists in user bank.
- **Test steps:**
  1. Click "Save to Bank" on the same question again.
- **Test input:** Second save action
- **Expected result:** Bank count remains unchanged; no duplicate entries created; notification indicates question is already saved.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### QGEN-014
- **Test ID:** QGEN-014
- **Module:** AI Question Generator
- **Test condition:** Question card reveals expected answer and key concepts on expand.
- **Preconditions:** Generated question cards rendered.
- **Test steps:**
  1. Click "Show Expected Answer / Solution Approach".
- **Test input:** Click expand
- **Expected result:** Card expands smoothly to reveal structured expected answer, key discussion points, and common pitfalls.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### QGEN-015
- **Test ID:** QGEN-015
- **Module:** AI Question Generator
- **Test condition:** Practice This Question opens single-question practice session.
- **Preconditions:** Generated questions visible.
- **Test steps:**
  1. Click "Practice This Question" on question #1.
- **Test input:** Click practice action
- **Expected result:** In-line practice workspace expands or navigates to `/practice` with question preloaded in editor.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### QGEN-016
- **Test ID:** QGEN-016
- **Module:** AI Question Generator
- **Test condition:** Interactive answer evaluation scores user response against expected concepts.
- **Preconditions:** Practice answer submitted on Question Generator page.
- **Test steps:**
  1. Enter comprehensive answer and click "Evaluate Answer".
- **Test input:** Valid answer text
- **Expected result:** Multi-dimensional score returned (0-100); strengths, weaknesses, and model answer displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### QGEN-017
- **Test ID:** QGEN-017
- **Module:** AI Question Generator
- **Test condition:** History tab displays previously generated question batches.
- **Preconditions:** User has generated at least 1 batch of questions.
- **Test steps:**
  1. Switch to "Generation History" tab.
- **Test input:** Tab switch
- **Expected result:** Past batches listed with timestamp, company, role, count, and "View Questions" action.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### QGEN-018
- **Test ID:** QGEN-018
- **Module:** AI Question Generator
- **Test condition:** Saved Questions tab allows searching and filtering saved bank.
- **Preconditions:** User has saved questions in bank.
- **Test steps:**
  1. Switch to "Saved Bank" tab.
  2. Filter by category or search by keyword.
- **Test input:** Search query
- **Expected result:** Questions matching query displayed; remove action allows deleting from bank.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### QGEN-019
- **Test ID:** QGEN-019
- **Module:** AI Question Generator
- **Test condition:** Generation loading state disables button and displays progress spinner.
- **Preconditions:** Generation initiated.
- **Test steps:**
  1. Click "Generate Questions" and observe UI state during synthesis.
- **Test input:** Click trigger
- **Expected result:** Button disabled with spinner and text "Synthesizing Questions..."; form inputs locked against double submission.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### QGEN-020
- **Test ID:** QGEN-020
- **Module:** AI Question Generator
- **Test condition:** Copy Question copies full prompt and expected answer to clipboard.
- **Preconditions:** Question card rendered.
- **Test steps:**
  1. Click "Copy Question" button.
- **Test input:** Click copy
- **Expected result:** Full question prompt copied to clipboard; toast notification "Copied to clipboard" displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 7. PREPARATION PLANS

### PLAN-001
- **Test ID:** PLAN-001
- **Module:** Preparation Plans
- **Test condition:** Preparation plan creation validates target company, role, duration, and skills.
- **Preconditions:** User is on `/preparation-plans` creation form.
- **Test steps:**
  1. Leave required fields empty and attempt submission.
- **Test input:** Empty plan inputs
- **Expected result:** Form blocked with field-level validation errors; plan is not created.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-002
- **Test ID:** PLAN-002
- **Module:** Preparation Plans
- **Test condition:** Valid plan creation generates day-by-day roadmap with assigned activities.
- **Preconditions:** User enters valid plan inputs.
- **Test steps:**
  1. Enter Company: Google, Role: SDE-1, Total Days: 15, Daily Hours: 2.
  2. Click "Create Roadmap".
- **Test input:** `{ targetCompany: "Google", jobRole: "SDE-1", totalDays: 15, dailyHours: 2 }`
- **Expected result:** Plan created with 15 scheduled days; each day has assigned activities and questions; status is `not-started` or `in-progress`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-003
- **Test ID:** PLAN-003
- **Module:** Preparation Plans
- **Test condition:** Assigned activity questions are deterministic and never regenerate on revisit.
- **Preconditions:** Plan is created with Day 1 Activity questions Q1, Q2.
- **Test steps:**
  1. Note Question IDs for Day 1 Activity.
  2. Refresh page and re-fetch plan.
- **Test input:** Page reload and re-fetch
- **Expected result:** Day 1 Activity retains identical question IDs; questions are never regenerated or shuffled on reload.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-004
- **Test ID:** PLAN-004
- **Module:** Preparation Plans
- **Test condition:** View Details button opens individual plan detail page.
- **Preconditions:** Plan exists in user plan list.
- **Test steps:**
  1. Click "View Details" on plan card.
- **Test input:** Click action
- **Expected result:** Navigates directly to `/preparation-plans/[id]`; displays company, role, timeline, and daily activities for that specific plan.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-005
- **Test ID:** PLAN-005
- **Module:** Preparation Plans
- **Test condition:** Direct URL access and browser refresh on `/preparation-plans/[id]` restores plan.
- **Preconditions:** User has plan with ID `plan_123`.
- **Test steps:**
  1. Navigate directly to `http://localhost:3001/preparation-plans/plan_123`.
  2. Refresh browser.
- **Test input:** Direct URL navigation
- **Expected result:** Plan loads successfully without redirecting to plan list or showing 404.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-006
- **Test ID:** PLAN-006
- **Module:** Preparation Plans
- **Test condition:** Start Activity opens practice interface with assigned questions.
- **Preconditions:** User is viewing plan detail page.
- **Test steps:**
  1. Click "Start" on Day 1 Activity.
- **Test input:** Click Start
- **Expected result:** Opens activity practice view or routes to `/practice?planId=[id]&activityId=[id]` with original assigned questions.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-007
- **Test ID:** PLAN-007
- **Module:** Preparation Plans
- **Test condition:** Submitting answer to activity question records answer and sets status IN_PROGRESS.
- **Preconditions:** User answers Question 1 in an activity.
- **Test steps:**
  1. Type answer to Q1 and save.
- **Test input:** Valid answer text
- **Expected result:** Answer saved in `activity.answers[q1.id]`; activity status set to `IN_PROGRESS`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-008
- **Test ID:** PLAN-008
- **Module:** Preparation Plans
- **Test condition:** Skipping activity question marks skipped flag without losing other answers.
- **Preconditions:** User skips Question 2 in an activity.
- **Test steps:**
  1. Click "Skip Question" on Q2.
- **Test input:** Click Skip
- **Expected result:** `activity.answers[q2.id].skipped` is true; Q1 answer remains saved and intact.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-009
- **Test ID:** PLAN-009
- **Module:** Preparation Plans
- **Test condition:** Metrics accurately compute total, answered, skipped, and remaining questions.
- **Preconditions:** Activity has 5 questions; 2 answered, 1 skipped, 2 unanswered.
- **Test steps:**
  1. Inspect activity progress header.
- **Test input:** Answered=2, Skipped=1, Total=5
- **Expected result:** Total: 5, Answered: 2, Skipped: 1, Remaining: 2; metrics strictly add up.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-010
- **Test ID:** PLAN-010
- **Module:** Preparation Plans
- **Test condition:** Completing all questions in activity marks activity completed and advances plan progress.
- **Preconditions:** User answers/finishes last remaining question in activity.
- **Test steps:**
  1. Click "Complete Activity".
- **Test input:** Click Complete
- **Expected result:** Activity marked `completed: true`; plan completion percentage increases; notification generated.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### PLAN-011
- **Test ID:** PLAN-011
- **Module:** Preparation Plans
- **Test condition:** Re-opening completed activity shows answered questions in review mode.
- **Preconditions:** Activity is completed.
- **Test steps:**
  1. Open completed activity.
- **Test input:** View completed activity
- **Expected result:** Displays submitted answers, scores, and feedback in read-only review mode with "Retake" option.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PLAN-012
- **Test ID:** PLAN-012
- **Module:** Preparation Plans
- **Test condition:** Retake completed activity preserves previous score history until new completion.
- **Preconditions:** User clicks "Retake Activity".
- **Test steps:**
  1. Click Retake on completed activity.
- **Test input:** Click Retake
- **Expected result:** Activity resets to `IN_PROGRESS`; previous answers cleared for new submission; original plan history recorded.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PLAN-013
- **Test ID:** PLAN-013
- **Module:** Preparation Plans
- **Test condition:** Daily calendar view highlights completed, current, and upcoming days with distinct styles.
- **Preconditions:** Plan in progress on Day 3.
- **Test steps:**
  1. Inspect day selector / calendar.
- **Test input:** Calendar render
- **Expected result:** Days 1-2 marked green (completed); Day 3 highlighted emerald ring (current); Days 4-15 slate (upcoming).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PLAN-014
- **Test ID:** PLAN-014
- **Module:** Preparation Plans
- **Test condition:** Delete preparation plan prompts for confirmation before removing.
- **Preconditions:** User clicks "Delete Plan".
- **Test steps:**
  1. Click Delete -> verify modal -> click Confirm Delete.
- **Test input:** Delete plan action
- **Expected result:** Confirmation modal prevents accidental deletion; on confirm, plan is removed from storage and list updates immediately.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PLAN-015
- **Test ID:** PLAN-015
- **Module:** Preparation Plans
- **Test condition:** Multiple plans can be created and managed independently per user.
- **Preconditions:** User creates Plan A (Google) and Plan B (Amazon).
- **Test steps:**
  1. Inspect plan list.
- **Test input:** 2 created plans
- **Expected result:** Both plans displayed; each tracks separate progress, activities, and target dates.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PLAN-016
- **Test ID:** PLAN-016
- **Module:** Preparation Plans
- **Test condition:** Empty plan state provides structured onboarding card to generate first plan.
- **Preconditions:** Fresh user with 0 plans.
- **Test steps:**
  1. Navigate to `/preparation-plans`.
- **Test input:** 0 plans
- **Expected result:** Premium empty state card rendered; "Create Your Custom Roadmap" CTA opens creation modal.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PLAN-017
- **Test ID:** PLAN-017
- **Module:** Preparation Plans
- **Test condition:** Plan UI uses unified premium styling across all views (no legacy UI mix).
- **Preconditions:** Inspect plan list, detail page, and activity view.
- **Test steps:**
  1. Compare card styling, badges, typography, and button variants.
- **Test input:** Visual inspection
- **Expected result:** Unified design system: white cards with `border-slate-200/90`, emerald primary accents, and consistent typography.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PLAN-018
- **Test ID:** PLAN-018
- **Module:** Preparation Plans
- **Test condition:** Preparation plan progress updates dashboard readiness score.
- **Preconditions:** Plan progress advances from 0% to 50%.
- **Test steps:**
  1. Complete activities to reach 50% plan progress.
  2. Inspect dashboard readiness score.
- **Test input:** Plan progress change
- **Expected result:** Dashboard readiness score reflects increased roadmap completion percentage.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### PLAN-019
- **Test ID:** PLAN-019
- **Module:** Preparation Plans
- **Test condition:** Daily notification reminder generated for pending daily activities.
- **Preconditions:** User has pending activity on current day.
- **Test steps:**
  1. Inspect notification tray.
- **Test input:** Pending activity check
- **Expected result:** Notification badge alerts user: "Day X preparation activity is ready for review".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### PLAN-020
- **Test ID:** PLAN-020
- **Module:** Preparation Plans
- **Test condition:** Plan milestone achievement triggers congratulatory banner.
- **Preconditions:** Candidate reaches 50% or 100% plan completion.
- **Test steps:**
  1. Complete final milestone activity.
- **Test input:** 100% completion
- **Expected result:** Congratulatory banner appears: "Roadmap Completed! You are ready for your target interview."
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 8. INTERVIEW PRACTICE

### INT-001
- **Test ID:** INT-001
- **Module:** Interview Practice
- **Test condition:** Configuration form validates company, job role, question count, and duration.
- **Preconditions:** User is on `/practice` configuration screen.
- **Test steps:**
  1. Leave required fields empty and click "Start Interview".
- **Test input:** Empty configuration
- **Expected result:** Form submission blocked; field errors displayed for company, role, count, and duration.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-002
- **Test ID:** INT-002
- **Module:** Interview Practice
- **Test condition:** Question count is restricted between 1 and 10 questions.
- **Preconditions:** User configures practice session.
- **Test steps:**
  1. Attempt to set count = 0 or count = 15.
- **Test input:** `{ count: 0 }` and `{ count: 15 }`
- **Expected result:** Validation error triggers: "Question count must be between 1 and 10".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-003
- **Test ID:** INT-003
- **Module:** Interview Practice
- **Test condition:** Duration is restricted between 5 and 90 minutes.
- **Preconditions:** User configures practice session.
- **Test steps:**
  1. Attempt to set duration = 3 minutes or duration = 120 minutes.
- **Test input:** `{ durationMinutes: 3 }` and `{ durationMinutes: 120 }`
- **Expected result:** Validation error triggers: "Duration must be between 5 and 90 minutes".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-004
- **Test ID:** INT-004
- **Module:** Interview Practice
- **Test condition:** Single session created without duplicate clicks creating duplicate sessions.
- **Preconditions:** User is on `/practice` setup form.
- **Test steps:**
  1. Rapidly double-click "Start Interview" button.
- **Test input:** Rapid double click
- **Expected result:** Button enters loading state immediately; exactly one session is created; no duplicate session records in storage.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-005
- **Test ID:** INT-005
- **Module:** Interview Practice
- **Test condition:** Active interview interface displays current Question # of Total and category badges.
- **Preconditions:** Session created with 3 questions.
- **Test steps:**
  1. Inspect practice session header.
- **Test input:** 3-question session
- **Expected result:** Header shows "Question 1 of 3", category badge (e.g. "Technical"), difficulty badge (e.g. "Medium"), and target company/role.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-006
- **Test ID:** INT-006
- **Module:** Interview Practice
- **Test condition:** Progress jump palette displays accurate color-coded badges for each question.
- **Preconditions:** Active session with 4 questions.
- **Test steps:**
  1. Inspect palette buttons for Questions 1, 2, 3, 4.
- **Test input:** Question palette render
- **Expected result:** Active = emerald ring; Answered = solid emerald/green; Skipped = amber/orange; Unanswered = slate.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-007
- **Test ID:** INT-007
- **Module:** Interview Practice
- **Test condition:** Timestamp-derived countdown timer displays exact remaining time without drift.
- **Preconditions:** Session created with 15 minutes (900 seconds) duration.
- **Test steps:**
  1. Observe timer ticking down.
  2. Verify formula: `remainingSeconds = durationLimitSeconds - (now - createdAt)`.
- **Test input:** Active timer
- **Expected result:** Timer decrements exactly 1 second per second; unaffected by JavaScript background tab throttling or question navigation.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-008
- **Test ID:** INT-008
- **Module:** Interview Practice
- **Test condition:** Submitting valid answer saves response and updates question to answered.
- **Preconditions:** User on Question 1.
- **Test steps:**
  1. Type comprehensive answer (> 10 characters).
  2. Click "Save & Next".
- **Test input:** Valid answer text
- **Expected result:** Answer saved in session answers array; Question 1 badge turns green; interface advances to Question 2.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-009
- **Test ID:** INT-009
- **Module:** Interview Practice
- **Test condition:** Empty or whitespace-only answer cannot be submitted as a valid answer.
- **Preconditions:** Answer editor is empty or filled with spaces.
- **Test steps:**
  1. Leave editor empty and click "Save & Next".
- **Test input:** `""` or `"     "`
- **Expected result:** Submission blocked; message prompts user to enter an answer or use the "Skip Question" action instead.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-010
- **Test ID:** INT-010
- **Module:** Interview Practice
- **Test condition:** Skip Question records question as skipped and advances to next.
- **Preconditions:** User on Question 2.
- **Test steps:**
  1. Click "Skip Question".
- **Test input:** Click Skip
- **Expected result:** Question 2 recorded with `skipped: true`; palette badge turns amber; interface advances to Question 3.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-011
- **Test ID:** INT-011
- **Module:** Interview Practice
- **Test condition:** Navigating Previous restores previously typed answer for review or editing.
- **Preconditions:** User answered Question 1, is currently on Question 2.
- **Test steps:**
  1. Click "Previous Question" or click "1" in the jump palette.
- **Test input:** Click Previous
- **Expected result:** Interface returns to Question 1; answer editor is pre-populated with previously saved answer; candidate can edit and re-save.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-012
- **Test ID:** INT-012
- **Module:** Interview Practice
- **Test condition:** Navigating back to a skipped question allows answering it.
- **Preconditions:** Question 2 was previously skipped.
- **Test steps:**
  1. Click "2" in jump palette to revisit skipped Question 2.
  2. Type valid answer and click "Save Answer".
- **Test input:** Answer to previously skipped question
- **Expected result:** Skipped status cleared; answer saved; Question 2 palette badge changes from amber to green.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-013
- **Test ID:** INT-013
- **Module:** Interview Practice
- **Test condition:** Browser page reload restores exact active session, question, answers, and timer.
- **Preconditions:** Active session with 1 answered question, 1 skipped question, on Question 3.
- **Test steps:**
  1. Reload browser (`F5`).
- **Test input:** Page reload
- **Expected result:** Same session restored; Question 3 active; Q1 answered text intact; Q2 skipped status intact; timer continues from exact timestamp.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-014
- **Test ID:** INT-014
- **Module:** Interview Practice
- **Test condition:** Re-navigating to `/practice` while session is in progress displays prominent Resume Session card.
- **Preconditions:** Active session exists with status `in-progress`.
- **Test steps:**
  1. Navigate away to `/dashboard`.
  2. Click "Interview Practice" to return to `/practice`.
- **Test input:** Return to practice
- **Expected result:** Prominent card appears: "Resume In-Progress Session" displaying company, role, progress, and remaining time; includes "Resume" and "Abandon Session" buttons.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-015
- **Test ID:** INT-015
- **Module:** Interview Practice
- **Test condition:** Abandoning active session marks status as abandoned and allows starting fresh session.
- **Preconditions:** User clicks "Abandon Session" in confirmation modal.
- **Test steps:**
  1. Click Abandon Session.
  2. Confirm in modal.
- **Test input:** Abandon confirmation
- **Expected result:** Session status set to `abandoned`; active session cleared from working slot; configuration form restored for new session.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-016
- **Test ID:** INT-016
- **Module:** Interview Practice
- **Test condition:** Finish Interview opens confirmation modal displaying answered and skipped summary.
- **Preconditions:** User is on final question of session.
- **Test steps:**
  1. Click "Review & Finish".
- **Test input:** Click Review & Finish
- **Expected result:** Modal appears displaying: Answered count, Skipped count, Unanswered count; warns if unanswered questions remain; requires confirmation.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-017
- **Test ID:** INT-017
- **Module:** Interview Practice
- **Test condition:** Finishing session evaluates all answered questions and calculates overall score.
- **Preconditions:** User confirms session submission.
- **Test steps:**
  1. Click "Confirm & Submit" in finish modal.
- **Test input:** Confirm submission
- **Expected result:** Each answered question evaluated via multi-dimensional engine; overall score computed; session status set to `completed`; `completedAt` timestamp recorded.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-018
- **Test ID:** INT-018
- **Module:** Interview Practice
- **Test condition:** Executive Completion Summary displays comprehensive score breakdown and insights.
- **Preconditions:** Session successfully completed.
- **Test steps:**
  1. Inspect completion summary screen.
- **Test input:** Completed session view
- **Expected result:** Displays: Overall Score (0-100%), Performance Tier, Answered/Skipped counts, Duration, Strengths list, Improvement Areas list, and Recommended Next Skills.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-019
- **Test ID:** INT-019
- **Module:** Interview Practice
- **Test condition:** View Full Diagnostic Report navigates to `/evaluation/[id]`.
- **Preconditions:** On interview completion summary.
- **Test steps:**
  1. Click "View Full Diagnostic Report".
- **Test input:** Click Diagnostic Report
- **Expected result:** Navigates to `/evaluation/[sessionId]`; renders detailed per-question radar charts, concept rubrics, and model answers.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-020
- **Test ID:** INT-020
- **Module:** Interview Practice
- **Test condition:** Completed practice session automatically appears in Interview History.
- **Preconditions:** Session completed on `/practice`.
- **Test steps:**
  1. Navigate to `/history`.
- **Test input:** History navigation
- **Expected result:** Newly completed session appears at the top of the history list with accurate date, company, role, score, and duration.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-021
- **Test ID:** INT-021
- **Module:** Interview Practice
- **Test condition:** Completed practice session automatically updates Dashboard KPI statistics.
- **Preconditions:** User completes practice session.
- **Test steps:**
  1. Navigate to `/dashboard`.
- **Test input:** Dashboard navigation
- **Expected result:** Completed Interviews incremented by 1; Total Questions Practiced updated; Average Score recalculated to include new session score.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-022
- **Test ID:** INT-022
- **Module:** Interview Practice
- **Test condition:** Timer expiration automatically finishes session and triggers evaluation.
- **Preconditions:** Session countdown timer reaches `00:00`.
- **Test steps:**
  1. Allow timer to expire.
- **Test input:** Timer reaches 0
- **Expected result:** Toast/banner alerts "Time expired!"; open draft answer auto-saved; session finishes and transitions to completion summary.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-023
- **Test ID:** INT-023
- **Module:** Interview Practice
- **Test condition:** Practice session initiated from Preparation Plan activity auto-advances the plan activity upon completion.
- **Preconditions:** Session created with `planId` and `activityId` parameters.
- **Test steps:**
  1. Complete the practice session.
- **Test input:** Plan-linked session completion
- **Expected result:** Linked plan activity automatically marked completed; plan progress advances; notification created.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-024
- **Test ID:** INT-024
- **Module:** Interview Practice
- **Test condition:** In-progress session does not advance linked preparation plan activity until completed.
- **Preconditions:** Session linked to plan activity is started but not yet completed.
- **Test steps:**
  1. Inspect plan activity status while interview is in-progress.
- **Test input:** In-progress check
- **Expected result:** Plan activity marked `IN_PROGRESS`, not `completed`; plan completion percentage does not increment until final submission.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### INT-025
- **Test ID:** INT-025
- **Module:** Interview Practice
- **Test condition:** Practice sessions are strictly isolated between different user accounts.
- **Preconditions:** User A completes practice session; User B registers.
- **Test steps:**
  1. Log in as User B and inspect `/practice` and `/history`.
- **Test input:** Multi-user isolation check
- **Expected result:** User B has 0 active sessions and 0 history records; User A's sessions are completely inaccessible.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

---

## 9. AI VIDEO INTERVIEW

### VID-001
- **Test ID:** VID-001
- **Module:** AI Video Interview
- **Test condition:** Video interview checks media permissions gracefully.
- **Preconditions:** User navigates to `/video-interview`.
- **Test steps:**
  1. Check camera and microphone setup preview.
- **Test input:** Permission check
- **Expected result:** Shows camera feed if allowed; if blocked or unavailable, displays graceful fallback message and permits audio/text-only mode.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### VID-002
- **Test ID:** VID-002
- **Module:** AI Video Interview
- **Test condition:** AI interviewer avatar displays speaking and listening states.
- **Preconditions:** Video interview session active.
- **Test steps:**
  1. Observe avatar while AI asks question.
  2. Observe avatar while candidate speaks.
- **Test input:** Interactive state transition
- **Expected result:** Avatar visual state changes to "Speaking" (waveform active) and "Listening" (subtle pulse); text prompt synchronized.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### VID-003
- **Test ID:** VID-003
- **Module:** AI Video Interview
- **Test condition:** Real-time speech-to-text transcript allows manual text correction.
- **Preconditions:** Candidate responds verbally.
- **Test steps:**
  1. Observe real-time transcript box.
  2. Edit transcript text manually before submitting.
- **Test input:** Voice input followed by manual text edit
- **Expected result:** Transcribed text appears in real-time; candidate can edit typos or technical terminology before clicking "Submit Answer".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### VID-004
- **Test ID:** VID-004
- **Module:** AI Video Interview
- **Test condition:** Video session enforces configured duration and question count.
- **Preconditions:** Video session configured for 3 questions, 15 minutes.
- **Test steps:**
  1. Complete 3 questions.
- **Test input:** 3-question video session
- **Expected result:** Session finishes after 3 questions; countdown timer enforces 15-minute boundary.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### VID-005
- **Test ID:** VID-005
- **Module:** AI Video Interview
- **Test condition:** Video session evaluation uses identical multi-dimensional scoring pipeline.
- **Preconditions:** Candidate finishes video interview.
- **Test steps:**
  1. Complete session and inspect evaluation results.
- **Test input:** Completed video session
- **Expected result:** Scores computed for Technical Accuracy, Relevance, Depth, Completeness, and Clarity; matches text practice rigor.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### VID-006
- **Test ID:** VID-006
- **Module:** AI Video Interview
- **Test condition:** Candidate camera preview can be toggled on or off during interview.
- **Preconditions:** Video interview in progress.
- **Test steps:**
  1. Click "Toggle Camera" icon.
- **Test input:** Toggle action
- **Expected result:** Candidate video stream mutes/unmutes cleanly; audio transcription continues uninterrupted.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### VID-007
- **Test ID:** VID-007
- **Module:** AI Video Interview
- **Test condition:** Microphone mute toggle prevents transcription while muted.
- **Preconditions:** Video interview in progress.
- **Test steps:**
  1. Click "Mute Microphone".
  2. Speak.
- **Test input:** Mute toggle
- **Expected result:** Microphone muted; no audio captured; transcript does not update; unmuting restores listening.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### VID-008
- **Test ID:** VID-008
- **Module:** AI Video Interview
- **Test condition:** Video interview session records in Interview History with "video" interaction mode tag.
- **Preconditions:** Video session completed.
- **Test steps:**
  1. Check `/history`.
- **Test input:** History verification
- **Expected result:** Session listed with "Video" badge; score and metrics fully accessible.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### VID-009
- **Test ID:** VID-009
- **Module:** AI Video Interview
- **Test condition:** Sudden browser refresh in video session prompts to resume.
- **Preconditions:** Active video session in progress.
- **Test steps:**
  1. Refresh browser window.
- **Test input:** Window refresh
- **Expected result:** Page restores active video session state with current question prompt and remaining duration.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### VID-010
- **Test ID:** VID-010
- **Module:** AI Video Interview
- **Test condition:** Video session completion plays audio chime and displays summary.
- **Preconditions:** Final question submitted.
- **Test steps:**
  1. Submit final answer.
- **Test input:** Session completion
- **Expected result:** Completion sound effect triggers (if sound enabled); executive summary renders with full metrics.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 10. ANSWER EVALUATION

### EVAL-001
- **Test ID:** EVAL-001
- **Module:** Answer Evaluation
- **Test condition:** Empty answer receives exact score of 0% and quality classification EMPTY.
- **Preconditions:** Question passed to `evaluationEngine.evaluateAnswer()`.
- **Test steps:**
  1. Submit empty string `""` as candidate answer.
- **Test input:** `{ answer: "" }`
- **Expected result:** `score: 0`, `relevance: 0`, `depth: 0`, `clarity: 0`, `qualityClassification: "EMPTY"`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### EVAL-002
- **Test ID:** EVAL-002
- **Module:** Answer Evaluation
- **Test condition:** Random keyboard mash / gibberish receives score <= 5%.
- **Preconditions:** Technical question on Java HashMap.
- **Test steps:**
  1. Submit `"asdfghjkl qwertyuiop zxcvbnm lkjhgfdsapoiuytrewq"`.
- **Test input:** Random keyboard mash string
- **Expected result:** `score <= 5`, `qualityClassification: "POOR"` or `"GIBBERISH"`, low relevance score.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### EVAL-003
- **Test ID:** EVAL-003
- **Module:** Answer Evaluation
- **Test condition:** Off-topic answer receives low relevance and overall score < 30%.
- **Preconditions:** Question on Java HashMap collision handling.
- **Test steps:**
  1. Submit answer describing React component lifecycle methods.
- **Test input:** `"React components mount, update, and unmount using useEffect and useState."`
- **Expected result:** `relevance < 25`, `score < 30`, feedback notes topic misalignment.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### EVAL-004
- **Test ID:** EVAL-004
- **Module:** Answer Evaluation
- **Test condition:** Partial answer covering basic concepts receives score between 35% and 70%.
- **Preconditions:** Question on Java HashMap internals.
- **Test steps:**
  1. Submit answer mentioning array buckets and linked lists without Java 8 Red-Black Tree or time complexity.
- **Test input:** `"HashMap stores keys in buckets using hashcode and uses linked list when there is collision."`
- **Expected result:** `score >= 35` and `score <= 70`; feedback highlights missing concepts (Red-Black tree, O(log N)).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### EVAL-005
- **Test ID:** EVAL-005
- **Module:** Answer Evaluation
- **Test condition:** Comprehensive expert answer receives score >= 75% and EXCELLENT classification.
- **Preconditions:** Question on Java HashMap internals.
- **Test steps:**
  1. Submit thorough answer explaining hashing, buckets, separate chaining, TREEIFY_THRESHOLD (8), Red-Black trees, O(1) amortized vs O(log N) worst-case.
- **Test input:** Comprehensive technical response
- **Expected result:** `score >= 75`, `qualityClassification: "EXCELLENT"`, strengths recognize comprehensive technical depth.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### EVAL-006
- **Test ID:** EVAL-006
- **Module:** Answer Evaluation
- **Test condition:** Multi-dimensional score strictly adheres to 35/25/20/10/10 weighting formula.
- **Preconditions:** Inspect score formula in `evaluationEngine.ts`.
- **Test steps:**
  1. Verify formula: `(technicalAccuracy * 0.35) + (topicRelevance * 0.25) + (conceptualDepth * 0.20) + (completeness * 0.10) + (clarity * 0.10)`.
- **Test input:** Formula verification
- **Expected result:** Total score equals weighted sum rounded to nearest integer (or clamped 0-100).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### EVAL-007
- **Test ID:** EVAL-007
- **Module:** Answer Evaluation
- **Test condition:** Genuine 0% score is preserved as numeric 0, never converted to NaN or omitted.
- **Preconditions:** Answer evaluated to score 0.
- **Test steps:**
  1. Pass evaluation result through session aggregator.
- **Test input:** `{ score: 0 }`
- **Expected result:** `typeof result.score === "number"`, `result.score === 0`; never falsy-dropped or displayed as "N/A".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### EVAL-008
- **Test ID:** EVAL-008
- **Module:** Answer Evaluation
- **Test condition:** Behavioral question evaluation detects STAR method structure.
- **Preconditions:** Behavioral question on conflict resolution.
- **Test steps:**
  1. Submit response formatted with Situation, Task, Action, and measurable Result.
- **Test input:** STAR-structured response
- **Expected result:** `score >= 75`; feedback recognizes strong behavioral framing and clear ownership.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-009
- **Test ID:** EVAL-009
- **Module:** Answer Evaluation
- **Test condition:** Evaluation identifies specific missing concepts and suggests study areas.
- **Preconditions:** Technical question with 5 expected concepts; candidate covers 2.
- **Test steps:**
  1. Submit incomplete answer.
- **Test input:** Partial answer
- **Expected result:** Evaluation returns `missingConcepts` list containing the 3 omitted concepts.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-010
- **Test ID:** EVAL-010
- **Module:** Answer Evaluation
- **Test condition:** Model answer provided for candidate reference in evaluation report.
- **Preconditions:** Question evaluated.
- **Test steps:**
  1. Inspect diagnostic report.
- **Test input:** Evaluation object
- **Expected result:** Clear, exemplary model answer is provided for comparison.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-011
- **Test ID:** EVAL-011
- **Module:** Answer Evaluation
- **Test condition:** Evaluation engine handles answers up to 5,000 characters without memory leak or timeout.
- **Preconditions:** Long essay response.
- **Test steps:**
  1. Submit 4,500-character detailed architectural response.
- **Test input:** 4,500 character string
- **Expected result:** Evaluates within 2 seconds; returns valid score without truncating answer text.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-012
- **Test ID:** EVAL-012
- **Module:** Answer Evaluation
- **Test condition:** Strictness setting adjusts grading leniency.
- **Preconditions:** Same answer evaluated under "Lenient" vs "Bar Raiser".
- **Test steps:**
  1. Evaluate answer under Lenient mode.
  2. Evaluate identical answer under Bar Raiser mode.
- **Test input:** Strictness comparison
- **Expected result:** Bar Raiser score is lower and demands more rigorous edge-case/tradeoff coverage.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### EVAL-013
- **Test ID:** EVAL-013
- **Module:** Answer Evaluation
- **Test condition:** Evaluation results are saved in `question_evaluations_demo` or `user_question_evaluations_${uid}`.
- **Preconditions:** Evaluation completed.
- **Test steps:**
  1. Inspect storage evaluations collection.
- **Test input:** Storage lookup
- **Expected result:** Record stored with ID, questionId, score, dimensions, and timestamp.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-014
- **Test ID:** EVAL-014
- **Module:** Answer Evaluation
- **Test condition:** Diagnostic report route `/evaluation/[id]` renders radar chart and breakdown.
- **Preconditions:** User navigates to `/evaluation/[sessionId]`.
- **Test steps:**
  1. Load evaluation page.
- **Test input:** Diagnostic report load
- **Expected result:** Visual charts render for all 5 dimensions; question-by-question breakdown displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### EVAL-015
- **Test ID:** EVAL-015
- **Module:** Answer Evaluation
- **Test condition:** Nonexistent evaluation ID on `/evaluation/[id]` displays friendly not-found message.
- **Preconditions:** Navigate to `/evaluation/invalid_id_999`.
- **Test steps:**
  1. Load page with invalid ID.
- **Test input:** Invalid ID
- **Expected result:** Clean error card: "Evaluation Report Not Found"; CTA button "Return to History".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-016
- **Test ID:** EVAL-016
- **Module:** Answer Evaluation
- **Test condition:** Python GIL question evaluation checks for reference counting and multiprocessing bypass.
- **Preconditions:** Question `q_py_01` (Python GIL).
- **Test steps:**
  1. Evaluate answer mentioning GIL, reference counting, I/O vs CPU bound, and multiprocessing.
- **Test input:** Python GIL response
- **Expected result:** Score >= 80; tags recognized.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-017
- **Test ID:** EVAL-017
- **Module:** Answer Evaluation
- **Test condition:** JavaScript Event Loop evaluation checks Call Stack, Microtasks, and Macrotasks.
- **Preconditions:** Question `q_js_01` (Event Loop).
- **Test steps:**
  1. Evaluate answer explaining Promises (microtask) vs setTimeout (macrotask) execution order.
- **Test input:** Event loop response
- **Expected result:** Score >= 80; technical depth validated.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-018
- **Test ID:** EVAL-018
- **Module:** Answer Evaluation
- **Test condition:** React Fiber reconciliation evaluation checks interruptible render and commit phases.
- **Preconditions:** Question `q_react_01` (React Fiber).
- **Test steps:**
  1. Evaluate answer detailing Virtual DOM, fiber node linked list, workInProgress tree, and concurrent rendering.
- **Test input:** React Fiber response
- **Expected result:** Score >= 80; architecture understanding confirmed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-019
- **Test ID:** EVAL-019
- **Module:** Answer Evaluation
- **Test condition:** Database indexing B-Tree vs Hash index evaluation checks range query tradeoffs.
- **Preconditions:** Question on database indexing.
- **Test steps:**
  1. Evaluate answer detailing B-Tree O(log N) range queries vs Hash O(1) point lookups.
- **Test input:** Database index response
- **Expected result:** Score >= 80; range query tradeoff recognized.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-020
- **Test ID:** EVAL-020
- **Module:** Answer Evaluation
- **Test condition:** System Design CAP theorem evaluation checks network partition reality.
- **Preconditions:** Question on CAP theorem.
- **Test steps:**
  1. Evaluate answer explaining that partitions cannot be avoided in real networks, forcing choice between C and A.
- **Test input:** CAP theorem response
- **Expected result:** Score >= 80; partition reality recognized.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-021
- **Test ID:** EVAL-021
- **Module:** Answer Evaluation
- **Test condition:** Common misconception penalty lowers score when incorrect myth is stated as fact.
- **Preconditions:** Question on Java HashMap.
- **Test steps:**
  1. Submit answer stating "HashMap is synchronized and completely thread-safe by default".
- **Test input:** Factually incorrect statement
- **Expected result:** Accuracy score penalizes the misconception; feedback corrects the error.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-022
- **Test ID:** EVAL-022
- **Module:** Answer Evaluation
- **Test condition:** Candidate answer containing code snippets is evaluated accurately without formatting errors.
- **Preconditions:** Answer contains markdown code block.
- **Test steps:**
  1. Submit answer with ````java ... ```` code block.
- **Test input:** Code-formatted answer
- **Expected result:** Evaluator parses syntax cleanly; code structure recognized as contributing to completeness.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### EVAL-023
- **Test ID:** EVAL-023
- **Module:** Answer Evaluation
- **Test condition:** Multiple evaluation runs on identical input produce deterministic scores.
- **Preconditions:** Same question and answer.
- **Test steps:**
  1. Run `evaluateAnswer()` 5 consecutive times on identical input in demo mode.
- **Test input:** 5 identical evaluations
- **Expected result:** All 5 runs produce identical overall scores (+/- 0 points drift).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### EVAL-024
- **Test ID:** EVAL-024
- **Module:** Answer Evaluation
- **Test condition:** Evaluation report print / PDF export renders clean printable view.
- **Preconditions:** Viewing diagnostic report.
- **Test steps:**
  1. Click "Print / Export Report".
- **Test input:** Click export
- **Expected result:** Opens browser print dialog with print-optimized CSS hiding navigation chrome.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### EVAL-025
- **Test ID:** EVAL-025
- **Module:** Answer Evaluation
- **Test condition:** Candidate can retry answering question from diagnostic report.
- **Preconditions:** Viewing diagnostic report.
- **Test steps:**
  1. Click "Practice This Question Again" on Question #1.
- **Test input:** Click Retry
- **Expected result:** Opens practice editor preloaded with that question for a new attempt.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 11. INTERVIEW HISTORY

### HIST-001
- **Test ID:** HIST-001
- **Module:** Interview History
- **Test condition:** History lists all completed interview sessions for active user.
- **Preconditions:** User has 3 completed sessions.
- **Test steps:**
  1. Navigate to `/history`.
- **Test input:** History view
- **Expected result:** All 3 completed sessions displayed in table/cards; shows title, company, role, track, date, score badge, and duration.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### HIST-002
- **Test ID:** HIST-002
- **Module:** Interview History
- **Test condition:** History excludes in-progress and abandoned sessions from primary completed list.
- **Preconditions:** User has 1 completed, 1 in-progress, 1 abandoned session.
- **Test steps:**
  1. Inspect default completed sessions tab.
- **Test input:** Session list
- **Expected result:** Only the completed session is listed; in-progress sessions are either filtered out or placed in separate tab.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### HIST-003
- **Test ID:** HIST-003
- **Module:** Interview History
- **Test condition:** Filter by Company narrows history list accurately.
- **Preconditions:** History has sessions from Google and Amazon.
- **Test steps:**
  1. Select company filter = "Google".
- **Test input:** Filter: "Google"
- **Expected result:** Only Google interview sessions displayed; Amazon sessions hidden.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### HIST-004
- **Test ID:** HIST-004
- **Module:** Interview History
- **Test condition:** Filter by Interview Track narrows history list accurately.
- **Preconditions:** History has Technical and HR sessions.
- **Test steps:**
  1. Select track filter = "Technical".
- **Test input:** Filter: "Technical"
- **Expected result:** Only Technical sessions displayed; HR sessions hidden.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### HIST-005
- **Test ID:** HIST-005
- **Module:** Interview History
- **Test condition:** Search bar filters history records by keyword or role in real-time.
- **Preconditions:** User on `/history`.
- **Test steps:**
  1. Type "SDE" in search box.
- **Test input:** Query: "SDE"
- **Expected result:** Only sessions with "SDE" in title or role displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### HIST-006
- **Test ID:** HIST-006
- **Module:** Interview History
- **Test condition:** View Diagnostic Report action links directly to `/evaluation/[id]`.
- **Preconditions:** Click "View Report" on history row.
- **Test steps:**
  1. Click View Report.
- **Test input:** Click action
- **Expected result:** Navigates directly to `/evaluation/[id]` with full question breakdown.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### HIST-007
- **Test ID:** HIST-007
- **Module:** Interview History
- **Test condition:** Delete history record prompts for confirmation and removes record.
- **Preconditions:** Click delete on a history row.
- **Test steps:**
  1. Click Delete -> Confirm modal.
- **Test input:** Delete action
- **Expected result:** Record removed from storage; list updates immediately; dashboard statistics recalculate without deleted session.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### HIST-008
- **Test ID:** HIST-008
- **Module:** Interview History
- **Test condition:** Empty history state renders clean illustration and "Start First Interview" CTA.
- **Preconditions:** User has 0 completed sessions.
- **Test steps:**
  1. Navigate to `/history`.
- **Test input:** 0 sessions
- **Expected result:** Clean empty state illustration rendered; CTA button links to `/practice`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### HIST-009
- **Test ID:** HIST-009
- **Module:** Interview History
- **Test condition:** Score badges display semantic color coding across history.
- **Preconditions:** History has scores 85%, 65%, 45%.
- **Test steps:**
  1. Inspect score badges.
- **Test input:** Visual inspection
- **Expected result:** >= 75% = green badge; 50-74% = amber badge; < 50% = red/rose badge.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### HIST-010
- **Test ID:** HIST-010
- **Module:** Interview History
- **Test condition:** History records are strictly isolated between accounts.
- **Preconditions:** User A completes sessions; User B logs in.
- **Test steps:**
  1. User B views `/history`.
- **Test input:** Cross-user check
- **Expected result:** User B sees 0 history records; User A's sessions are never visible to User B.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

---

## 12. ANALYTICS

### ANLY-001
- **Test ID:** ANLY-001
- **Module:** Analytics
- **Test condition:** Overall score calculation matches exact arithmetic average of completed sessions.
- **Preconditions:** User has completed sessions with scores 60%, 80%, 100%.
- **Test steps:**
  1. Inspect `analyticsService.getAnalyticsSummary().overallAverageScore`.
- **Test input:** Scores `[60, 80, 100]`
- **Expected result:** Average score is `80%` ((60+80+100)/3).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### ANLY-002
- **Test ID:** ANLY-002
- **Module:** Analytics
- **Test condition:** Total questions practiced sums all answered questions across completed sessions.
- **Preconditions:** User has 2 sessions with 3 answered and 2 answered questions.
- **Test steps:**
  1. Inspect `totalQuestionsPracticed`.
- **Test input:** Question counts: 3 and 2
- **Expected result:** Total is exactly `5`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### ANLY-003
- **Test ID:** ANLY-003
- **Module:** Analytics
- **Test condition:** Weekly performance trend displays continuous 7-day chronological series.
- **Preconditions:** User is on `/analytics`.
- **Test steps:**
  1. Inspect weekly trend chart data points.
- **Test input:** Date range inspection
- **Expected result:** Exactly 7 consecutive days ending today; each day has date label and numeric average score.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### ANLY-004
- **Test ID:** ANLY-004
- **Module:** Analytics
- **Test condition:** Category performance radar breakdown computes separate scores per track.
- **Preconditions:** User completed Technical, Behavioral, and System Design questions.
- **Test steps:**
  1. Inspect category radar chart on `/analytics`.
- **Test input:** Category breakdown
- **Expected result:** Displays distinct scores for Technical, Behavioral, and System Design; accurately reflects individual category averages.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### ANLY-005
- **Test ID:** ANLY-005
- **Module:** Analytics
- **Test condition:** Strengths and weaknesses extraction surfaces top 3 recurring topics.
- **Preconditions:** User has evaluations with identified strengths and weaknesses.
- **Test steps:**
  1. Inspect "Top Strengths" and "Areas for Improvement" cards.
- **Test input:** Evaluation aggregations
- **Expected result:** Displays ranked strengths and weaknesses based on candidate frequency.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### ANLY-006
- **Test ID:** ANLY-006
- **Module:** Analytics
- **Test condition:** Time spent practicing aggregates total interview duration across sessions.
- **Preconditions:** User completed sessions of 600s, 900s, and 300s duration.
- **Test steps:**
  1. Inspect "Total Time Practiced" metric.
- **Test input:** Durations: 600s + 900s + 300s = 1800s (30 mins)
- **Expected result:** Displays "30 mins" or "0.5 hours"; accurately sums duration seconds.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### ANLY-007
- **Test ID:** ANLY-007
- **Module:** Analytics
- **Test condition:** Score tier distribution calculates percentage in each performance bracket.
- **Preconditions:** User has 4 sessions: 90, 80, 60, 40.
- **Test steps:**
  1. Inspect score distribution breakdown.
- **Test input:** Scores `[90, 80, 60, 40]`
- **Expected result:** Displays count/percentage in Excellent (>=75%), Good (60-74%), Needs Improvement (<60%).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ANLY-008
- **Test ID:** ANLY-008
- **Module:** Analytics
- **Test condition:** Zero-data analytics state renders clean zero metrics without NaN or crash.
- **Preconditions:** Fresh user with 0 completed sessions.
- **Test steps:**
  1. Inspect `/analytics` page.
- **Test input:** Zero-data user
- **Expected result:** Completed Interviews = 0, Average Score = 0%, Total Time = 0m; charts render empty baselines cleanly.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### ANLY-009
- **Test ID:** ANLY-009
- **Module:** Analytics
- **Test condition:** Date range picker filters analytics by Last 7 Days, Last 30 Days, All Time.
- **Preconditions:** User on `/analytics`.
- **Test steps:**
  1. Switch date filter to "Last 30 Days".
- **Test input:** Range filter change
- **Expected result:** All KPI cards and charts recalculate to include only sessions within selected date window.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ANLY-010
- **Test ID:** ANLY-010
- **Module:** Analytics
- **Test condition:** Analytics data is completely isolated per user account.
- **Preconditions:** User A has 5 completed sessions; User B registers.
- **Test steps:**
  1. Log in as User B and view `/analytics`.
- **Test input:** Cross-user analytics check
- **Expected result:** User B analytics display 0 across all metrics; User A data is not visible.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### ANLY-011
- **Test ID:** ANLY-011
- **Module:** Analytics
- **Test condition:** Interview Readiness percentile estimates competitive standing realistically.
- **Preconditions:** User analytics summary loaded.
- **Test steps:**
  1. Inspect competitive readiness tier badge.
- **Test input:** Analytics summary
- **Expected result:** Shows realistic tier: "Top 25%", "Top 10%", or "Developing" based on overall average score.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ANLY-012
- **Test ID:** ANLY-012
- **Module:** Analytics
- **Test condition:** Analytics page is responsive across mobile, tablet, and desktop viewports.
- **Preconditions:** User on `/analytics`.
- **Test steps:**
  1. Test viewports: 1440px, 768px, 375px.
- **Test input:** Viewport resize
- **Expected result:** Charts and grids stack cleanly on smaller screens without horizontal overflow.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### ANLY-013
- **Test ID:** ANLY-013
- **Module:** Analytics
- **Test condition:** Average question response time calculated from answer timestamps.
- **Preconditions:** Session answers have recorded durations.
- **Test steps:**
  1. Inspect "Pace / Avg Time Per Question" metric.
- **Test input:** Question duration aggregation
- **Expected result:** Displays average answer time in seconds or minutes (e.g. "2m 15s").
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ANLY-014
- **Test ID:** ANLY-014
- **Module:** Analytics
- **Test condition:** Company-specific performance tab breaks down scores by target company.
- **Preconditions:** User has completed sessions for both Google and Amazon.
- **Test steps:**
  1. Switch to "By Company" breakdown tab.
- **Test input:** Company breakdown
- **Expected result:** Compares Google average score vs Amazon average score side by side.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### ANLY-015
- **Test ID:** ANLY-015
- **Module:** Analytics
- **Test condition:** Export Analytics summary generates JSON or printable report.
- **Preconditions:** User on `/analytics`.
- **Test steps:**
  1. Click "Export Analytics Data".
- **Test input:** Click Export
- **Expected result:** Downloads structured JSON summary of candidate performance metrics.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 13. RESUME MANAGEMENT

### RES-001
- **Test ID:** RES-001
- **Module:** Resume Management
- **Test condition:** Resume upload accepts PDF and text files.
- **Preconditions:** User is on `/resume` or profile upload section.
- **Test steps:**
  1. Upload mock PDF / text file.
- **Test input:** Resume file attachment
- **Expected result:** File accepted; upload progress displayed; file record stored in `user_resumes_${uid}`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### RES-002
- **Test ID:** RES-002
- **Module:** Resume Management
- **Test condition:** Resume parser extracts skills, education, and years of experience.
- **Preconditions:** Resume uploaded with known skills (Java, React, SQL, B.Tech).
- **Test steps:**
  1. Inspect parsed resume summary.
- **Test input:** Parsed resume object
- **Expected result:** Extracted skills list includes Java, React, SQL; education detected as B.Tech.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### RES-003
- **Test ID:** RES-003
- **Module:** Resume Management
- **Test condition:** Target role match score calculates percentage match against required skills.
- **Preconditions:** Target role requires [Algorithms, Java, System Design, SQL]; resume has 3 of 4.
- **Test steps:**
  1. View match score card.
- **Test input:** Resume match comparison
- **Expected result:** Match score displays `75%`; missing skill "System Design" highlighted.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### RES-004
- **Test ID:** RES-004
- **Module:** Resume Management
- **Test condition:** Missing skills recommendation suggests actionable preparation plans.
- **Preconditions:** Resume missing required skills for target company.
- **Test steps:**
  1. Inspect "Recommended Skills to Learn" list.
- **Test input:** Missing skills list
- **Expected result:** Recommends specific topics with CTA "Generate Practice Plan for Missing Skills".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### RES-005
- **Test ID:** RES-005
- **Module:** Resume Management
- **Test condition:** Delete resume removes resume record and resets match score.
- **Preconditions:** User has uploaded resume.
- **Test steps:**
  1. Click "Delete Resume" -> Confirm.
- **Test input:** Delete action
- **Expected result:** Resume removed from storage; match score resets to 0% / unanalyzed state.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### RES-006
- **Test ID:** RES-006
- **Module:** Resume Management
- **Test condition:** Multiple resumes supported with active primary resume selection.
- **Preconditions:** User uploads Resume 1 and Resume 2.
- **Test steps:**
  1. Set Resume 2 as active primary.
- **Test input:** Select primary resume
- **Expected result:** Resume 2 marked `isPrimary: true`; analytics and match score update to reflect Resume 2.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### RES-007
- **Test ID:** RES-007
- **Module:** Resume Management
- **Test condition:** Oversized file upload (> 10MB) is rejected with clear error.
- **Preconditions:** User attempts to upload 15MB file.
- **Test steps:**
  1. Select oversized file.
- **Test input:** 15MB file object
- **Expected result:** Upload blocked; error message "File size exceeds 10MB limit" displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### RES-008
- **Test ID:** RES-008
- **Module:** Resume Management
- **Test condition:** Unsupported file format (e.g. `.exe`, `.zip`) is rejected.
- **Preconditions:** User selects `.exe` file.
- **Test steps:**
  1. Attempt upload.
- **Test input:** Executable file
- **Expected result:** Upload blocked; error message "Please upload a PDF, DOCX, or TXT file" displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### RES-009
- **Test ID:** RES-009
- **Module:** Resume Management
- **Test condition:** Resume data is strictly isolated per user account.
- **Preconditions:** User A uploads resume; User B registers.
- **Test steps:**
  1. User B navigates to resume section.
- **Test input:** Cross-user resume check
- **Expected result:** User B has 0 resumes; User A's resume file and parsed skills are completely inaccessible.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### RES-010
- **Test ID:** RES-010
- **Module:** Resume Management
- **Test condition:** Resume-tailored question generator generates questions based on candidate projects.
- **Preconditions:** Parsed resume has project "Distributed Cache in Go".
- **Test steps:**
  1. Click "Generate Questions From Resume".
- **Test input:** Resume-based generation
- **Expected result:** Question generator synthesizes questions probing the candidate's Go cache project.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 14. NOTIFICATIONS

### NOTIF-001
- **Test ID:** NOTIF-001
- **Module:** Notifications
- **Test condition:** System generates notification when interview practice session is completed.
- **Preconditions:** User completes practice session.
- **Test steps:**
  1. Finish interview session.
  2. Inspect notification tray.
- **Test input:** Session completion
- **Expected result:** Notification created: "Interview Completed: You scored X% in Google SDE Mock"; links to evaluation.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### NOTIF-002
- **Test ID:** NOTIF-002
- **Module:** Notifications
- **Test condition:** System generates notification when preparation plan milestone is achieved.
- **Preconditions:** User completes all activities for a preparation plan day.
- **Test steps:**
  1. Complete day's activities.
- **Test input:** Plan milestone
- **Expected result:** Notification created: "Milestone Reached: Day X completed in your preparation roadmap!".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### NOTIF-003
- **Test ID:** NOTIF-003
- **Module:** Notifications
- **Test condition:** Unread notifications badge counter displays accurate unread count.
- **Preconditions:** User has 3 unread notifications.
- **Test steps:**
  1. Inspect notification bell icon in navigation header.
- **Test input:** 3 unread notifications
- **Expected result:** Red badge displays number "3".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### NOTIF-004
- **Test ID:** NOTIF-004
- **Module:** Notifications
- **Test condition:** Clicking a notification marks it as read and decrements badge counter.
- **Preconditions:** User has 3 unread notifications.
- **Test steps:**
  1. Click notification #1 in tray.
- **Test input:** Click notification
- **Expected result:** Notification #1 marked `read: true`; unread badge counter decrements to "2".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### NOTIF-005
- **Test ID:** NOTIF-005
- **Module:** Notifications
- **Test condition:** "Mark All as Read" marks all notifications read and clears badge counter.
- **Preconditions:** User has unread notifications.
- **Test steps:**
  1. Click "Mark All as Read" in notification dropdown.
- **Test input:** Click Mark All Read
- **Expected result:** All notifications set to `read: true`; badge counter disappears; UI reflects all-read state.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### NOTIF-006
- **Test ID:** NOTIF-006
- **Module:** Notifications
- **Test condition:** Clear / Delete all notifications removes all records.
- **Preconditions:** User has notifications.
- **Test steps:**
  1. Click "Clear All Notifications".
- **Test input:** Click Clear All
- **Expected result:** Notification list emptied; empty state "No notifications" displayed.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### NOTIF-007
- **Test ID:** NOTIF-007
- **Module:** Notifications
- **Test condition:** Notification click routes user to corresponding destination page.
- **Preconditions:** Notification links to `/evaluation/[id]`.
- **Test steps:**
  1. Click notification item.
- **Test input:** Click item
- **Expected result:** Browser navigates to the target evaluation or plan page.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### NOTIF-008
- **Test ID:** NOTIF-008
- **Module:** Notifications
- **Test condition:** Notifications are strictly isolated between different user accounts.
- **Preconditions:** User A receives notifications; User B registers.
- **Test steps:**
  1. User B logs in and checks notification bell.
- **Test input:** Cross-user notification check
- **Expected result:** User B has 0 notifications and no unread badge; User A notifications completely isolated.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### NOTIF-009
- **Test ID:** NOTIF-009
- **Module:** Notifications
- **Test condition:** Notifications persist across browser reloads.
- **Preconditions:** User has notifications in storage.
- **Test steps:**
  1. Reload browser (`F5`).
- **Test input:** Browser reload
- **Expected result:** Notifications and read states remain intact.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### NOTIF-010
- **Test ID:** NOTIF-010
- **Module:** Notifications
- **Test condition:** Toast banner appears on screen when real-time event occurs.
- **Preconditions:** User performs action triggering notification (e.g. Save question, finish interview).
- **Test steps:**
  1. Trigger event.
- **Test input:** Action event
- **Expected result:** Floating toast notification animates in top-right corner and auto-dismisses after 4 seconds.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 15. SETTINGS

### SET-001
- **Test ID:** SET-001
- **Module:** Settings
- **Test condition:** Google Gemini API key configuration tests, saves, and activates valid key.
- **Preconditions:** User is on `/settings`.
- **Test steps:**
  1. Enter valid API key string.
  2. Click "Verify Key" -> verify success.
  3. Click "Save".
- **Test input:** Valid API key
- **Expected result:** Key tested against Gemini ModelService; marked verified; saved to storage; status badge shows "Gemini API Active".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SET-002
- **Test ID:** SET-002
- **Module:** Settings
- **Test condition:** Invalid API key is rejected and NOT saved as successfully configured.
- **Preconditions:** User enters invalid or truncated API key.
- **Test steps:**
  1. Enter `AQ.invalidKey1234567890123456789012345`.
  2. Click "Save".
- **Test input:** Invalid API key
- **Expected result:** Validation fails; error message displayed; key is NOT marked verified; storage does not save invalid key as active.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SET-003
- **Test ID:** SET-003
- **Module:** Settings
- **Test condition:** Clearing API key switches MockMate cleanly to Curated Demo Mode.
- **Preconditions:** User has configured API key.
- **Test steps:**
  1. Click Trash / Clear Key button.
- **Test input:** Click Clear
- **Expected result:** Key removed from storage; status badge changes to "Curated Demo Mode (Offline)"; message confirms demo engine is active.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SET-004
- **Test ID:** SET-004
- **Module:** Settings
- **Test condition:** AI strictness persona setting persists to storage.
- **Preconditions:** User is on `/settings`.
- **Test steps:**
  1. Select "Bar Raiser (Strict FAANG Grade)".
  2. Click Save -> reload page.
- **Test input:** Strictness = "Bar Raiser"
- **Expected result:** Value saved in `mockmate_ai_strictness`; persists across reloads; used by evaluation engine.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### SET-005
- **Test ID:** SET-005
- **Module:** Settings
- **Test condition:** AI voice speech rate setting persists to storage.
- **Preconditions:** User is on `/settings`.
- **Test steps:**
  1. Select "0.9x (Deliberate & Clear)".
  2. Click Save -> reload page.
- **Test input:** Voice speed = "0.9x"
- **Expected result:** Value saved in `mockmate_voice_speed`; persists across reloads; applied in video interview speech.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### SET-006
- **Test ID:** SET-006
- **Module:** Settings
- **Test condition:** Reset Demo Prototype Data requires explicit modal confirmation.
- **Preconditions:** User is on `/settings`.
- **Test steps:**
  1. Click "Reset Demo Prototype Data...".
- **Test input:** Click Reset
- **Expected result:** Confirmation modal appears warning of permanent data wipe; requires clicking "Yes, Reset All Data".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SET-007
- **Test ID:** SET-007
- **Module:** Settings
- **Test condition:** Confirming reset wipes custom records and restores default seed baseline.
- **Preconditions:** User confirms prototype reset in modal.
- **Test steps:**
  1. Click "Yes, Reset All Data".
- **Test input:** Confirm reset
- **Expected result:** `storage.clearAll()` executed; demo user logged in; seed datasets re-initialized; page reloaded cleanly.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SET-008
- **Test ID:** SET-008
- **Module:** Settings
- **Test condition:** Dark mode / theme toggle updates document styling attributes.
- **Preconditions:** User is on `/settings`.
- **Test steps:**
  1. Inspect theme preference selector.
- **Test input:** Theme option inspection
- **Expected result:** Theme preference saved; interface styling maintains high-contrast neutral backgrounds and emerald accents.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### SET-009
- **Test ID:** SET-009
- **Module:** Settings
- **Test condition:** API key input field masks characters by default for privacy.
- **Preconditions:** User inspects API key input on `/settings`.
- **Test steps:**
  1. Check input `type` attribute.
- **Test input:** Input inspection
- **Expected result:** `type="password"`; typed API key characters are masked to prevent shoulder surfing.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### SET-010
- **Test ID:** SET-010
- **Module:** Settings
- **Test condition:** Link to Google AI Studio opens in new tab with secure rel attributes.
- **Preconditions:** User on `/settings`.
- **Test steps:**
  1. Inspect "Create API key in Google AI Studio ↗" link.
- **Test input:** Link inspection
- **Expected result:** `target="_blank"`, `rel="noreferrer"`; points to `https://aistudio.google.com/app/apikey`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 16. CROSS-MODULE INTEGRATION

### XMOD-001
- **Test ID:** XMOD-001
- **Module:** Cross-Module Integration
- **Test condition:** Completing practice session updates Preparation Plan, Interview History, and Dashboard.
- **Preconditions:** Candidate starts practice session linked to active preparation plan.
- **Test steps:**
  1. Submit all answers and finish session.
  2. Inspect `/preparation-plans`, `/history`, and `/dashboard`.
- **Test input:** Plan-linked session completion
- **Expected result:**
  1. Plan activity marked completed and plan percentage increases.
  2. Session recorded in History with matching score and timestamp.
  3. Dashboard KPI metrics incremented and weekly trend updated.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### XMOD-002
- **Test ID:** XMOD-002
- **Module:** Cross-Module Integration
- **Test condition:** Question generated in Question Generator can be saved and practiced in Interview Practice.
- **Preconditions:** User generates custom question in Question Generator.
- **Test steps:**
  1. Click "Save to Bank".
  2. Navigate to `/practice` -> select custom question bank track.
- **Test input:** Save and practice
- **Expected result:** Saved question appears in practice session with identical text, tags, and category.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### XMOD-003
- **Test ID:** XMOD-003
- **Module:** Cross-Module Integration
- **Test condition:** Changing Target Company in Profile updates default selections in Generator, Practice, and Plans.
- **Preconditions:** User changes Target Company from Google to Amazon in `/profile`.
- **Test steps:**
  1. Navigate to `/question-generator` -> check default company.
  2. Navigate to `/practice` -> check default company.
  3. Navigate to `/preparation-plans` -> check default company.
- **Test input:** Profile company change to "Amazon"
- **Expected result:** All three modules default their company selector to "Amazon".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### XMOD-004
- **Test ID:** XMOD-004
- **Module:** Cross-Module Integration
- **Test condition:** Deleting an interview session in History recalculates Dashboard metrics and Analytics.
- **Preconditions:** User has 2 completed sessions (scores 60% and 80%).
- **Test steps:**
  1. Delete the 60% session in `/history`.
  2. Inspect `/dashboard` and `/analytics`.
- **Test input:** Session deletion
- **Expected result:** Completed Interviews = 1; Average Score updates from 70% to 80%; deleted session completely removed from trend charts.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### XMOD-005
- **Test ID:** XMOD-005
- **Module:** Cross-Module Integration
- **Test condition:** Diagnostic report recommendation button generates targeted preparation plan.
- **Preconditions:** Candidate finishes evaluation with identified weakness in "System Design".
- **Test steps:**
  1. Click "Generate Roadmap for Weak Areas" on evaluation report.
- **Test input:** Click roadmap CTA
- **Expected result:** Routes to `/preparation-plans` with System Design prep plan pre-configured.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### XMOD-006
- **Test ID:** XMOD-006
- **Module:** Cross-Module Integration
- **Test condition:** Resume upload extracts skills that automatically populate Profile skills list.
- **Preconditions:** User uploads resume with skills [Kotlin, Android, Coroutines].
- **Test steps:**
  1. Confirm resume skills import.
  2. Inspect `/profile`.
- **Test input:** Resume import
- **Expected result:** Kotlin, Android, Coroutines added to user profile skills list.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### XMOD-007
- **Test ID:** XMOD-007
- **Module:** Cross-Module Integration
- **Test condition:** AppShell navigation maintains active route highlight and breadcrumb across all pages.
- **Preconditions:** User navigates through all primary routes.
- **Test steps:**
  1. Click each sidebar item: Dashboard, Practice, Question Generator, Plans, History, Analytics, Profile, Settings.
- **Test input:** Navigation route clicks
- **Expected result:** Correct sidebar item highlighted with emerald accent; page title and breadcrumb match current URL.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### XMOD-008
- **Test ID:** XMOD-008
- **Module:** Cross-Module Integration
- **Test condition:** Active session alert in header reflects state across all pages.
- **Preconditions:** Practice session is in progress.
- **Test steps:**
  1. Navigate to `/analytics`, `/profile`, `/preparation-plans`.
- **Test input:** Multi-page check
- **Expected result:** Header shows active session pill: "Interview Active (XXm remaining)"; clicking returns to practice.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### XMOD-009
- **Test ID:** XMOD-009
- **Module:** Cross-Module Integration
- **Test condition:** Reset Prototype Data in Settings resets datasets across all modules simultaneously.
- **Preconditions:** User customized profile, created plans, completed sessions, and uploaded resumes.
- **Test steps:**
  1. Execute reset in `/settings`.
- **Test input:** Prototype reset
- **Expected result:** Plans, sessions, history, custom questions, and resumes wiped simultaneously; all pages show clean seed state.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### XMOD-010
- **Test ID:** XMOD-010
- **Module:** Cross-Module Integration
- **Test condition:** Notification trigger on plan completion routes candidate to final certificate / review.
- **Preconditions:** Plan reaches 100% completion.
- **Test steps:**
  1. Click completion notification.
- **Test input:** Click notification
- **Expected result:** Opens plan summary displaying 100% completion badge and interview readiness certificate.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### XMOD-011
- **Test ID:** XMOD-011
- **Module:** Cross-Module Integration
- **Test condition:** Question Generator allows direct send to active preparation plan.
- **Preconditions:** User generates new question.
- **Test steps:**
  1. Click "Add to Active Plan".
- **Test input:** Add to plan action
- **Expected result:** Question appended to today's activity in the active preparation roadmap.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### XMOD-012
- **Test ID:** XMOD-012
- **Module:** Cross-Module Integration
- **Test condition:** Onboarding flow initializes profile, target company, and first preparation plan.
- **Preconditions:** Newly registered user completes `/onboarding`.
- **Test steps:**
  1. Select target company, role, experience, and target date.
  2. Complete onboarding.
- **Test input:** Onboarding submission
- **Expected result:** User profile configured; initial preparation roadmap created; user routed to `/dashboard`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### XMOD-013
- **Test ID:** XMOD-013
- **Module:** Cross-Module Integration
- **Test condition:** In-progress session does not leak questions or answers into History before completion.
- **Preconditions:** Session is in progress on Question 2.
- **Test steps:**
  1. Check `/history` in another tab.
- **Test input:** Tab cross-check
- **Expected result:** Unfinished session does NOT appear in completed history list.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### XMOD-014
- **Test ID:** XMOD-014
- **Module:** Cross-Module Integration
- **Test condition:** Retaking an interview session creates a distinct new history record without overwriting original.
- **Preconditions:** User retakes a previous interview session.
- **Test steps:**
  1. Complete retake session.
  2. Inspect `/history`.
- **Test input:** Retake session completion
- **Expected result:** Two separate history records exist: original attempt and new attempt with distinct timestamps and scores.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### XMOD-015
- **Test ID:** XMOD-015
- **Module:** Cross-Module Integration
- **Test condition:** Global search palette (`Ctrl+K` / `Cmd+K`) searches across questions, plans, and companies.
- **Preconditions:** User presses `Ctrl+K`.
- **Test steps:**
  1. Type "HashMap" in command palette.
- **Test input:** Search query: "HashMap"
- **Expected result:** Search results list matching questions, roadmap activities, and company topics; clicking result navigates directly.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

---

## 17. DATA PERSISTENCE AND ACCOUNT ISOLATION

### DATA-001
- **Test ID:** DATA-001
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Storage keys are strictly namespaced per user ID for non-demo users.
- **Preconditions:** User with ID `user_abc_123` registers and creates data.
- **Test steps:**
  1. Inspect `localStorage` keys.
- **Test input:** Storage inspection
- **Expected result:** Data stored under `user_sessions_user_abc_123`, `user_plans_user_abc_123`, `user_resumes_user_abc_123`; never pollutes shared default keys.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DATA-002
- **Test ID:** DATA-002
- **Module:** Data Persistence and Account Isolation
- **Test condition:** User A logout followed by User B login demonstrates complete dataset isolation.
- **Preconditions:** User A has 3 sessions and 1 plan. User B is freshly registered.
- **Test steps:**
  1. Log out User A.
  2. Log in User B.
  3. Inspect sessions and plans.
- **Test input:** User switch
- **Expected result:** User B has 0 sessions and 0 plans; zero data from User A is accessible.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DATA-003
- **Test ID:** DATA-003
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Logging back into User A restores all of User A's data intact.
- **Preconditions:** User B logs out; User A logs back in.
- **Test steps:**
  1. Authenticate as User A.
  2. Inspect sessions and plans.
- **Test input:** Re-authenticate User A
- **Expected result:** All 3 sessions and 1 plan for User A are restored completely.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DATA-004
- **Test ID:** DATA-004
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Demo user (`user_demo_01`) uses dedicated seed dataset without affecting custom accounts.
- **Preconditions:** Evaluator uses 1-Click Demo Login.
- **Test steps:**
  1. Inspect demo user datasets.
- **Test input:** Demo user login
- **Expected result:** Scoped to `interview_sessions_demo` / `preparation_plans_demo`; custom registered accounts remain completely isolated.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DATA-005
- **Test ID:** DATA-005
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Corrupted JSON string in storage is handled gracefully without crashing app.
- **Preconditions:** A storage key is manually injected with invalid string `"{ corrupt json ... "`.
- **Test steps:**
  1. Call `storage.get()` on corrupted key.
- **Test input:** Corrupted JSON string
- **Expected result:** Catches parse error; returns provided fallback default (e.g. `[]` or `null`); application does not crash.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DATA-006
- **Test ID:** DATA-006
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Storage quota exceeded condition is caught and reported to user.
- **Preconditions:** Local storage quota reached.
- **Test steps:**
  1. Attempt to save large payload.
- **Test input:** Quota exceed trigger
- **Expected result:** Catches `QuotaExceededError`; warns user that local storage is full; prevents silent state corruption.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DATA-007
- **Test ID:** DATA-007
- **Module:** Data Persistence and Account Isolation
- **Test condition:** User profile record stores ISO creation and update timestamps.
- **Preconditions:** User record created/updated.
- **Test steps:**
  1. Inspect user record object in storage.
- **Test input:** User record inspection
- **Expected result:** Contains valid ISO-8601 strings for `createdAt` and `updatedAt`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DATA-008
- **Test ID:** DATA-008
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Data migration helper initializes missing fields when schemas are updated.
- **Preconditions:** Legacy session object lacks `configuredDurationMinutes`.
- **Test steps:**
  1. Load session through `interviewService.getSessions()`.
- **Test input:** Legacy session object
- **Expected result:** Service provides default fallback (e.g. 15 minutes) without crashing or returning undefined.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DATA-009
- **Test ID:** DATA-009
- **Module:** Data Persistence and Account Isolation
- **Test condition:** `clearAll()` wipes only MockMate-namespaced keys and preserves unrelated origin keys.
- **Preconditions:** LocalStorage contains `mockmate_*` keys and `unrelated_app_key`.
- **Test steps:**
  1. Execute `storage.clearAll()`.
- **Test input:** Selective clear
- **Expected result:** MockMate keys cleared; `unrelated_app_key` untouched.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DATA-010
- **Test ID:** DATA-010
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Multi-tab storage sync updates active session state when modified in another tab.
- **Preconditions:** User has MockMate open in two browser tabs.
- **Test steps:**
  1. Complete interview in Tab 1.
  2. Inspect Dashboard in Tab 2.
- **Test input:** Multi-tab storage event
- **Expected result:** Storage event listener detects change; Tab 2 dashboard updates without requiring manual hard reload.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### DATA-011
- **Test ID:** DATA-011
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Session draft answer auto-saves to storage every 10 seconds.
- **Preconditions:** Candidate typing long answer in practice session.
- **Test steps:**
  1. Type answer draft; wait 10 seconds.
  2. Inspect storage record.
- **Test input:** Auto-save interval
- **Expected result:** Draft answer persisted to session working draft in storage.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### DATA-012
- **Test ID:** DATA-012
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Offline mode retains full read/write functionality with local storage persistence.
- **Preconditions:** Browser set to Offline mode in DevTools.
- **Test steps:**
  1. Complete practice session in offline demo mode.
- **Test input:** Offline execution
- **Expected result:** Practice session completes, evaluates locally, and saves to storage without network errors.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### DATA-013
- **Test ID:** DATA-013
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Data export downloads full user JSON archive.
- **Preconditions:** User requests data export in Settings.
- **Test steps:**
  1. Click "Export My Data".
- **Test input:** Click Export
- **Expected result:** Downloads structured JSON file containing user profile, plans, sessions, and history.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### DATA-014
- **Test ID:** DATA-014
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Data import restores valid MockMate archive into active account.
- **Preconditions:** User uploads valid MockMate data export JSON.
- **Test steps:**
  1. Upload backup archive and confirm import.
- **Test input:** Valid JSON archive
- **Expected result:** Validates schema; restores sessions and plans into current user's namespace.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P2

### DATA-015
- **Test ID:** DATA-015
- **Module:** Data Persistence and Account Isolation
- **Test condition:** Account deletion permanently removes all associated namespaced storage keys.
- **Preconditions:** User requests account deletion in settings.
- **Test steps:**
  1. Confirm account deletion.
- **Test input:** Delete account confirmation
- **Expected result:** User removed from registry; all `user_*_${uid}` keys destroyed; session terminated; redirects to `/register`.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

---

## 18. SECURITY AND VALIDATION

### SEC-001
- **Test ID:** SEC-001
- **Module:** Security and Validation
- **Test condition:** Client-side password hashing is clearly documented as demonstration-only.
- **Preconditions:** Inspect authentication code and documentation.
- **Test steps:**
  1. Review `authService.ts` and documentation artifacts.
- **Test input:** Code review
- **Expected result:** Documentation explicitly states that client-side hashing is for prototype demonstration only and not production grade.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-002
- **Test ID:** SEC-002
- **Module:** Security and Validation
- **Test condition:** API keys are never leaked in error messages, URLs, or console logs.
- **Preconditions:** Trigger API key validation error or network failure.
- **Test steps:**
  1. Inspect network tab, console logs, and UI error banners.
- **Test input:** Error response inspection
- **Expected result:** API key string is NEVER printed in console, error messages, or network URLs; only masked hint (e.g. `AQ••••••••`) permitted.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-003
- **Test ID:** SEC-003
- **Module:** Security and Validation
- **Test condition:** HTML and script tag injection in answer inputs is sanitized against XSS.
- **Preconditions:** Candidate inputs malicious script tag in answer editor.
- **Test steps:**
  1. Submit `<script>alert('xss')</script><b>Bold Answer</b>`.
  2. Inspect rendered evaluation view.
- **Test input:** Malicious XSS payload
- **Expected result:** Script is sanitized/escaped; no JavaScript execution; safe text rendered.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-004
- **Test ID:** SEC-004
- **Module:** Security and Validation
- **Test condition:** Prototype reset confirmation requires deliberate user confirmation.
- **Preconditions:** Reset data button clicked.
- **Test steps:**
  1. Verify modal cannot be triggered or submitted by accidental keypress without explicit confirmation button click.
- **Test input:** Reset trigger
- **Expected result:** Destructive action protected by explicit modal confirmation dialog.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-005
- **Test ID:** SEC-005
- **Module:** Security and Validation
- **Test condition:** Registration name field validates length and prevents whitespace-only names.
- **Preconditions:** Register form input.
- **Test steps:**
  1. Submit name: `"   "`.
- **Test input:** Whitespace name
- **Expected result:** Registration blocked; error: "Name is required".
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-006
- **Test ID:** SEC-006
- **Module:** Security and Validation
- **Test condition:** Email format validation enforces standard RFC email patterns.
- **Preconditions:** Register form email input.
- **Test steps:**
  1. Submit emails: `user@`, `@domain.com`, `user@domain`, `user name@domain.com`.
- **Test input:** Invalid email patterns
- **Expected result:** All invalid patterns blocked with email validation error.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-007
- **Test ID:** SEC-007
- **Module:** Security and Validation
- **Test condition:** Password confirmation check enforces strict string equality.
- **Preconditions:** Register form password inputs.
- **Test steps:**
  1. Enter password `Pass123!` and confirm password `pass123!`.
- **Test input:** Case-different passwords
- **Expected result:** Mismatch error triggered (case sensitivity enforced).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-008
- **Test ID:** SEC-008
- **Module:** Security and Validation
- **Test condition:** Question count input validates numeric type and rejects non-integer strings.
- **Preconditions:** Question count input.
- **Test steps:**
  1. Submit count: `"abc"`, `3.14`, `-5`.
- **Test input:** Non-integer counts
- **Expected result:** Validation error triggers; non-integer rejected; enforced to positive integer 1-10.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-009
- **Test ID:** SEC-009
- **Module:** Security and Validation
- **Test condition:** Duration input validates numeric type and rejects non-integer strings.
- **Preconditions:** Duration input.
- **Test steps:**
  1. Submit duration: `"fast"`, `-10`, `0`.
- **Test input:** Invalid durations
- **Expected result:** Validation error triggers; enforced to positive integer between 5 and 90.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-010
- **Test ID:** SEC-010
- **Module:** Security and Validation
- **Test condition:** Score values are strictly bounded between 0 and 100.
- **Preconditions:** Evaluation engine output.
- **Test steps:**
  1. Test extreme answers (hyper-inflated vs zero).
- **Test input:** Boundary evaluation
- **Expected result:** Computed score is always `>= 0` and `<= 100`; never negative, never > 100.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-011
- **Test ID:** SEC-011
- **Module:** Security and Validation
- **Test condition:** Cross-site navigation links use `rel="noreferrer"` to prevent referrer leakage.
- **Preconditions:** External documentation links on `/settings` or `/practice`.
- **Test steps:**
  1. Inspect external `<a>` tags.
- **Test input:** HTML inspection
- **Expected result:** All external links include `target="_blank"` and `rel="noreferrer"` (or `rel="noopener noreferrer"`).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### SEC-012
- **Test ID:** SEC-012
- **Module:** Security and Validation
- **Test condition:** User cannot access or modify another user's session by tampering with URL IDs.
- **Preconditions:** User B is logged in; attempts to access `/evaluation/[sessionId_belonging_to_User_A]`.
- **Test steps:**
  1. User B navigates to User A's session URL.
- **Test input:** Cross-user URL access
- **Expected result:** Application blocks access; returns "Session not found" or "Unauthorized access"; User A's data not leaked.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-013
- **Test ID:** SEC-013
- **Module:** Security and Validation
- **Test condition:** Server API routes reject non-POST methods when POST is required.
- **Preconditions:** Send GET or PUT request to `POST /api/gemini/generate`.
- **Test steps:**
  1. Send `GET /api/gemini/generate`.
- **Test input:** HTTP GET request
- **Expected result:** Returns HTTP 405 Method Not Allowed (or standard Next.js method rejection).
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P1

### SEC-014
- **Test ID:** SEC-014
- **Module:** Security and Validation
- **Test condition:** Server API routes validate request body JSON and reject malformed payloads.
- **Preconditions:** Send invalid JSON body to `/api/gemini/validate`.
- **Test steps:**
  1. Send payload `"{ broken json"`.
- **Test input:** Malformed JSON payload
- **Expected result:** Route handles error gracefully; returns HTTP 400 with structured JSON error; does not crash server process.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

### SEC-015
- **Test ID:** SEC-015
- **Module:** Security and Validation
- **Test condition:** Browser console does not output sensitive passwords, full API keys, or raw tokens.
- **Preconditions:** Candidate completes registration, login, API key save, and interview practice.
- **Test steps:**
  1. Inspect browser DevTools Console throughout workflows.
- **Test input:** Console log inspection
- **Expected result:** Zero instances of passwords, full Gemini API keys, or private auth tokens printed to the console.
- **Actual result:** Specification Baseline Defined
- **Status:** BASELINE
- **Priority:** P0

---
*(End of Authoritative QA Test Baseline — Version 1.0.0 — Total Test Cases: 215)*
