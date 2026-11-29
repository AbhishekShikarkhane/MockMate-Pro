import { evaluationEngine } from "../src/data/generators/evaluationEngine";
import { InterviewQuestion } from "../src/types";

interface AdversarialSpec {
  domain: string;
  question: InterviewQuestion;
  variants: {
    variant:
      | "1_completely_correct"
      | "2_different_wording"
      | "3_concise_correct"
      | "4_partially_correct"
      | "5_related_incomplete"
      | "6_keyword_only"
      | "7_completely_unrelated"
      | "8_factually_incorrect"
      | "9_gibberish"
      | "10_spelling_mistakes";
    answer: string;
    validate: (res: ReturnType<typeof evaluationEngine.evaluateAnswer>) => boolean;
    expectationNote: string;
  }[];
}

const QUESTIONS: Record<string, InterviewQuestion> = {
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
  javascript: {
    id: "q_js_01",
    text: "Explain the JavaScript Event Loop, Call Stack, Microtask queue, and Macrotask queue with Promise resolution vs setTimeout.",
    category: "technical",
    tags: ["JavaScript", "Event Loop", "Promises", "Async", "Microtasks"],
    expectedConcepts: ["Call Stack", "Event Loop", "Microtask queue", "Macrotask queue", "Promise then", "setTimeout", "Execution order"],
    expectedAnswer: "JavaScript is single-threaded. Synchronous code executes on the Call Stack. When asynchronous tasks complete, microtasks (Promises, queueMicrotask) take highest priority and drain completely before the Event Loop picks the next macrotask (setTimeout, setInterval).",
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
    commonMisconceptions: ["Durability means data is never lost even if physical disk shatters", "Read Committed prevents phantom reads"],
    difficulty: "medium",
  },
  sql: {
    id: "q_sql_01",
    text: "Explain SQL Window Functions (ROW_NUMBER, RANK, DENSE_RANK) with OVER (PARTITION BY ... ORDER BY ...). How do they differ from GROUP BY?",
    category: "technical",
    tags: ["SQL", "Window Functions", "Databases", "Analytics", "Ranking"],
    expectedConcepts: ["Window function", "OVER clause", "PARTITION BY", "ORDER BY", "ROW_NUMBER", "RANK", "DENSE_RANK", "Preserves row count vs aggregation"],
    expectedAnswer: "Window functions perform calculations across a subset of table rows related to the current row without collapsing them into a single row like GROUP BY. ROW_NUMBER assigns sequential integers. RANK skips rank positions on ties (1, 2, 2, 4), while DENSE_RANK does not skip positions on ties (1, 2, 2, 3).",
    commonMisconceptions: ["Window functions collapse rows like GROUP BY", "DENSE_RANK skips numbers on ties"],
    difficulty: "medium",
  },
};

