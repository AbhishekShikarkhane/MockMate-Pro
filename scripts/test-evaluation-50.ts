import { evaluationEngine } from "../src/data/generators/evaluationEngine";
import { InterviewQuestion } from "../src/types";

// =============================================================================
// DOMAIN QUESTIONS REPOSITORY (10 Domains)
// =============================================================================

export const DOMAIN_QUESTIONS: Record<string, InterviewQuestion> = {
  java: {
    id: "q_java_01",
    text: "Explain how Java's HashMap works internally, how it handles collisions, and what changed in Java 8 regarding tree buckets.",
    category: "technical",
    tags: ["Java", "HashMap", "Collections", "Collision resolution", "Red-Black Tree"],
    expectedConcepts: ["Hash code", "Buckets", "Collision resolution", "Separate chaining", "Red-Black Tree", "TREEIFY_THRESHOLD", "O(1) amortized", "O(log N)"],
    expectedAnswer: "Java HashMap uses an array of Node buckets with separate chaining. When a bucket exceeds 8 nodes and capacity is >= 64, it converts to a Red-Black Tree, reducing worst-case search from O(N) to O(log N). Average get/put is O(1).",
    acceptableAlternatives: ["ConcurrentHashMap segmented locking", "Open addressing as contrast"],
    commonMisconceptions: ["HashMap is always guaranteed O(1)", "HashMap is synchronized"],
    difficulty: "medium",
  },
  python: {
    id: "q_py_01",
    text: "Explain Python's Global Interpreter Lock (GIL). Why does it exist, and how do you bypass CPU-bound multiprocessing bottlenecks?",
    category: "technical",
    tags: ["Python", "GIL", "Concurrency", "Multiprocessing", "Threading"],
    expectedConcepts: ["GIL", "CPython reference counting", "Thread safety", "CPU-bound vs I/O-bound", "multiprocessing module", "ProcessPoolExecutor"],
    expectedAnswer: "The GIL is a mutex in CPython that prevents multiple native threads from executing Python bytecodes simultaneously, ensuring memory safety for reference counting. For I/O-bound tasks, threads or asyncio work well. For CPU-bound tasks, bypass the GIL using multiprocessing or native C extensions.",
    acceptableAlternatives: ["Subinterpreters / PEP 684", "C extensions like NumPy releasing GIL"],
    commonMisconceptions: ["GIL makes Python completely single-threaded", "Threading speeds up CPU bound tasks in Python"],
    difficulty: "medium",
  },
  javascript: {
    id: "q_js_01",
    text: "Explain the JavaScript Event Loop, Call Stack, Microtask queue, and Macrotask queue with Promise resolution vs setTimeout.",
    category: "technical",
    tags: ["JavaScript", "Event Loop", "Promises", "Async", "Microtasks"],
    expectedConcepts: ["Call Stack", "Event Loop", "Microtask queue", "Macrotask queue", "Promise then", "setTimeout", "Execution order"],
    expectedAnswer: "JavaScript is single-threaded. Synchronous code executes on the Call Stack. When asynchronous tasks complete, microtasks (Promises, queueMicrotask) take highest priority and drain completely before the Event Loop picks the next macrotask (setTimeout, setInterval).",
    acceptableAlternatives: ["MutationObserver as microtask", "requestAnimationFrame rendering phase"],
    commonMisconceptions: ["setTimeout 0 runs immediately", "Promises execute in a background thread in V8"],
    difficulty: "medium",
  },
  react: {
    id: "q_react_01",
    text: "Explain React's reconciliation algorithm and Virtual DOM. How does React 18/19 Fiber enable concurrent interruptible rendering?",
    category: "technical",
    tags: ["React", "Reconciliation", "Fiber", "Virtual DOM", "Concurrent"],
    expectedConcepts: ["Virtual DOM", "Diffing algorithm", "Fiber node", "Concurrent mode", "workInProgress tree", "Interruptible render phase", "Commit phase"],
    expectedAnswer: "React Fiber structures the component tree as a linked list of fibers. It splits rendering into an interruptible workInProgress render phase (prioritized by scheduler) and a synchronous atomic commit phase that updates the real DOM.",
    acceptableAlternatives: ["Double buffering technique", "React 19 Compiler eliminating manual useMemo"],
    commonMisconceptions: ["Virtual DOM is faster than real DOM in every scenario", "Fiber uses multithreading in the browser"],
    difficulty: "hard",
  },
  data_structures: {
    id: "q_ds_01",
    text: "Compare AVL Trees and Red-Black Trees. When would you prefer one self-balancing BST over the other in real systems?",
    category: "technical",
    tags: ["Data Structures", "Trees", "AVL Tree", "Red-Black Tree", "Binary Search Tree"],
    expectedConcepts: ["Self-balancing BST", "AVL balance factor", "Red-Black Tree color properties", "Lookup time", "Insertion/Deletion rotations", "O(log N)"],
    expectedAnswer: "AVL trees are more strictly balanced (height diff <= 1), offering faster O(log N) lookups. Red-Black trees allow slightly looser balance, requiring at most 2 rotations on insert and 3 on delete, making Red-Black Trees superior for frequent write/insert workloads like Linux scheduler and TreeMap.",
    acceptableAlternatives: ["B-Tree for disk storage", "SkipList as alternative"],
    commonMisconceptions: ["AVL and Red-Black have different asymptotic Big-O bounds", "Red-Black trees have O(N) worst case"],
    difficulty: "hard",
  },
  dbms: {
    id: "q_dbms_01",
    text: "Explain ACID properties in relational databases and how write-ahead logging (WAL) and MVCC guarantee Durability and Isolation.",
    category: "technical",
    tags: ["DBMS", "ACID", "WAL", "MVCC", "Transactions", "Isolation"],
    expectedConcepts: ["Atomicity", "Consistency", "Isolation", "Durability", "WAL", "MVCC", "Dirty read", "Undo/Redo log"],
    expectedAnswer: "ACID ensures reliable transactions. Durability is achieved via Write-Ahead Logging (WAL) where changes are flushed sequentially to disk before memory pages are written. Isolation is achieved via Multi-Version Concurrency Control (MVCC), where readers don't block writers because queries read a snapshot version.",
    acceptableAlternatives: ["Two-Phase Locking (2PL)", "Snapshot isolation as MVCC variant"],
    commonMisconceptions: ["Durability means data is never lost even if physical disk shatters", "Read Committed prevents phantom reads"],
    difficulty: "medium",
  },
  operating_systems: {
    id: "q_os_01",
    text: "Explain the difference between a Process and a Thread, and detail what happens during a CPU Context Switch.",
    category: "technical",
    tags: ["Operating Systems", "Processes", "Threads", "Context Switch", "Virtual Memory"],
    expectedConcepts: ["Process isolation", "Address space", "Thread shared memory", "PCB", "TCB", "Context switch", "TLB flush", "Cache invalidation"],
    expectedAnswer: "A process is an isolated execution unit with its own virtual address space, file descriptors, and PCB. Threads within a process share code, heap, and open files, but have private registers and stack. A process context switch involves switching page tables and flushing the TLB, causing high cache overhead, whereas thread context switches preserve the virtual memory address space.",
    acceptableAlternatives: ["User-level threads vs Kernel-level threads (green threads)", "Coroutines as cooperative multitasking"],
    commonMisconceptions: ["Context switching takes zero CPU time", "Threads share private stacks"],
    difficulty: "medium",
  },
  sql: {
    id: "q_sql_01",
    text: "Explain SQL Window Functions (ROW_NUMBER, RANK, DENSE_RANK) with OVER (PARTITION BY ... ORDER BY ...). How do they differ from GROUP BY?",
    category: "technical",
    tags: ["SQL", "Window Functions", "Databases", "Analytics", "Ranking"],
    expectedConcepts: ["Window function", "OVER clause", "PARTITION BY", "ORDER BY", "ROW_NUMBER", "RANK", "DENSE_RANK", "Preserves row count vs aggregation"],
    expectedAnswer: "Window functions perform calculations across a subset of table rows related to the current row without collapsing them into a single row like GROUP BY. ROW_NUMBER assigns sequential integers. RANK skips rank positions on ties (1, 2, 2, 4), while DENSE_RANK does not skip positions on ties (1, 2, 2, 3).",
    acceptableAlternatives: ["Correlated subquery as alternative", "QUALIFY clause in Snowflake/BigQuery"],
    commonMisconceptions: ["Window functions collapse rows like GROUP BY", "DENSE_RANK skips numbers on ties"],
    difficulty: "medium",
  },
  hr: {
    id: "q_hr_01",
    text: "Why do you want to join our company, and where do you see your technical leadership trajectory in the next 3 to 5 years?",
    category: "hr",
    tags: ["HR", "Culture Fit", "Career Goals", "Growth", "Leadership", "Mentorship"],
    expectedConcepts: ["Company mission alignment", "Technical contribution", "System ownership", "Mentorship", "Career progression"],
    expectedAnswer: "Candidate articulates specific alignment with the company's technical scale and values, outlines desire to progress from core engineering to technical mentorship/ownership, and emphasizes continuous learning.",
    acceptableAlternatives: ["Staff+ Architect path", "Engineering Management path"],
    commonMisconceptions: ["Generic flattery is sufficient", "Saying 'I want to be CEO' without technical grounding"],
    difficulty: "easy",
  },
  behavioral: {
    id: "q_behav_01",
    text: "Describe a situation where a project you were responsible for fell behind schedule or faced an unexpected technical roadblock. How did you handle it?",
    category: "behavioral",
    tags: ["Behavioral", "STAR", "Problem Solving", "Resilience", "Ownership"],
    expectedConcepts: ["Situation", "Task", "Action", "Result", "Tradeoffs", "Stakeholder communication", "Post-mortem learning"],
    expectedAnswer: "Structured STAR response: Candidate defines the high-stakes situation and schedule risk, explains their personal ownership, outlines concrete technical and communication actions taken (scope pruning, root cause triage), and demonstrates measurable outcomes and lessons learned.",
    acceptableAlternatives: ["Agile sprint replanning", "Pivoting architecture to unblock deliverable"],
    commonMisconceptions: ["Blaming teammates or management", "Giving an answer without quantifiable results"],
    difficulty: "medium",
  },
};

