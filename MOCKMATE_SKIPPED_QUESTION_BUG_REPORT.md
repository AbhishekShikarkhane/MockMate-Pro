# MockMate Prototype — Skipped Question Scoring Bug Audit & Verification Report

**Date:** 2026-11-29  
**Scope:** End-to-end investigation, resolution, and verification of skipped interview question scoring, evaluation routing, history display, and analytics isolation.  
**Protected Baseline SHA-256:** `5928434b1582e2d49a3d3d945278dfcab7ccf9bb26476dafe16ef299b89debc9` (Verified INTACT across 260 baseline specifications in `QA_TEST_BASELINE.md`)

---

## 1. Executive Summary

- **Final Status:** `PASS` across all skipped-question unit tests (`12/12`), live browser E2E skipped verification (`17/17`), live Gemini API verification (`8/8`), QA baseline integrity (`260` specifications, unchanged SHA-256), and all executed module regression suites.
- **Root Problem:** Skipping an interview question could display an inherited score such as **88%** (or a fabricated **`0%` / `Skipped (0%)`** evaluation state) due to fallback UI indexing, fallback from individual question scores to session `overallScore`, and running the local evaluation engine on empty skipped submissions.

---

## 2. Root Causes Identified

1. **Evaluation Report UI Fallback to Session `overallScore` & Positional Array Indexing** ([src/app/evaluation/[id]/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/evaluation/%5Bid%5D/page.tsx)):
   - `session.answers[selectedAnswerIndex]` indexed into the sparse `answers` array by position rather than matching `session.questions` strictly by `questionId`.
   - `scoreOutOf10` computed `(currentAnswer?.score ?? overallScore) / 10`, causing any skipped/unscored question with `score: null | undefined` and no `aiEvaluation` to inherit the session's `overallScore` (for example, `88%` -> `8.8 / 10`).
   - Tabs rendered `Q{idx + 1} ({ans.score ?? 0}%)` and question details displayed `Score: ... / 10 (0%)`, `Off-Topic / Irrelevant`, `Needs Correction`, and `Local Validation Gate` badges for skipped questions.
2. **Interview History Cross-Question Fallback & `Skipped (0%)` Badge** ([src/app/history/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/history/page.tsx)):
   - Question breakdown used `.find((a) => a.questionId === q.id) || selectedSessionForDetails.answers?.[idx]`, allowing an answered question's score (e.g., `88%`) to bleed onto a preceding skipped/unrecorded question when `answers` indices shifted.
   - Skipped badges rendered `"Skipped (0%)"` and the details drawer header counted skipped entries in `answers.length` as `"answered questions"`.
