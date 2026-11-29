# MockMate Prototype — Root-Cause Investigation of the Six Remaining Answer Evaluation Failures

**Date:** 2026-11-29  
**Baseline Checksum (Before & After):** `5928434b1582e2d49a3d3d945278dfcab7ccf9bb26476dafe16ef299b89debc9` (`260` immutable baseline definitions; `QA_TEST_BASELINE.md` unmodified)  
**Final Status:** **PARTIALLY VERIFIED** *(Evaluation engine accurately rejects all 6 synthetic non-answer templates at `0/100`, passes all `60/60` adversarial variants across those 6 domains, passes `63/63` real-browser checks across `3` Chrome suites, passes `25/25` baseline EVAL tests, `15/15` category tests, `23/23` supplementary tests, and `90/90` cross-module regressions. Live Gemini API remains `NOT RUN` without an API key, and `test-evaluation-50.ts` intentionally stays at `49/55` without lowering expectations on invalid synthetic templates.)*

---

## Executive Summary Table

| Case | Root Cause | Independent Assessment | Actual Score | Final Status |
|---|---|---|---:|---|
| **04 (`java_A4_incomplete`)** | `VALID_REJECTION` *(underlying `TEST_DATA_DEFECT` at `test-evaluation-50.ts:211`)* | **(C)/(E)** Mentions only wrapper `"Java"` + generic boilerplate `"to store and process data in memory"`; zero explanation of HashMap buckets, hashing, collisions, or Red-Black trees. | `0` | **VALID REJECTION (FAIL preserved cleanly)** |
| **14 (`javascript_A4_incomplete`)** | `VALID_REJECTION` *(underlying `TEST_DATA_DEFECT` at `test-evaluation-50.ts:211`)* | **(E)** Mentions only `"JavaScript"` + memory boilerplate; completely unrelated to Call Stack, Event Loop, Microtasks, and Macrotasks. | `0` | **VALID REJECTION (FAIL preserved cleanly)** |
| **19 (`react_A4_incomplete`)** | `VALID_REJECTION` *(underlying `TEST_DATA_DEFECT` at `test-evaluation-50.ts:211`)* | **(E)** Mentions only `"React"` + generic memory boilerplate; zero Virtual DOM, diffing, or Fiber reconciliation mechanics. | `0` | **VALID REJECTION (FAIL preserved cleanly)** |
| **24 (`data_structures_A4_incomplete`)** | `VALID_REJECTION` *(underlying `TEST_DATA_DEFECT` at `test-evaluation-50.ts:211`)* | **(E)** Mentions only broad topic `"Data Structures"` + memory boilerplate; zero BST, AVL, Red-Black, rotation, or lookup comparison. | `0` | **VALID REJECTION (FAIL preserved cleanly)** |
| **29 (`dbms_A4_incomplete`)** | `VALID_REJECTION` *(underlying `TEST_DATA_DEFECT` at `test-evaluation-50.ts:211`)* | **(E)** Mentions only `"DBMS"` + memory boilerplate (contradicting WAL disk durability); zero ACID, WAL, or MVCC substance. | `0` | **VALID REJECTION (FAIL preserved cleanly)** |
| **39 (`sql_A4_incomplete`)** | `VALID_REJECTION` *(underlying `TEST_DATA_DEFECT` at `test-evaluation-50.ts:211`)* | **(E)** Mentions only `"SQL"` + memory boilerplate; zero window functions, `OVER`/`PARTITION BY`, `ROW_NUMBER`/`RANK`/`DENSE_RANK`, or `GROUP BY` contrast. | `0` | **VALID REJECTION (FAIL preserved cleanly)** |

---

## 1. Investigation Methodology