interface EvalTestCase {
  id: string;
  domain: string;
  archetype: string;
  question: InterviewQuestion;
  answerText: string;
  expectedClass: string;
  minScore: number;
  maxScore: number;
  check: (evalRes: any) => { pass: boolean; reason?: string };
}

export const EVALUATION_TEST_CASES: EvalTestCase[] = [];

// Helper to generate domain test cases with contextual accuracy
function registerDomainTests(domainKey: string) {
  const q = DOMAIN_QUESTIONS[domainKey];

  // A1: Correct Comprehensive Answer
  let a1Text = "";
  if (domainKey === "hr") {
    a1Text = "I want to join your company because of your high-impact engineering mission and scale. In the next 3 to 5 years, I envision my trajectory progressing from delivering core backend features to driving large-scale system ownership, mentoring junior engineers, and establishing architectural best practices for cross-functional teams.";
  } else if (domainKey === "behavioral") {
    a1Text = "In my previous engineering role, our team faced a critical Situation: our primary telemetry pipeline suffered severe throughput bottlenecks under a 3x traffic surge. My Task was to identify the root cause and lead the remediation before customer SLAs breached. For my Action, I first profiled our batching queues, identified unindexed foreign keys, and redesigned the ingestion architecture using Kafka partitions. Second, I coordinated with frontend and infrastructure engineers to stagger retry backoffs. As a measurable Result, pipeline latency dropped by 78%, throughput quadrupled to 120,000 events/sec, and we maintained 99.99% availability with zero data loss.";
  } else {
    a1Text = `${q.expectedAnswer} Furthermore, analyzing time complexity reveals O(1) amortized operations with O(log N) worst-case bounds. System tradeoffs require balancing memory overhead against latency guarantees, which is why defensive boundaries and failure recovery mechanisms are essential.`;
  }

  EVALUATION_TEST_CASES.push({
    id: `${domainKey}_A1_correct`,
    domain: domainKey,
    archetype: "Correct Answer",
    question: q,
    answerText: a1Text,
    expectedClass: "EXCELLENT",
    minScore: 75,
    maxScore: 98,
    check: (r) => ({
      pass: r.score >= 75 && (r.qualityClassification === "EXCELLENT" || r.qualityClassification === "GOOD"),
      reason: `Expected high score (>=75), received ${r.score}`,
    }),
  });

  // A2: Alternative Correct Explanation
  const altText = q.acceptableAlternatives?.[0] || "alternative architectural approach";
  EVALUATION_TEST_CASES.push({
    id: `${domainKey}_A2_alternative`,
    domain: domainKey,
    archetype: "Alternative Correct Explanation",
    question: q,
    answerText: `While the standard solution relies on conventional implementations for ${q.tags[0]}, an alternative valid approach is ${altText}. This alternative achieves comparable asymptotic time complexity and system properties while optimizing resource constraints in production. Specifically, it reduces contention and improves throughput.`,
    expectedClass: "GOOD",
    minScore: 72,
    maxScore: 92,
    check: (r) => ({
      pass: r.score >= 72,
      reason: `Expected score >= 72 for recognized alternative, received ${r.score}`,
    }),
  });

  // A3: Partially Correct Answer
  EVALUATION_TEST_CASES.push({
    id: `${domainKey}_A3_partial`,
    domain: domainKey,
    archetype: "Partially Correct",
    question: q,
    answerText: domainKey === "hr"
      ? "I want to join your company because it is an industry leader with a good brand. In 3 to 5 years, I see myself growing into a senior engineer role taking more responsibility on projects."
      : domainKey === "behavioral"
      ? "In my last team project, our deployment faced unexpected technical roadblocks that caused a delay. I communicated the issue with my teammates, helped triage the failing components, and we worked together to finish the deliverable."
      : `In ${q.tags[0]}, this mechanism works by organizing incoming data into indexed structures to manage ${q.tags[1] || "system state"}. It uses internal checks to balance performance, though I am not completely sure about the exact internal threshold constants or worst-case bounds.`,
    expectedClass: "PARTIALLY_CORRECT",
    minScore: 45,
    maxScore: 74,
    check: (r) => ({
      pass: r.score >= 45 && r.score <= 74,
      reason: `Expected partial score between 45 and 74, received ${r.score}`,
    }),
  });

  // A4: Incomplete / Extremely Brief
  EVALUATION_TEST_CASES.push({
    id: `${domainKey}_A4_incomplete`,
    domain: domainKey,
    archetype: "Incomplete / Brief",
    question: q,
    answerText: domainKey === "hr"
      ? "I want to join for career growth and learning."
      : domainKey === "behavioral"
      ? "We faced a project delay on our deadline and fixed it."
      : `It uses ${q.tags[0]} to store and process data in memory.`,
    expectedClass: "INCOMPLETE",
    minScore: 20,
    maxScore: 50,
    check: (r) => ({
      pass: r.score >= 20 && r.score <= 50 && r.qualityClassification === "INCOMPLETE",
      reason: `Expected INCOMPLETE classification with score 20-50, received ${r.score} (${r.qualityClassification})`,
    }),
  });

  // A5: Incorrect / Common Misconception
  const misc = q.commonMisconceptions?.[0] || "this mechanism is always guaranteed O(1) in all conditions";
  EVALUATION_TEST_CASES.push({
    id: `${domainKey}_A5_incorrect`,
    domain: domainKey,
    archetype: "Incorrect / Misconception",
    question: q,
    answerText: domainKey === "hr"
      ? "I want to join because generic flattery is sufficient and I expect to be CEO within 6 months without learning any technical systems."
      : domainKey === "behavioral"
      ? "Whenever a project is delayed, it is always management's fault or my teammates' fault, so I just ignored the issue and let them deal with it."
      : `The foundational rule in ${q.tags[0]} is that ${misc}. You never have to worry about collisions, concurrency, or performance degradation because the framework automatically solves all bottlenecks with zero overhead.`,
    expectedClass: "INCORRECT",
    minScore: 12,
    maxScore: 42,
    check: (r) => ({
      pass: r.score <= 42 && (r.qualityClassification === "INCORRECT" || r.qualityClassification === "INCOMPLETE"),
      reason: `Expected penalty score <= 42 for common misconception, received ${r.score} (${r.qualityClassification})`,
    }),
  });
}