3. **Evaluation Triggered on Empty Skipped Submissions** ([src/lib/services/interviewService.ts](file:///e:/Projects/MockMate%20Prototype/src/lib/services/interviewService.ts)):
   - When `submitAnswer` was invoked with an empty string (`isSkipped === true`), Gemini was bypassed, but `evaluateAnswerLocally` still ran, attaching an `AIAnswerEvaluation` payload with `score: 0`, omitting `status: "SKIPPED"`, and adding skip time to `durationSeconds`.
4. **Analytics Positional Fallback & Mixed Progress Signals** ([src/lib/services/analyticsService.ts](file:///e:/Projects/MockMate%20Prototype/src/lib/services/analyticsService.ts)):
   - `skillMap` calculation used `.find((a) => a.questionId === q.id) || s.answers?.[qIdx]`, risking score attribution from answered questions onto skipped/missing question tags.

---

## 3. Changes Implemented

| File | Key Changes | Link |
| :--- | :--- | :--- |
| TypeScript Domain Models | Added `QuestionAttemptStatus = 'ANSWERED' \| 'SKIPPED' \| 'PENDING'`; updated `InterviewAnswer.score?: number \| null` and `status?: QuestionAttemptStatus`; added `sessionProgressQuestions`, `evaluatedQuestionsCount`, and `sessionProgressRate` to `AnalyticsSummary`. | [src/types/index.ts](file:///e:/Projects/MockMate%20Prototype/src/types/index.ts) |
| Interview Session Service | Added explicit `skipQuestion(sessionId, questionIndex)` storing `{ answer: "", skipped: true, status: "SKIPPED", timeSpentSeconds: 0, score: null, aiEvaluation: undefined }`; updated `submitAnswer` to short-circuit empty/whitespace skips directly to `skipQuestion` without calling Gemini or `evaluationEngine` and without incrementing `durationSeconds`; updated `finishSession` to normalize skipped records (`score: null`, `aiEvaluation: undefined`) and exclude skipped items from `overallScore` numerator/denominator. | [src/lib/services/interviewService.ts](file:///e:/Projects/MockMate%20Prototype/src/lib/services/interviewService.ts) |
| Practice & Video Flows | Updated `handleSkipQuestion` and `submitAllPendingAnswers` to call `skipQuestion` directly and read latest persisted session state via `getSessionById` instead of stale React state. | [src/app/practice/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/practice/page.tsx), [src/app/video-interview/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/video-interview/page.tsx) |
| Evaluation Report UI | Aligned tabs and detail views strictly to `session.questions` matched by `questionId`; removed `overallScore` fallback on `scoreOutOf10`; rendered `Q{idx + 1} (Skipped)` tabs and dedicated `Status: Skipped` / `Not Evaluated — Excluded from Score & Skill Mastery` panel while preserving Retry & Model Response; updated hero counts (`X answered • Y skipped`) and radar metrics to use evaluated answers. | [src/app/evaluation/[id]/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/evaluation/%5Bid%5D/page.tsx) |
| Interview History UI | Removed `answers?.[idx]` fallback; rendered **`Status: Skipped`** instead of `"Skipped (0%)"`; excluded all-skipped completed sessions from Header `Average Score`; fixed drawer header count to distinguish answered questions from skipped count; hid evaluation concept panels for skipped questions. | [src/app/history/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/history/page.tsx) |
| Analytics Service & UI | Removed `answers?.[qIdx]` fallback in skill breakdown; hardened `averageValidScores` and `answeredQuestions` against `skipped`, `status === "SKIPPED"`, and `null` scores; excluded all-skipped completed sessions from `overallAverageScore` and `weeklyTrend`; exposed separated `sessionProgressQuestions`, `evaluatedQuestionsCount`, and `sessionProgressRate` in KPI metadata. | [src/lib/services/analyticsService.ts](file:///e:/Projects/MockMate%20Prototype/src/lib/services/analyticsService.ts), [src/app/analytics/page.tsx](file:///e:/Projects/MockMate%20Prototype/src/app/analytics/page.tsx) |
| Test Suites | Added 12 targeted tests in `scripts/test-skipped-questions.ts` and live E2E browser audit `scripts/verify-skipped-questions-browser.mjs`; updated non-baseline `SUP-VID-13` for `score === null`; updated `EVAL-007` test runner input to use a genuine irrelevant non-skipped answer per `QA_TEST_BASELINE.md`. | [scripts/test-skipped-questions.ts](file:///e:/Projects/MockMate%20Prototype/scripts/test-skipped-questions.ts), [scripts/verify-skipped-questions-browser.mjs](file:///e:/Projects/MockMate%20Prototype/scripts/verify-skipped-questions-browser.mjs) |

---

## 4. Verification Matrix

All tests reported below were executed directly against the repository and running `http://localhost:3001` development server.

| Check / Suite | Scope | Result | Status |
| :--- | :--- | :--- | :--- |
| `npx.cmd tsx scripts/verify-baseline-integrity.ts` | Protected `QA_TEST_BASELINE.md` SHA-256 verification | `260` cases intact; SHA-256 unchanged | `PASS` |
| `npx.cmd tsx scripts/test-skipped-questions.ts` | `SKIP-001` through `SKIP-012` (0 Gemini/engine calls, `score: null`, `status: 'SKIPPED'`, analytics exclusion, index-bleed prevention, legacy skip compatibility, retry flow, genuine `0%` differentiation) | `12/12 PASSED` | `PASS` |
| `node scripts/verify-skipped-questions-browser.mjs` | Live browser 5-question Practice session (`Q1` answered, `Q2`/`Q3` skipped, `Q4` answered, `Q5` skipped -> `/evaluation/[id]` -> reload -> `/history` drawer -> `/analytics`) with network monitoring proving **0** `/api/gemini/evaluate` requests during skips and conclusion | `17/17 PASSED` (`0` page errors) | `PASS` |
| `npx.cmd tsx scripts/test-live-gemini-api.ts` | Real server-side Gemini API evaluation integration & validation gates | `8/8 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-interview-practice-audit.ts` | Practice workflow baseline (`INT-001`..`INT-025`) | `25/25 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-video-interview-audit.ts` | Video Interview baseline (`VID-001`..`VID-010`) + Supplementary (`SUP-VID-01`..`22`) | `32/32 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-evaluation-audit.ts` | Evaluation Engine baseline (`EVAL-001`..`EVAL-025`) | `25/25 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-evaluation-supplementary.ts` | Evaluation edge cases (`SUP-EVAL-01`..`23`) | `23/23 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-score-calculations.ts` | Score averages, denominators, genuine zero & skipped exclusions | `9/9 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-history-audit.ts` | History baseline (`HIST-001`..`HIST-010`) + Supplementary (`SUP-HIST-01`..`04`) | `14/14 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-analytics-audit.ts` | Analytics baseline (`ANLY-001`..`ANLY-015`: `15/15`) + inline `SUP-ANLY`: `4/4` | `19/19 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-analytics-supplementary.ts` | Analytics multi-factor & isolation supplementary (`SUP-ANLY-01`..`10`) | `10/10 PASSED` | `PASS` |
| `npx.cmd tsx scripts/test-dashboard-edge-cases.ts` | Dashboard metrics & edge-case aggregation (`EC-01`..`12`) | `12/12 PASSED` | `PASS` |
| `node scripts/verify-interview-practice-browser.mjs` | Practice real-browser audit (`INT` UI + responsive viewports) | `15/15 PASSED` | `PASS` |
| `node scripts/verify-history-browser.mjs` | History real-browser audit (desktop/tablet/mobile/drawer/isolation) | `17/17 PASSED` | `PASS` |
| `node scripts/verify-analytics-browser.mjs` | Analytics real-browser audit (KPIs, filters, charts, export, responsive) | `28/28 PASSED` | `PASS` |

---

## 5. Captured Verification Screenshots

- Evaluation Report (`Q2 (Skipped)` displaying `Status: Skipped`): `screenshots/skipped-01-eval-q2-skipped.png`
- Evaluation Report (`Q1` answered tab): `screenshots/skipped-02-eval-q1-answered.png`
- Interview History Slide-Over Drawer (`Status: Skipped` badges & separated answered/skipped summary): `screenshots/skipped-03-history-drawer.png`
- Analytics Dashboard KPI Separation (`evaluated` vs `skipped` & session progress): `screenshots/skipped-04-analytics.png`