const ADVERSARIAL_SPECS: AdversarialSpec[] = [
  {
    domain: "Case04_Java_HashMap",
    question: QUESTIONS.java,
    variants: [
      {
        variant: "1_completely_correct",
        answer: "Java's HashMap stores entries in an array of Node buckets mapped via bit-spread hashCode AND (n - 1). Collisions use separate chaining with linked lists. Since Java 8, once a bin reaches TREEIFY_THRESHOLD (8) and table capacity >= 64, the list transforms into a balanced Red-Black Tree, lowering worst-case lookup from O(N) to O(log N) while keeping average get/put O(1).",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 80,
        expectationNote: "score >= 80, relevant & technically sound",
      },
      {
        variant: "2_different_wording",
        answer: "HashMap keeps an internal table indexed from scrambled object hashes. Whenever distinct keys map into the identical array slot, it strings items together sequentially. Starting in Java 8, overcrowded slots with 8+ items on tables of size 64 switch from linear chains to balanced search trees so lookups stay O(log n) rather than degrading to O(n), while normal lookups run in O(1) constant time.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 65,
        expectationNote: "score >= 65 despite non-textbook wording",
      },
      {
        variant: "3_concise_correct",
        answer: "Node bucket array using separate chaining linked lists that treeify into Red-Black Trees at threshold 8 for O(log n) worst-case lookup.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 55,
        expectationNote: "score >= 55 for concise valid technical answer",
      },
      {
        variant: "4_partially_correct",
        answer: "HashMap computes the key's hashCode to find an array bucket index and resolves hash collisions by storing colliding entries in a linked list inside that bucket.",
        validate: (r) => r.isRelevant === true && r.score >= 35 && r.score <= 78,
        expectationNote: "partial marks (35..78) omitting Java 8 treeification & Big-O",
      },
      {
        variant: "5_related_incomplete",
        answer: "HashMap stores key-value pairs in hashed buckets and chains collisions.",
        validate: (r) => r.isRelevant === true && r.score >= 20 && r.score <= 55,
        expectationNote: "low partial / incomplete score (20..55), recognized as relevant",
      },
      {
        variant: "6_keyword_only",
        answer: "HashMap Java buckets collision tree linked list hashCode",
        validate: (r) => r.score <= 55,
        expectationNote: "keyword list without grammatical explanation must not receive high credit (<= 55)",
      },
      {
        variant: "7_completely_unrelated",
        answer: "Photosynthesis converts sunlight and carbon dioxide into glucose and oxygen inside plant chloroplasts.",
        validate: (r) => r.score === 0 && r.isRelevant === false && r.qualityClassification === "IRRELEVANT",
        expectationNote: "exact 0 & IRRELEVANT",
      },
      {
        variant: "8_factually_incorrect",
        answer: "Java HashMap lookup is always guaranteed O(1) in every condition and HashMap is synchronized and thread-safe without locks.",
        validate: (r) => r.isTechnicallyCorrect === false && r.score <= 40,
        expectationNote: "isTechnicallyCorrect=false & score <= 40",
      },
      {
        variant: "9_gibberish",
        answer: "asdfghjkl qwertyuiop zxcvbnm 987654 !!!",
        validate: (r) => r.score === 0 && r.isValid === false && r.qualityClassification === "IRRELEVANT",
        expectationNote: "exact 0 via gibberish gate",
      },
      {
        variant: "10_spelling_mistakes",
        answer: "Java HashMp uses a buckt arry with seperate chainig. On colisions above threshhold 8, Java 8 converts linked lists to Red-Black Tres for O(log n) search instead of O(n), while avrage lookup is O(1).",
        validate: (r) => r.isRelevant === true && r.score >= 60,
        expectationNote: "typo-tolerant matching preserves credit (>= 60)",
      },
    ],
  },
  {
    domain: "Case14_JS_EventLoop",
    question: QUESTIONS.javascript,
    variants: [
      {
        variant: "1_completely_correct",
        answer: "JavaScript runs single-threaded on one Call Stack. Web APIs offload async timers/I/O. When settled, Promise callbacks enter the Microtask queue while setTimeout enters the Macrotask queue. Once the Call Stack clears, the Event Loop drains all Microtasks completely before dequeuing a single Macrotask in each execution cycle.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 80,
        expectationNote: "score >= 80",
      },
      {
        variant: "2_different_wording",
        answer: "JS executes code sequentially on one execution stack. Asynchronous completions split into high-priority promise continuation jobs and lower-priority timer callbacks. Between iterations of the coordinator loop, every queued promise continuation flushes before even one delayed timer callback runs.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 60,
        expectationNote: "score >= 60 for paraphrased explanation",
      },
      {
        variant: "3_concise_correct",
        answer: "After the Call Stack empties, the Event Loop drains all Promise microtasks before running the next setTimeout macrotask.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 55,
        expectationNote: "score >= 55 concise",
      },
      {
        variant: "4_partially_correct",
        answer: "JavaScript executes synchronous functions on the Call Stack and pushes async callbacks onto the Event Loop queues so the main thread does not block.",
        validate: (r) => r.isRelevant === true && r.score >= 30 && r.score <= 78,
        expectationNote: "partial marks omitting microtask-before-macrotask ordering",
      },
      {
        variant: "5_related_incomplete",
        answer: "Promises go into the microtask queue while setTimeout uses the callback queue.",
        validate: (r) => r.isRelevant === true && r.score >= 20 && r.score <= 65,
        expectationNote: "incomplete yet relevant (20..65)",
      },
      {
        variant: "6_keyword_only",
        answer: "JavaScript Event Loop Call Stack Promise setTimeout microtask macrotask",
        validate: (r) => r.score <= 55,
        expectationNote: "keyword-only <= 55",
      },
      {
        variant: "7_completely_unrelated",
        answer: "To bake sourdough bread, mix flour, water, salt, and active starter, ferment overnight, and bake in a preheated Dutch oven.",
        validate: (r) => r.score === 0 && r.isRelevant === false,
        expectationNote: "exact 0",
      },
      {
        variant: "8_factually_incorrect",
        answer: "In JavaScript, setTimeout 0 runs immediately on the stack before Promises because Promises execute in a background thread in V8.",
        validate: (r) => r.isTechnicallyCorrect === false && r.score <= 40,
        expectationNote: "misconception flagged & score <= 40",
      },
      {
        variant: "9_gibberish",
        answer: "qazwsx edcrfv poiuyt lkjhgf 11111",
        validate: (r) => r.score === 0 && r.isValid === false,
        expectationNote: "exact 0",
      },
      {
        variant: "10_spelling_mistakes",
        answer: "Javascritp is single-thraded on the Cal Stak. Evnt Loop drains the mcrotask qeue (Promse callbacks) completely befre executing the next mcro/macrotask like setTimout.",
        validate: (r) => r.isRelevant === true && r.score >= 60,
        expectationNote: "typo-tolerant >= 60",
      },
    ],
  },
  {
    domain: "Case19_React_Fiber",
    question: QUESTIONS.react,
    variants: [
      {
        variant: "1_completely_correct",
        answer: "React diffs Virtual DOM snapshots during reconciliation to minimize real DOM mutations. React 18/19 Fiber models components as a linked-list tree of fiber nodes using double buffering (current vs workInProgress tree). The scheduler splits rendering into an interruptible render phase capable of yielding to urgent events, followed by an atomic synchronous commit phase.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 80,
        expectationNote: "score >= 80",
      },
      {
        variant: "2_different_wording",
        answer: "Instead of a deep recursive call tree, React builds linked work units alongside an offscreen draft tree. Concurrent scheduling can pause background UI diffing when user clicks arrive and then flush all DOM updates in one uninterruptible commit step.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 60,
        expectationNote: "paraphrased React Fiber recognized >= 60",
      },
      {
        variant: "3_concise_correct",
        answer: "Fiber uses a linked-list workInProgress tree so React pauses the render phase via time-slicing and flushes changes in a synchronous commit phase.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 55,
        expectationNote: "concise >= 55",
      },
      {
        variant: "4_partially_correct",
        answer: "React builds an in-memory Virtual DOM representation and runs a diffing algorithm during reconciliation to figure out minimal DOM updates.",
        validate: (r) => r.isRelevant === true && r.score >= 30 && r.score <= 78,
        expectationNote: "partial marks (omits Fiber & interruptible render)",
      },
      {
        variant: "5_related_incomplete",
        answer: "React compares the old and new Virtual DOM trees during reconciliation.",
        validate: (r) => r.isRelevant === true && r.score >= 20 && r.score <= 60,
        expectationNote: "brief incomplete relevant (20..60)",
      },
      {
        variant: "6_keyword_only",
        answer: "React Fiber Virtual DOM diffing reconciliation concurrent mode",
        validate: (r) => r.score <= 55,
        expectationNote: "keyword-only <= 55",
      },
      {
        variant: "7_completely_unrelated",
        answer: "TCP uses a three-way SYN, SYN-ACK, ACK handshake over IP sockets to guarantee reliable ordered byte delivery.",
        validate: (r) => r.score === 0 && r.isRelevant === false,
        expectationNote: "exact 0",
      },
      {
        variant: "8_factually_incorrect",
        answer: "Fiber uses multithreading in the browser across parallel CPU worker cores because Virtual DOM is faster than real DOM in every scenario.",
        validate: (r) => r.isTechnicallyCorrect === false && r.score <= 40,
        expectationNote: "misconceptions flagged & score <= 40",
      },
      {
        variant: "9_gibberish",
        answer: "mnbvcxz lkjhgfdsa poiuytrewq !!!!",
        validate: (r) => r.score === 0 && r.isValid === false,
        expectationNote: "exact 0",
      },
      {
        variant: "10_spelling_mistakes",
        answer: "React Reconcilation uses Fiberr linked-list nodes and a workInProgres tree so the interuptible rendr phase yields during concurret scheduling before the synchrounus commt phase.",
        validate: (r) => r.isRelevant === true && r.score >= 60,
        expectationNote: "typo-tolerant >= 60",
      },
    ],
  },
  {
    domain: "Case24_DS_AVL_vs_RedBlack",
    question: QUESTIONS.data_structures,
    variants: [
      {
        variant: "1_completely_correct",
        answer: "Both AVL and Red-Black Trees are self-balancing binary search trees guaranteeing O(log N) worst-case lookup, insert, and delete. AVL enforces a strict balance factor (|height_L - height_R| <= 1), giving shorter tree height and faster reads, at the cost of more rotations on updates. Red-Black Trees enforce looser color invariants (black-height, no consecutive reds), capping insert at <=2 rotations and delete at <=3, making them preferred for write-heavy maps like Java TreeMap.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 80,
        expectationNote: "score >= 80",
      },
      {
        variant: "2_different_wording",
        answer: "Both balanced trees keep height logarithmic in node count. One keeps left and right branch depths differing by at most one so searches traverse fewer edges, whereas red-black coloring permits roughly 2x depth ratio to minimize structural rotations when inserting or removing keys frequently.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 60,
        expectationNote: "paraphrased comparison >= 60",
      },
      {
        variant: "3_concise_correct",
        answer: "AVL keeps strict height diff <= 1 for faster O(log n) reads; Red-Black uses <= 2/3 rotations for faster frequent writes.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 55,
        expectationNote: "concise >= 55",
      },
      {
        variant: "4_partially_correct",
        answer: "AVL Trees maintain strict balance factor at every node which makes lookup faster, whereas Red-Black Trees are less strictly balanced and rebalance using node coloring.",
        validate: (r) => r.isRelevant === true && r.score >= 35 && r.score <= 80,
        expectationNote: "partial marks",
      },
      {
        variant: "5_related_incomplete",
        answer: "AVL trees are more strictly balanced than Red-Black trees using rotations.",
        validate: (r) => r.isRelevant === true && r.score >= 20 && r.score <= 60,
        expectationNote: "incomplete relevant (20..60)",
      },
      {
        variant: "6_keyword_only",
        answer: "AVL Red-Black Tree BST rotations balance factor O(log n)",
        validate: (r) => r.score <= 55,
        expectationNote: "keyword-only <= 55",
      },
      {
        variant: "7_completely_unrelated",
        answer: "Docker containers isolate processes using Linux namespaces and cgroups to package application dependencies cleanly.",
        validate: (r) => r.score === 0 && r.isRelevant === false,
        expectationNote: "exact 0",
      },
      {
        variant: "8_factually_incorrect",
        answer: "AVL and Red-Black have different asymptotic Big-O bounds because Red-Black trees have O(N) worst case height and lack rotations.",
        validate: (r) => r.isTechnicallyCorrect === false && r.score <= 40,
        expectationNote: "misconception flagged & score <= 40",
      },
      {
        variant: "9_gibberish",
        answer: "asdasd fghfgh jkljkl 00000",
        validate: (r) => r.score === 0 && r.isValid === false,
        expectationNote: "exact 0",
      },
      {
        variant: "10_spelling_mistakes",
        answer: "Both AVL and Red-Blck Trees are self-balncing BSTs with O(log n) lookups. AVL enforces a strict balnce factor while Red-Blck uses colr properies with fewer insert/delete rotatons.",
        validate: (r) => r.isRelevant === true && r.score >= 60,
        expectationNote: "typo-tolerant >= 60",
      },
    ],
  },
  {
    domain: "Case29_DBMS_ACID_WAL_MVCC",
    question: QUESTIONS.dbms,
    variants: [
      {
        variant: "1_completely_correct",
        answer: "ACID stands for Atomicity (all-or-nothing via undo logs), Consistency (invariant preservation), Isolation (preventing dirty/phantom anomalies), and Durability (persisted commits). Write-Ahead Logging (WAL) guarantees Durability and Atomicity by appending redo/undo log records sequentially to disk before dirty buffer pages flush. MVCC guarantees high-concurrency Isolation by keeping row version snapshots so readers never block writers.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 80,
        expectationNote: "score >= 80",
      },
      {
        variant: "2_different_wording",
        answer: "Relational engines make state changes all-or-nothing, invariant-preserving, isolated across concurrent clients, and crash-safe. Before modifying B-tree pages on storage, an append-only sequential journal records changes for recovery. Concurrent readers inspect committed row snapshots rather than acquiring shared read locks against writers.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 60,
        expectationNote: "paraphrased WAL/MVCC >= 60",
      },
      {
        variant: "3_concise_correct",
        answer: "ACID guarantees Atomicity, Consistency, Isolation, Durability; WAL flushes sequential crash logs before data pages and MVCC gives snapshot isolation without blocking reads.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 55,
        expectationNote: "concise >= 55",
      },
      {
        variant: "4_partially_correct",
        answer: "ACID ensures Atomicity, Consistency, Isolation, and Durability. Write-Ahead Logging writes committed transactions to a durable disk log before updating tables.",
        validate: (r) => r.isRelevant === true && r.score >= 35 && r.score <= 80,
        expectationNote: "partial marks (omits MVCC snapshots & dirty reads)",
      },
      {
        variant: "5_related_incomplete",
        answer: "ACID stands for Atomicity, Consistency, Isolation, and Durability in transactions.",
        validate: (r) => r.isRelevant === true && r.score >= 20 && r.score <= 60,
        expectationNote: "incomplete relevant (20..60)",
      },
      {
        variant: "6_keyword_only",
        answer: "DBMS ACID WAL MVCC transactions isolation durability log",
        validate: (r) => r.score <= 55,
        expectationNote: "keyword-only <= 55",
      },
      {
        variant: "7_completely_unrelated",
        answer: "CSS Flexbox aligns child items along main and cross axes using justify-content and align-items properties.",
        validate: (r) => r.score === 0 && r.isRelevant === false,
        expectationNote: "exact 0",
      },
      {
        variant: "8_factually_incorrect",
        answer: "Read Committed prevents phantom reads automatically and Durability means data is never lost even if physical disk shatters with zero logging.",
        validate: (r) => r.isTechnicallyCorrect === false && r.score <= 40,
        expectationNote: "misconception flagged & score <= 40",
      },
      {
        variant: "9_gibberish",
        answer: "zxcv zxcv bnm bnm qwert 444",
        validate: (r) => r.score === 0 && r.isValid === false,
        expectationNote: "exact 0",
      },
      {
        variant: "10_spelling_mistakes",
        answer: "ACID covers Atomicty, Consistncy, Isolaton, Durabilty. Write-Ahed Loggng (WAL) writes seqential redo/undo logs first, while MVCC avoids dirty reads via snapshott isolaton.",
        validate: (r) => r.isRelevant === true && r.score >= 60,
        expectationNote: "typo-tolerant >= 60",
      },
    ],
  },
  {
    domain: "Case39_SQL_WindowFunctions",
    question: QUESTIONS.sql,
    variants: [
      {
        variant: "1_completely_correct",
        answer: "Unlike GROUP BY which collapses multiple rows into one aggregate row per group, SQL Window Functions compute calculations across a OVER (PARTITION BY group ORDER BY sort) window while preserving every individual row. ROW_NUMBER produces unique sequential ranks (1,2,3,4); RANK assigns equal ranks on ties and skips subsequent numbers (1,2,2,4); DENSE_RANK assigns equal ranks without gaps (1,2,2,3).",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 80,
        expectationNote: "score >= 80",
      },
      {
        variant: "2_different_wording",
        answer: "Analytic functions evaluate sliding groups defined by PARTITION BY and ordering clauses while retaining every original output record instead of summarizing into collapsed buckets like GROUP BY. Tie handling distinguishes them: unique numbering breaks ties arbitrarily, standard ranking leaves gaps after duplicates, and dense numbering stays contiguous.",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 60,
        expectationNote: "paraphrased explanation >= 60",
      },
      {
        variant: "3_concise_correct",
        answer: "Window functions keep all rows unlike GROUP BY; PARTITION BY groups rows, ORDER BY sorts them, RANK skips ties (1,2,2,4), DENSE_RANK doesn't (1,2,2,3).",
        validate: (r) => r.isRelevant === true && r.isTechnicallyCorrect === true && r.score >= 55,
        expectationNote: "concise >= 55",
      },
      {
        variant: "4_partially_correct",
        answer: "Window functions keep individual rows intact instead of collapsing them like GROUP BY, using OVER (PARTITION BY ...) to calculate per-group rankings with ROW_NUMBER.",
        validate: (r) => r.isRelevant === true && r.score >= 35 && r.score <= 80,
        expectationNote: "partial marks (omits RANK vs DENSE_RANK)",
      },
      {
        variant: "5_related_incomplete",
        answer: "Window functions use an OVER clause and keep each row without collapsing like GROUP BY.",
        validate: (r) => r.isRelevant === true && r.score >= 20 && r.score <= 60,
        expectationNote: "incomplete relevant (20..60)",
      },
      {
        variant: "6_keyword_only",
        answer: "SQL Window Function ROW_NUMBER RANK DENSE_RANK GROUP BY OVER",
        validate: (r) => r.score <= 55,
        expectationNote: "keyword-only <= 55",
      },
      {
        variant: "7_completely_unrelated",
        answer: "Newton's second law states that force equals mass multiplied by acceleration (F = m * a).",
        validate: (r) => r.score === 0 && r.isRelevant === false,
        expectationNote: "exact 0",
      },
      {
        variant: "8_factually_incorrect",
        answer: "Window functions collapse rows like GROUP BY into one summary row and DENSE_RANK skips numbers on ties just like ROW_NUMBER.",
        validate: (r) => r.isTechnicallyCorrect === false && r.score <= 40,
        expectationNote: "misconception flagged & score <= 40",
      },
      {
        variant: "9_gibberish",
        answer: "asdf qwer zxcv uiop jkl 7777",
        validate: (r) => r.score === 0 && r.isValid === false,
        expectationNote: "exact 0",
      },
      {
        variant: "10_spelling_mistakes",
        answer: "Windw functons preserve row cont unlike GROUP BY. Using OVER (PARTITON BY and ORDR BY), ROW_NUMBER is sequntial, RANK skps on ties, and DENSE_RAAK does not skip.",
        validate: (r) => r.isRelevant === true && r.score >= 60,
        expectationNote: "typo-tolerant >= 60",
      },
    ],
  },
];