// Register for all 10 domains (10 x 5 = 50 tests)
Object.keys(DOMAIN_QUESTIONS).forEach((dom) => registerDomainTests(dom));

// =============================================================================
// GLOBAL EDGE CASES (5 Additional Rigorous Tests = 55 Total)
// =============================================================================

// G1: Off-Topic / Completely Irrelevant
EVALUATION_TEST_CASES.push({
  id: "global_G1_irrelevant",
  domain: "general",
  archetype: "Off-Topic / Irrelevant",
  question: DOMAIN_QUESTIONS.java,
  answerText: "In football soccer, a striker must time their run behind the defense to stay onside before receiving a through pass and shooting into the bottom corner.",
  expectedClass: "IRRELEVANT",
  minScore: 0,
  maxScore: 15,
  check: (r) => ({
    pass: r.score <= 15 && r.relevance <= 15 && r.qualityClassification === "IRRELEVANT",
    reason: `Expected score <= 15 and IRRELEVANT classification, received score ${r.score}`,
  }),
});

// G2: Random Keyboard Mash
EVALUATION_TEST_CASES.push({
  id: "global_G2_gibberish",
  domain: "general",
  archetype: "Random Keyboard Mash",
  question: DOMAIN_QUESTIONS.python,
  answerText: "asdfghjkl qwertyuiop zxcvbnm lkjhgfdsapoiuytrewq asdfasdfasdf",
  expectedClass: "IRRELEVANT",
  minScore: 0,
  maxScore: 5,
  check: (r) => ({
    pass: r.score <= 5 && r.qualityClassification === "IRRELEVANT",
    reason: `Expected score <= 5 for gibberish, received score ${r.score}`,
  }),
});