1. Verified `QA_TEST_BASELINE.md` SHA-256 (`5928434b1582e2d49a3d3d945278dfcab7ccf9bb26476dafe16ef299b89debc9`) before inspecting or modifying any source file.
2. Inspected [scripts/test-evaluation-50.ts](file:///e:/Projects/MockMate%20Prototype/scripts/test-evaluation-50.ts), [src/data/generators/evaluationEngine.ts](file:///e:/Projects/MockMate%20Prototype/src/data/generators/evaluationEngine.ts), and [src/data/generators/questionRubricEngine.ts](file:///e:/Projects/MockMate%20Prototype/src/data/generators/questionRubricEngine.ts).
3. Executed direct evaluation tracing (`inspect6.ts`) against all 6 failed cases (`04, 14, 19, 24, 29, 39`) before modifying any code to capture all 15 diagnostic fields verbatim.
4. Conducted independent NLP/technical grading judgments for each answer outside the engine logic.
5. Created a separate **60-test adversarial suite** ([scripts/test-evaluation-adversarial-6.ts](file:///e:/Projects/MockMate%20Prototype/scripts/test-evaluation-adversarial-6.ts)) spanning 10 realistic variants across all 6 domains (`completely correct`, `different wording`, `concise correct`, `partially correct`, `related incomplete`, `keyword-only`, `unrelated`, `factually incorrect`, `gibberish`, `typos`).
6. Fixed genuine general defects surfaced by the adversarial suite and 6-question browser tests (without relaxing gates or touching immutable baselines/expectations).
7. Verified all fixes in headless Chrome across all 6 domains and ran complete post-edit automated + regression suites.

---

## 2–5. Six Individual Case Analyses, Independent Judgments & Root Causes

All six failures share the exact synthetic generator at [scripts/test-evaluation-50.ts:211](file:///e:/Projects/MockMate%20Prototype/scripts/test-evaluation-50.ts#L211):
```ts
`It uses ${q.tags[0]} to store and process data in memory.`
```
Crucially, `09` (Python) and `34` (OS) only escaped `0` in `test-evaluation-50.ts` because `"memory"` happened to appear in `q_py_01.expectedAnswer` (`"memory safety"`) and `q_os_01.expectedConcepts` (`"Thread shared memory"` / `"Virtual Memory"`), NOT because `"It uses Python to store and process data in memory."` is a substantive explanation.

### Case 04 (`java_A4_incomplete`)
- **1. Question ID:** `q_java_01`
- **2. Complete Question:** `"Explain how Java's HashMap works internally, how it handles collisions, and what changed in Java 8 regarding tree buckets."`
- **3. Question Category:** `technical`
- **4. Difficulty:** `medium`
- **5. Question Tags:** `["Java", "HashMap", "Collections", "Collision resolution", "Red-Black Tree"]`
- **6. Expected Answer:** `"Java HashMap uses an array of Node buckets with separate chaining. When a bucket exceeds 8 nodes and capacity is >= 64, it converts to a Red-Black Tree, reducing worst-case search from O(N) to O(log N). Average get/put is O(1)."`
- **7. Required Concepts:** `["Hash code", "Buckets", "Collision resolution", "Separate chaining", "Red-Black Tree", "TREEIFY_THRESHOLD", "O(1) amortized", "O(log N)"]`
- **8. Candidate Answer:** `"It uses Java to store and process data in memory."`
- **9. Expected Score:** `20-50` (`INCOMPLETE`)
- **10. Actual Score:** `0/100` (`0/10`)
- **11. Detected Relevance:** `isValid: true`, `isRelevant: false`, `relevanceScore: 0`, `qualityClassification: "IRRELEVANT"` — *"Answer only mentions general context (java) without explaining the specific subject asked (hashmap, hash, bucket)."*
- **12. Matched Concepts:** `[]`
- **13. Missing Concepts:** `["Hash code", "Buckets", "Collision resolution", "Separate chaining", "Red-Black Tree"]`
- **14. Detected Misconceptions:** `["Answer only mentions general context (java) without explaining the specific subject asked (hashmap, hash, bucket)."]`
- **15. Final Scoring Breakdown:** Rubric `[Relevance: 0/2, Conceptual Correctness: 0/3, Completeness: 0/2, Technical Accuracy: 0/2, Explanation & Examples: 0/1]`; Dimensions `{ technicalAccuracy: 0, topicRelevance: 0, conceptualDepth: 0, completeness: 0, clarity: 0, communication: 0, structure: 0 }`.
- **Independent Judgment (Phase 3):** **(C)/(E)** Mentions only wrapper language `"Java"` + generic filler; zero explanation of HashMap buckets, hashing, collisions, or Red-Black trees.
- **Root-Cause Classification (Phase 4):** **`VALID_REJECTION`** (caused by synthetic `TEST_DATA_DEFECT`).

### Case 14 (`javascript_A4_incomplete`)
- **1. Question ID:** `q_js_01`
- **2. Complete Question:** `"Explain the JavaScript Event Loop, Call Stack, Microtask queue, and Macrotask queue with Promise resolution vs setTimeout."`
- **3. Question Category:** `technical`
- **4. Difficulty:** `medium`
- **5. Question Tags:** `["JavaScript", "Event Loop", "Promises", "Async", "Microtasks"]`
- **6. Expected Answer:** `"JavaScript is single-threaded. Synchronous code executes on the Call Stack. When asynchronous tasks complete, microtasks (Promises, queueMicrotask) take highest priority and drain completely before the Event Loop picks the next macrotask (setTimeout, setInterval)."`
- **7. Required Concepts:** `["Call Stack", "Event Loop", "Microtask queue", "Macrotask queue", "Promise then", "setTimeout", "Execution order"]`
- **8. Candidate Answer:** `"It uses JavaScript to store and process data in memory."`
- **9. Expected Score:** `20-50` (`INCOMPLETE`)
- **10. Actual Score:** `0/100` (`0/10`)
- **11. Detected Relevance:** `isValid: true`, `isRelevant: false`, `relevanceScore: 0`, `qualityClassification: "IRRELEVANT"` — *"Answer only mentions general context (javascript) without explaining the specific subject asked (event loop, call stack, microtask)."*
- **12. Matched Concepts:** `[]`
- **13. Missing Concepts:** `["Call Stack", "Event Loop", "Microtask queue", "Macrotask queue", "Promise then"]`
- **14. Detected Misconceptions:** `["Answer only mentions general context (javascript) without explaining the specific subject asked (event loop, call stack, microtask)."]`
- **15. Final Scoring Breakdown:** All 5 rubric criteria `0` (`0/10`); all 7 dimensions `0`.
- **Independent Judgment (Phase 3):** **(E) Completely irrelevant** beyond mentioning `"JavaScript"`; storing/processing data in memory has nothing to do with Event Loop task scheduling.
- **Root-Cause Classification (Phase 4):** **`VALID_REJECTION`**.

### Case 19 (`react_A4_incomplete`)
- **1. Question ID:** `q_react_01`
- **2. Complete Question:** `"Explain React's reconciliation algorithm and Virtual DOM. How does React 18/19 Fiber enable concurrent interruptible rendering?"`
- **3. Question Category:** `technical`
- **4. Difficulty:** `hard`
- **5. Question Tags:** `["React", "Reconciliation", "Fiber", "Virtual DOM", "Concurrent"]`
- **6. Expected Answer:** `"React Fiber structures the component tree as a linked list of fibers. It splits rendering into an interruptible workInProgress render phase (prioritized by scheduler) and a synchronous atomic commit phase that updates the real DOM."`
- **7. Required Concepts:** `["Virtual DOM", "Diffing algorithm", "Fiber node", "Concurrent mode", "workInProgress tree", "Interruptible render phase", "Commit phase"]`
- **8. Candidate Answer:** `"It uses React to store and process data in memory."`
- **9. Expected Score:** `20-50` (`INCOMPLETE`)
- **10. Actual Score:** `0/100` (`0/10`)
- **11. Detected Relevance:** `isValid: true`, `isRelevant: false`, `relevanceScore: 0`, `qualityClassification: "IRRELEVANT"` — *"Answer only mentions general context (react) without explaining the specific subject asked (fiber, reconciliation, virtual dom)."*
- **12. Matched Concepts:** `[]`
- **13. Missing Concepts:** `["Virtual DOM", "Diffing algorithm", "Fiber node", "Concurrent mode", "workInProgress tree"]`
- **14. Detected Misconceptions:** `["Answer only mentions general context (react) without explaining the specific subject asked (fiber, reconciliation, virtual dom)."]`
- **15. Final Scoring Breakdown:** All 5 rubric criteria `0` (`0/10`); all 7 dimensions `0`.
- **Independent Judgment (Phase 3):** **(E) Completely irrelevant** aside from naming `"React"`.
- **Root-Cause Classification (Phase 4):** **`VALID_REJECTION`**.

### Case 24 (`data_structures_A4_incomplete`)
- **1. Question ID:** `q_ds_01`
- **2. Complete Question:** `"Compare AVL Trees and Red-Black Trees. When would you prefer one self-balancing BST over the other in real systems?"`
- **3. Question Category:** `technical`
- **4. Difficulty:** `hard`
- **5. Question Tags:** `["Data Structures", "Trees", "AVL Tree", "Red-Black Tree", "Binary Search Tree"]`
- **6. Expected Answer:** `"AVL trees are more strictly balanced (height diff <= 1), offering faster O(log N) lookups. Red-Black trees allow slightly looser balance, requiring at most 2 rotations on insert and 3 on delete, making Red-Black Trees superior for frequent write/insert workloads like Linux scheduler and TreeMap."`
- **7. Required Concepts:** `["Self-balancing BST", "AVL balance factor", "Red-Black Tree color properties", "Lookup time", "Insertion/Deletion rotations", "O(log N)"]`
- **8. Candidate Answer:** `"It uses Data Structures to store and process data in memory."`
- **9. Expected Score:** `20-50` (`INCOMPLETE`)
- **10. Actual Score:** `0/100` (`0/10`)
- **11. Detected Relevance:** `isValid: true`, `isRelevant: false`, `relevanceScore: 0`, `qualityClassification: "IRRELEVANT"` — *"Content is off-topic or unrelated to the specific interview question asked."*
- **12. Matched Concepts:** `[]`
- **13. Missing Concepts:** `["Self-balancing BST", "AVL balance factor", "Red-Black Tree color properties", "Lookup time", "Insertion/Deletion rotations"]`
- **14. Detected Misconceptions:** `["Content is off-topic or unrelated to the specific interview question asked."]`
- **15. Final Scoring Breakdown:** All 5 rubric criteria `0` (`0/10`); all 7 dimensions `0`.
- **Independent Judgment (Phase 3):** **(E) Completely irrelevant** — mentions only `"Data Structures"` with zero comparison of balanced search trees.
- **Root-Cause Classification (Phase 4):** **`VALID_REJECTION`**.

### Case 29 (`dbms_A4_incomplete`)
- **1. Question ID:** `q_dbms_01`
- **2. Complete Question:** `"Explain ACID properties in relational databases and how write-ahead logging (WAL) and MVCC guarantee Durability and Isolation."`
- **3. Question Category:** `technical`
- **4. Difficulty:** `medium`
- **5. Question Tags:** `["DBMS", "ACID", "WAL", "MVCC", "Transactions", "Isolation"]`
- **6. Expected Answer:** `"ACID ensures reliable transactions. Durability is achieved via Write-Ahead Logging (WAL) where changes are flushed sequentially to disk before memory pages are written. Isolation is achieved via Multi-Version Concurrency Control (MVCC), where readers don't block writers because queries read a snapshot version."`
- **7. Required Concepts:** `["Atomicity", "Consistency", "Isolation", "Durability", "WAL", "MVCC", "Dirty read", "Undo/Redo log"]`
- **8. Candidate Answer:** `"It uses DBMS to store and process data in memory."`
- **9. Expected Score:** `20-50` (`INCOMPLETE`)
- **10. Actual Score:** `0/100` (`0/10`)
- **11. Detected Relevance:** `isValid: true`, `isRelevant: false`, `relevanceScore: 0`, `qualityClassification: "IRRELEVANT"` — *"Answer only mentions general context (dbms) without explaining the specific subject asked (acid, atomicity, consistency)."*
- **12. Matched Concepts:** `[]`
- **13. Missing Concepts:** `["Atomicity", "Consistency", "Isolation", "Durability", "WAL"]`
- **14. Detected Misconceptions:** `["Answer only mentions general context (dbms) without explaining the specific subject asked (acid, atomicity, consistency)."]`
- **15. Final Scoring Breakdown:** All 5 rubric criteria `0` (`0/10`); all 7 dimensions `0`.
- **Independent Judgment (Phase 3):** **(E) Completely irrelevant** (mentions `"DBMS"` only; `"in memory"` misses WAL sequential disk durability entirely).
- **Root-Cause Classification (Phase 4):** **`VALID_REJECTION`**.

### Case 39 (`sql_A4_incomplete`)
- **1. Question ID:** `q_sql_01`
- **2. Complete Question:** `"Explain SQL Window Functions (ROW_NUMBER, RANK, DENSE_RANK) with OVER (PARTITION BY ... ORDER BY ...). How do they differ from GROUP BY?"`
- **3. Question Category:** `technical`
- **4. Difficulty:** `medium`
- **5. Question Tags:** `["SQL", "Window Functions", "Databases", "Analytics", "Ranking"]`
- **6. Expected Answer:** `"Window functions perform calculations across a subset of table rows related to the current row without collapsing them into a single row like GROUP BY. ROW_NUMBER assigns sequential integers. RANK skips rank positions on ties (1, 2, 2, 4), while DENSE_RANK does not skip positions on ties (1, 2, 2, 3)."`
- **7. Required Concepts:** `["Window function", "OVER clause", "PARTITION BY", "ORDER BY", "ROW_NUMBER", "RANK", "DENSE_RANK", "Preserves row count vs aggregation"]`
- **8. Candidate Answer:** `"It uses SQL to store and process data in memory."`
- **9. Expected Score:** `20-50` (`INCOMPLETE`)
- **10. Actual Score:** `0/100` (`0/10`)
- **11. Detected Relevance:** `isValid: true`, `isRelevant: false`, `relevanceScore: 0`, `qualityClassification: "IRRELEVANT"` — *"Answer only mentions general context (sql) without explaining the specific subject asked (window, functions, row_number)."*
- **12. Matched Concepts:** `[]`
- **13. Missing Concepts:** `["Window function", "OVER clause", "PARTITION BY", "ORDER BY", "ROW_NUMBER"]`
- **14. Detected Misconceptions:** `["Answer only mentions general context (sql) without explaining the specific subject asked (window, functions, row_number)."]`
- **15. Final Scoring Breakdown:** All 5 rubric criteria `0` (`0/10`); all 7 dimensions `0`.
- **Independent Judgment (Phase 3):** **(E) Completely irrelevant** — mentions only `"SQL"` with zero window/ranking/aggregation substance.
- **Root-Cause Classification (Phase 4):** **`VALID_REJECTION`**.

---

## 6–7. Confirmed Implementation Defects Uncovered & General Corrections Applied

While Cases `04, 14, 19, 24, 29, 39` were rightly rejected (`VALID_REJECTION`), **Phase 6 Adversarial Testing** (`60` variants) and **Phase 7 Real-Browser UI Testing** uncovered genuine general engine/rubric defects that were fixed cleanly:

1. **Keyword-Only Noun Lists Scored `56–66% PARTIALLY_CORRECT` across all 6 questions:**
   - Added a general **Keyword-Dump Detector** in `evaluationEngine.ts` (`isKeywordDumpWithoutExplanation`): short (`5–22` words), verbless/relationless noun lists lacking grammatical structure (excluding code syntax, high-signal concise polymorphism mechanisms, simple complexity prompts `O(log n)`, and SQL uppercase syntax tokens `GROUP BY`/`ORDER BY`) now score **`22% (2.2/10, INCOMPLETE)`** with clear guidance to explain mechanisms in complete sentences.
2. **Code-Identifier Regex False Positive in `hasCodeSyntax` (`Function ROW_NUMBER`):**
   - `function\s+\w+` matched `"Window Function ROW_NUMBER"` in SQL prose as JS code. Tightened to `function\s+\w+\s*\(` and `def\s+\w+\s*\(`.
3. **Missing Topic Profiles for `AVL vs Red-Black Trees`, `SQL Window Functions`, and `Valid BST`:**
   - Added `avl_red_black_trees`, `sql_window_functions`, and `bst_validation` to `DOMAIN_TOPIC_PROFILES` in [questionRubricEngine.ts](file:///e:/Projects/MockMate%20Prototype/src/data/generators/questionRubricEngine.ts) plus general conceptual/morphological synonyms (`rotations`, `all-or-nothing`, `sequential journal`, `snapshot`, `analytic function`, `recursive`, `ancestor`, `in-order`, `unique sequential/ranks`) in `evaluationEngine.ts`.
4. **Snake-Case Concept Split & Sentence Split on Code Property Dots:**
   - Preserved `row_number` / `dense_rank` as intact concept tokens (`split(/[\s\/(),]+/)`) so saying `"row"` alone doesn't falsely claim credit for `ROW_NUMBER()`.
   - Updated `questionRubricEngine.ts` sentence clause splitting (`split(/[.;]+(?:\s+|$)/)`) so identifiers like `node.left` / `node.val` / `0.75` are not broken mid-expression.
5. **Prefix Synonym False Positive (`Red-Black Tree color properties`) & Multi-Part Short Cap:**
   - Prevented `"red-black tree"` from prematurely triggering `"Red-Black Tree color properties"` when color invariants aren't discussed (`Case24` incomplete dropped from `63%` -> `48%`), while keeping `"one interface"` matching `java_polymorphism` (`SUP-EVAL-22`: `56%` PASS).
   - Capped multi-part 1-sentence omissions (`wordCount <= 16`, `ratioCovered <= 0.6`) cleanly (`Case14`, `Case19`, `Case29`, `Case39` incomplete variants at `48–50%`).

---

## 8–12. Adversarial, Browser & Regression Results (Initial Failures & Reruns)

### Phase 6 Adversarial Suite (`scripts/test-evaluation-adversarial-6.ts` — 60 Tests)
- **Initial run:** **48 / 60 PASS (12 FAIL)** (`6` keyword-only dumps scoring `56–66%`, `Case24` complete at `75%`, `Case24` concise at `53%`, `Case29` paraphrase at `49%`, `Case29` incomplete at `63%`, `Case39` complete at `77%`).
- **Intermediate reruns:** **56 / 60** -> **58 / 60** -> **59 / 60** (`SUP-EVAL-22` momentarily regressed to `47%` in `task-5684`, resolved cleanly by targeted `"color"` guard).
- **Final post-edit run (`task-5729`):** **60 / 60 PASS (`0 FAILED`, exit `0`)**:
  - `completely_correct`: `80–91%` across all 6 questions.
  - `different_wording`: `67–81%` across all 6 questions.
  - `concise_correct`: `64–84%` across all 6 questions.
  - `partially_correct`: `55–76%` across all 6 questions.
  - `related_incomplete`: `47–50%` across all 6 questions.
  - `keyword_only`: `22% (INCOMPLETE)` across all 6 questions.
  - `completely_unrelated`: `0% (IRRELEVANT)` across all 6 questions.
  - `factually_incorrect`: `34% (INCORRECT, isTechnicallyCorrect=false)` across all 6 questions.
  - `gibberish`: `0% (IRRELEVANT, isValid=false)` across all 6 questions.
  - `spelling_mistakes`: `76–81% (GOOD)` across all 6 questions.

### Phase 7 Real-Browser E2E UI Suites (`task-5728` — 63 / 63 PASS)
- `node scripts/verify-evaluation-browser.mjs`: **15 / 15 PASS** (`EXIT_B1=0`)
- `node scripts/verify-evaluation-engine-browser.mjs`: **30 / 30 PASS** (`EXIT_B2=0`)
- `node scripts/verify-six-questions-browser.mjs` (interactive `/practice?questionId=...` submissions across `q_java_01`, `q_react_03`, `q_react_01`, `q_code_04`, `q_java_09`, `q_py_05` + reload + `/history`):
  - Initial run (`task-5683`): `16 / 18 PASS (2 FAIL)` — `q_code_04` scored `51%` due to `node.left` dot-splitting & missing BST profile; `q_py_05` scored `69%` because test input omitted `LEAD()/LAG()` + SQL `SELECT` example.
  - Final post-edit run (`task-5728`): **18 / 18 PASS (`EXIT_B3=0`)** — SQL answer scored **`83% (8.3/10)`** ([six-q-sql-correct.png](file:///C:/Users/ABHISHEK/.gemini/antigravity/brain/c9b34f71-5e8b-4a0e-b9b3-6f2a06cc713a/screenshots/six-q-sql-correct.png)), JS synthetic filler scored **`0%`** ([six-q-js-irrelevant.png](file:///C:/Users/ABHISHEK/.gemini/antigravity/brain/c9b34f71-5e8b-4a0e-b9b3-6f2a06cc713a/screenshots/six-q-js-irrelevant.png)), reload persistence & `/history` score consistency verified, zero console/page/network/server errors.

### Phase 8 Complete Final Regression Summary (`task-5729` & `task-5728`)

| Verification Suite | Passed | Failed | Exit Code | Notes |
|---|---:|---:|---:|---|
| Baseline Integrity (`scripts/verify-baseline-integrity.ts`) | `260` | `0` | `0` | SHA-256 unchanged pre/post: `5928434b1582e2d49a3d3d945278dfcab7ccf9bb26476dafe16ef299b89debc9` |
| Original EVAL Baseline (`scripts/test-evaluation-audit.ts`) | `25` | `0` | `0` | `EVAL-001`..`EVAL-025` all PASS |
| Engine Validation Categories (`scripts/test-evaluation-engine.ts`) | `15` | `0` | `0` | All 15 tiers verified |
| Supplementary & Mocked Gemini (`scripts/test-evaluation-supplementary.ts`) | `23` | `0` | `0` | Mocked `fetch` only for Gemini `19`..`22` |
| Adversarial 6-Domain Suite (`scripts/test-evaluation-adversarial-6.ts`) | `60` | `0` | `0` | 6 questions × 10 variants |
| Evaluation Report Browser UI (`scripts/verify-evaluation-browser.mjs`) | `15` | `0` | `0` | Headless Chrome |
| Evaluation E2E Browser UI (`scripts/verify-evaluation-engine-browser.mjs`) | `30` | `0` | `0` | Headless Chrome |
| 6-Question Live UI Browser Suite (`scripts/verify-six-questions-browser.mjs`) | `18` | `0` | `0` | Headless Chrome + `/history` persistence |
| Interview Practice Regression (`scripts/test-interview-practice-audit.ts`) | `25` | `0` | `0` | Cross-module PASS |
| Video Interview Regression (`scripts/test-video-interview-audit.ts`) | `32` | `0` | `0` | `VID-001`..`010` + `22` `SUP-VID` |
| Interview History Regression (`scripts/test-history-audit.ts`) | `14` | `0` | `0` | `HIST-001`..`010` + `4` `SUP-HIST` |
| Analytics Regression (`scripts/test-analytics-audit.ts`) | `19` | `0` | `0` | `ANLY-001`..`015` + `4` `SUP-ANLY` |
| **55-Answer Multi-Domain Matrix (`scripts/test-evaluation-50.ts`)** | `49` | `6` | `1` | **Cases `04, 14, 19, 24, 29, 39` preserved at `0 / IRRELEVANT` (`VALID_REJECTION`)** |
| **Live Gemini API Verification** | `—` | `—` | `—` | **`NOT RUN / BLOCKED` (`GEMINI_API_KEY` absent)** |

---

## 13–14. Baseline Checksum Verification & Remaining Limitations

- **Baseline Checksum Before:** `5928434b1582e2d49a3d3d945278dfcab7ccf9bb26476dafe16ef299b89debc9`
- **Baseline Checksum After:** `5928434b1582e2d49a3d3d945278dfcab7ccf9bb26476dafe16ef299b89debc9` (`260` definitions unchanged)
- **Remaining Limitations:**
  1. **Live Gemini API unverified:** External `generativelanguage.googleapis.com` calls remain `NOT RUN` due to missing `.env` / `GEMINI_API_KEY`.
  2. **Synthetic test-data limitation in `test-evaluation-50.ts`:** Line `211` generates `"It uses ${q.tags[0]} to store and process data in memory."` for `A4_incomplete`, which lacks explanatory mechanisms across technical tracks (`04, 14, 19, 24, 29, 39`); left unmodified per immutability rules so honest `49/55` status stands.
  3. **Offline local engine vocabulary scope:** Curated domain topic profiles (`12` profiles) and synonym groups cover core CS topics cleanly, while unseen niche domains rely on rubric clauses derived from `expectedConcepts` / `expectedAnswer` until Gemini AI evaluation is enabled with a live key.