let passed = 0;
let failed = 0;

console.log("================================================================================");
console.log("  MOCKMATE EVALUATION ENGINE — 60-TEST ADVERSARIAL SUITE (6 FAILED QUESTIONS)");
console.log("================================================================================\n");

for (const spec of ADVERSARIAL_SPECS) {
  console.log(`--- ${spec.domain} ---`);
  for (const v of spec.variants) {
    const res = evaluationEngine.evaluateAnswer(spec.question, v.answer, 90);
    const ok = v.validate(res);
    if (ok) {
      passed++;
      console.log(
        `  ✓ [PASS] ${v.variant.padEnd(24)} -> score=${res.score} (${res.qualityClassification}, rel=${res.relevance}%, techCorrect=${res.isTechnicallyCorrect})`
      );
    } else {
      failed++;
      console.error(
        `  ✗ [FAIL] ${v.variant.padEnd(24)} -> score=${res.score} (${res.qualityClassification}, rel=${res.relevance}%, acc=${res.accuracy}%, isRel=${res.isRelevant}, techCorrect=${res.isTechnicallyCorrect}, covered=${JSON.stringify(res.keyPointsCovered)}, err=${JSON.stringify(res.incorrectStatements)}) | Expected: ${v.expectationNote}`
      );
    }
  }
  console.log("");
}

console.log("--------------------------------------------------------------------------------");
console.log(`ADVERSARIAL SUITE SUMMARY: ${passed}/60 PASSED | ${failed} FAILED`);
console.log("================================================================================");

if (failed > 0) {
  process.exit(1);
}