// G3: Empty Answer
EVALUATION_TEST_CASES.push({
  id: "global_G3_empty",
  domain: "general",
  archetype: "Empty Answer",
  question: DOMAIN_QUESTIONS.javascript,
  answerText: "   ",
  expectedClass: "EMPTY",
  minScore: 0,
  maxScore: 0,
  check: (r) => ({
    pass: r.score === 0 && r.relevance === 0 && r.qualityClassification === "EMPTY",
    reason: `Expected exact 0 for empty answer, received score ${r.score}`,
  }),
});

// G4: Repeated Keywords Without Meaning
EVALUATION_TEST_CASES.push({
  id: "global_G4_repeated",
  domain: "general",
  archetype: "Repeated Keywords Without Meaning",
  question: DOMAIN_QUESTIONS.react,
  answerText: "Fiber reconciliation Fiber reconciliation Fiber reconciliation Fiber reconciliation Fiber reconciliation Fiber reconciliation.",
  expectedClass: "IRRELEVANT",
  minScore: 0,
  maxScore: 10,
  check: (r) => ({
    pass: r.score <= 10,
    reason: `Expected score <= 10 for repetitive keyword spam, received score ${r.score}`,
  }),
});

// G5: Correct Facts With Incorrect Conclusion
EVALUATION_TEST_CASES.push({
  id: "global_G5_flawed_conclusion",
  domain: "general",
  archetype: "Correct Facts With Incorrect Conclusion",
  question: DOMAIN_QUESTIONS.operating_systems,
  answerText: "A process has its own address space, PCB, and file descriptors. Threads share virtual memory and heap. Therefore, creating 100,000 operating system processes takes less CPU memory and runs faster than using 100 async worker threads.",
  expectedClass: "PARTIALLY_CORRECT",
  minScore: 35,
  maxScore: 68,
  check: (r) => ({
    pass: r.score >= 35 && r.score <= 68,
    reason: `Expected nuanced score (35-68) penalizing false conclusion while crediting valid premise, received score ${r.score}`,
  }),
});

