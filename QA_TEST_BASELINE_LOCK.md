# QA TEST BASELINE LOCK & INTEGRITY SPECIFICATION

**Project:** MockMate Prototype  
**Baseline Version:** `1.0.0`  
**Creation Date:** `2026-11-24`  
**Last Integrity Verification Date:** `2026-11-24`  
**Verification Status:** `LOCKED & VERIFIED`

---

## 1. INTEGRITY FINGERPRINT
- **Target File:** `QA_TEST_BASELINE.md`
- **Total Test Cases:** 260
- **SHA-256 Checksum:** `5928434b1582e2d49a3d3d945278dfcab7ccf9bb26476dafe16ef299b89debc9`

---

## 2. MODULE TEST ID RANGES

| Module | ID Prefix | Range | Total Cases |
|---|---|---|---|
| 1. Authentication | `AUTH` | `AUTH-001` - `AUTH-015` | 15 |
| 2. Dashboard | `DASH` | `DASH-001` - `DASH-015` | 15 |
| 3. Profile | `PROF` | `PROF-001` - `PROF-010` | 10 |
| 4. Companies | `COMP` | `COMP-001` - `COMP-010` | 10 |
| 5. Job Roles | `ROLE` | `ROLE-001` - `ROLE-010` | 10 |
| 6. AI Question Generator | `QGEN` | `QGEN-001` - `QGEN-020` | 20 |
| 7. Preparation Plans | `PLAN` | `PLAN-001` - `PLAN-020` | 20 |
| 8. Interview Practice | `INT` | `INT-001` - `INT-025` | 25 |
| 9. AI Video Interview | `VID` | `VID-001` - `VID-010` | 10 |
| 10. Answer Evaluation | `EVAL` | `EVAL-001` - `EVAL-025` | 25 |
| 11. Interview History | `HIST` | `HIST-001` - `HIST-010` | 10 |
| 12. Analytics | `ANLY` | `ANLY-001` - `ANLY-015` | 15 |
| 13. Resume Management | `RES` | `RES-001` - `RES-010` | 10 |
| 14. Notifications | `NOTIF` | `NOTIF-001` - `NOTIF-010` | 10 |
| 15. Settings | `SET` | `SET-001` - `SET-010` | 10 |
| 16. Cross-Module Integration | `XMOD` | `XMOD-001` - `XMOD-015` | 15 |
| 17. Data Persistence & Isolation | `DATA` | `DATA-001` - `DATA-015` | 15 |
| 18. Security & Validation | `SEC` | `SEC-001` - `SEC-015` | 15 |
| **TOTAL** | — | — | **260** |

---

## 3. STRICT IMMUTABILITY RULES
1. **Zero Weakening Rule:** No test condition, step, input, or expected result in `QA_TEST_BASELINE.md` may ever be modified, weakened, or removed to accommodate failing code.
2. **Read-Only Status:** `QA_TEST_BASELINE.md` must be treated as strictly read-only during all standard development, bug fixing, and refactoring tasks.
3. **Execution Separation:** Actual results, pass/fail status, and diagnostic logs belong strictly in `QA_TEST_EXECUTION_REPORT.md` and must never overwrite the baseline.
4. **Mandatory Integrity Check:** The script `scripts/verify-baseline-integrity.ts` must be executed before and after every testing run. Any mismatch in checksum or test count immediately halts development.
5. **No Script Modification:** Automated testing tools and test runners are explicitly prohibited from mutating `QA_TEST_BASELINE.md`.

---

## 4. AUTHORIZED CHANGE PROCEDURE
Modifications to `QA_TEST_BASELINE.md` are permitted **ONLY** when all of the following conditions are satisfied:
1. A formal proposal is logged in `QA_TEST_CHANGE_PROPOSALS.md` specifying the reason, requirement, and impact.
2. The project owner provides **explicit written authorization**.
3. A new baseline version (e.g., `1.1.0`) is assigned.
4. The new SHA-256 checksum is re-calculated and recorded in this lock file.
5. The change is committed with a dedicated Git commit message referencing the authorization.

---

## 5. INTEGRITY VERIFICATION COMMAND
To independently verify the integrity of the baseline file at any time, execute:
```powershell
npx tsx scripts/verify-baseline-integrity.ts
```
Expected output:
```text
STATUS: INTACT & VERIFIED ✓
```