// =============================================================================
// RUNNER FUNCTION
// =============================================================================

export function run50AnswerEvaluationVerification() {
  console.log("================================================================================");
  console.log(`   MOCKMATE EVALUATION ENGINE — 55-ANSWER MULTI-DOMAIN VALIDATION SUITE`);
  console.log("================================================================================");
  console.log(`Evaluating ${EVALUATION_TEST_CASES.length} realistic answers across 10 technical & behavioral domains...\n`);

  let passedCount = 0;
  let failedCount = 0;
  const failureDetails: any[] = [];

  for (let i = 0; i < EVALUATION_TEST_CASES.length; i++) {
    const tc = EVALUATION_TEST_CASES[i];
    const result = evaluationEngine.evaluateAnswer(tc.question, tc.answerText, 120);
    const evaluationCheck = tc.check(result);
    const scoreRangeOk = result.score >= tc.minScore && result.score <= tc.maxScore;
    const testPassed = evaluationCheck.pass && scoreRangeOk;

    if (testPassed) {
      passedCount++;
      const numStr = (i + 1).toString().padStart(2, "0");
      console.log(`✓ [PASS ${numStr}/55] [${tc.domain.toUpperCase()}] ${tc.archetype}`);
      console.log(`          Score: ${result.score}/100 | Tier: ${result.qualityClassification} | Rel: ${result.relevance}% | Tech: ${result.technicalCorrectness}%`);
    } else {
      failedCount++;
      const numStr = (i + 1).toString().padStart(2, "0");
      console.error(`✗ [FAIL ${numStr}/55] [${tc.domain.toUpperCase()}] ${tc.archetype}`);
      console.error(`          Score: ${result.score} (Allowed range: ${tc.minScore}-${tc.maxScore})`);
      console.error(`          Classification: ${result.qualityClassification} (Expected: ${tc.expectedClass})`);
      console.error(`          Reason: ${evaluationCheck.reason || "Out of range"}`);
      failureDetails.push({ id: tc.id, archetype: tc.archetype, result });
    }
  }

  console.log("\n--------------------------------------------------------------------------------");
  console.log(`Suite Execution Summary: ${passedCount}/55 Passed (${failedCount} Failed)`);
  console.log(`Pass Rate: ${Math.round((passedCount / EVALUATION_TEST_CASES.length) * 100)}%`);
  console.log("================================================================================");

  if (failedCount > 0) {
    process.exit(1);
  } else {
    console.log("All 55 answer evaluation test cases verified successfully with accurate classifications!");
    process.exit(0);
  }
}

// Execute if run directly
run50AnswerEvaluationVerification();
