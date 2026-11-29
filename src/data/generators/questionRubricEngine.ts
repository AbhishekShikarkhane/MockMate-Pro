import {
  InterviewQuestion,
  QuestionEvaluationRubric,
  RubricWeights10,
} from "@/types";

// Broad language/domain wrappers that provide context rather than constituting the specific answer focus
const CONTEXT_WRAPPER_TOKENS = new Set([
  "java", "python", "javascript", "typescript", "react", "sql", "c++", "csharp", "golang",
  "programming", "language", "software", "engineering", "system", "computer", "science",
  "explain", "describe", "compare", "contrast", "difference", "between", "what", "how",
  "why", "when", "where", "which", "work", "works", "working", "internal", "internally",
  "tell", "time", "encountered", "faced", "situation", "handles", "handle", "handling",
  "happens", "regarding", "used", "using", "concept", "concepts", "basics", "fundamentals",
  "design", "architect", "architecture", "modern", "applications", "enterprise", "general",
]);

const GENERIC_TAGS = new Set([
  "java", "python", "javascript", "typescript", "react", "sql", "databases", "dbms",
  "data structures", "collections", "concurrency", "backend", "frontend", "system design",
  "oop", "basics", "coding", "technical", "behavioral", "hr", "general",
]);

export const STOP_WORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "aren't",
  "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but", "by",
  "can", "can't", "cannot", "could", "couldn't", "did", "didn't", "do", "does", "doesn't", "doing",
  "don't", "down", "during", "each", "few", "for", "from", "further", "had", "hadn't", "has", "hasn't",
  "have", "haven't", "having", "he", "he'd", "he'll", "he's", "her", "here", "here's", "hers", "herself",
  "him", "himself", "his", "how", "how's", "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is",
  "isn't", "it", "it's", "its", "itself", "let's", "me", "more", "most", "mustn't", "my", "myself", "no",
  "nor", "not", "of", "off", "on", "once", "only", "or", "other", "ought", "our", "ours", "ourselves",
  "out", "over", "own", "same", "shan't", "she", "she'd", "she'll", "she's", "should", "shouldn't", "so",
  "some", "such", "than", "that", "that's", "the", "their", "theirs", "them", "themselves", "then", "there",
  "there's", "these", "they", "they'd", "they'll", "they're", "they've", "this", "those", "through", "to",
  "too", "under", "until", "up", "very", "was", "wasn't", "we", "we'd", "we'll", "we're", "we've", "were",
  "weren't", "what", "what's", "when", "when's", "where", "where's", "which", "while", "who", "who's",
  "whom", "why", "why's", "with", "won't", "would", "wouldn't", "you", "you'd", "you'll", "you're", "you've",
  "your", "yours", "yourself", "yourselves",
]);

// Domain semantic knowledge profiles matched ONLY when question prompt directly asks about the topic
interface TopicProfile {
  id: string;
  matchQuestion: RegExp;
  subjectTokens: string[];
  criticalConcepts: string[];
  requiredConcepts: string[];
  optionalConcepts: string[];
  commonMisconceptions: string[];
  technicalRequirements: string[];
  semanticEquivalents: string[];
  unrelatedCategoryRejections?: RegExp[];
}

const DOMAIN_TOPIC_PROFILES: TopicProfile[] = [
  {
    id: "jvm_vtable",
    matchQuestion: /\b(vtable|invokevirtual|virtual\s+method\s+table)\b/i,
    subjectTokens: [
      "vtable", "invokevirtual", "virtual", "dispatch", "method", "table", "pointer",
      "pointers", "offset", "hotspot", "jvm", "overriding", "polymorphism", "subclass", "inherit",
    ],
    criticalConcepts: [
      "Per-class virtual method table (vtable) mapping method pointers",
      "invokevirtual performs an O(1) indexed offset lookup at runtime",
    ],
    requiredConcepts: [
      "Virtual method table (vtable) stored per loaded class in HotSpot JVM",
      "Subclasses inherit parent vtable and overwrite entries for overridden methods",
      "invokevirtual performs O(1) offset lookup instead of walking the hierarchy",
    ],
    optionalConcepts: [
      "Runtime polymorphism based on actual instance type",
      "Inline caching / devirtualization optimizations",
    ],
    commonMisconceptions: [
      "polymorphism is only compile time",
      "static methods can be overridden for runtime polymorphism",
    ],
    technicalRequirements: [
      "Must explain JVM virtual method table (vtable) or invokevirtual offset dispatch rather than high-level OOP polymorphism alone.",
    ],
    semanticEquivalents: [
      "vtable", "virtual method table", "invokevirtual", "method pointers",
      "offset lookup", "o(1)", "hotspot", "dynamic dispatch",
      "method overriding", "actual instance", "runtime object", "subclass",
    ],
  },
  {
    id: "java_polymorphism",
    matchQuestion: /\bpolymorph/i,
    subjectTokens: [
      "polymorphism", "polymorphic", "overriding", "overloading", "dispatch",
      "forms", "implementations", "behavior", "subtype", "binding", "vtable", "inheritance", "interface",
    ],
    criticalConcepts: [
      "Ability to take multiple forms / one interface multiple implementations",
      "Method behavior determined dynamically by actual runtime object type",
    ],
    requiredConcepts: [
      "One interface / superclass reference with multiple subclass implementations",
      "Runtime polymorphism via method overriding (dynamic dispatch)",
      "Compile-time polymorphism via method overloading",
    ],
    optionalConcepts: [
      "JVM invokevirtual / vtable lookup",
      "Code example demonstrating parent reference holding child object",
      "Extensibility and loose coupling tradeoffs",
    ],
    commonMisconceptions: [
      "polymorphism is a database",
      "polymorphism is only compile time",
      "java supports multiple inheritance of classes",
      "static methods can be overridden for runtime polymorphism",
      "private methods participate in runtime polymorphism",
    ],
    technicalRequirements: [
      "Must explain behavioral variation across object types or overloading signatures rather than simply calling Java OOP.",
    ],
    semanticEquivalents: [
      "many forms", "multiple forms", "one interface", "multiple implementations",
      "same method different behavior", "method behavior depends on object type",
      "depends on object type", "actual object type", "runtime object",
      "dynamic dispatch", "dynamic method dispatch", "late binding", "runtime binding",
      "virtual method", "vtable", "invokevirtual", "method overriding", "method overloading",
      "same method name", "different implementations", "subclass overrides", "parent reference",
    ],
    unrelatedCategoryRejections: [
      /\bpolymorphism\s+is\s+(a\s+)?(database|sql|table|server|hardware|compiler|variable\s+type|loop)\b/i,
    ],
  },
  {
    id: "java_hashmap",
    matchQuestion: /\bhash\s*map\b/i,
    subjectTokens: ["hashmap", "hash", "bucket", "buckets", "collision", "chaining", "treeify", "load factor", "rehash"],
    criticalConcepts: [
      "Hashing keys to array buckets",
      "Collision resolution (separate chaining / Red-Black Tree)",
    ],
    requiredConcepts: [
      "Hash code mapping to array of Node buckets",
      "Separate chaining with linked lists",
      "Java 8 Red-Black Tree conversion (TREEIFY_THRESHOLD 8)",
      "Time complexity O(1) average vs O(log N) worst-case",
      "Load factor and rehashing",
    ],
    optionalConcepts: [
      "High-bit hash spreading (h ^ (h >>> 16))",
      "Capacity >= 64 treeification guard & untreeifying threshold 6",
      "Thread safety contrast with ConcurrentHashMap",
    ],
    commonMisconceptions: [
      "hashmap is synchronized",
      "hashmap is thread-safe",
      "hashmap is completely thread safe",
      "hashmap lookup is always guaranteed o(1)",
      "zero collisions",
    ],
    technicalRequirements: [
      "Must state accurately that HashMap is non-synchronized and worst-case lookup degrades from O(1).",
    ],
    semanticEquivalents: [
      "hashcode", "buckets", "index", "collision", "linked list", "chaining",
      "red-black tree", "balanced tree", "treeify", "threshold 8", "o(1)", "o(log n)",
      "amortized", "load factor", "0.75", "rehash", "resize", "open addressing",
    ],
  },
  {
    id: "python_gil",
    matchQuestion: /\bgil\b|\bglobal interpreter lock\b/i,
    subjectTokens: ["gil", "global interpreter lock", "cpython", "reference counting", "multiprocessing", "mutex"],
    criticalConcepts: [
      "Mutex allowing one thread to execute Python bytecodes at a time",
      "CPython reference counting memory safety",
    ],
    requiredConcepts: [
      "GIL mutex serialization in CPython",
      "Reference counting protection",
      "CPU-bound vs I/O-bound behavior",
      "Bypassing via multiprocessing or native C extensions",
    ],
    optionalConcepts: [
      "Release during I/O syscalls",
      "Subinterpreters / PEP 684 / no-gil PEP 703",
    ],
    commonMisconceptions: [
      "gil makes python completely single-threaded",
      "threading speeds up cpu bound tasks in python",
    ],
    technicalRequirements: [
      "Must distinguish I/O-bound concurrency from CPU-bound parallelism.",
    ],
    semanticEquivalents: [
      "mutex", "lock", "bytecode", "reference count", "cpython", "single thread execution",
      "cpu bound", "io bound", "multiprocessing", "separate processes", "c extensions", "numpy",
    ],
  },
  {
    id: "js_event_loop",
    matchQuestion: /\bevent loop\b/i,
    subjectTokens: ["event loop", "call stack", "microtask", "macrotask", "promise", "settimeout", "callback queue"],
    criticalConcepts: [
      "Call stack execution",
      "Microtask queue drains before next macrotask",
    ],
    requiredConcepts: [
      "Call Stack synchronous execution",
      "Microtask Queue (Promises, queueMicrotask)",
      "Macrotask Queue (setTimeout, setInterval, I/O)",
      "Drain order: full microtask flush before next macrotask",
    ],
    optionalConcepts: [
      "Web APIs offloading",
      "requestAnimationFrame / browser paint lifecycle",
    ],
    commonMisconceptions: [
      "settimeout 0 runs immediately",
      "promises execute in a background thread",
      "macrotasks execute before microtasks",
    ],
    technicalRequirements: [
      "Must describe priority of microtasks over macrotasks after stack clears.",
    ],
    semanticEquivalents: [
      "call stack", "microtask", "macrotask", "promise", "settimeout", "queue",
      "single-threaded", "non-blocking", "priority", "flush", "drain",
    ],
  },
  {
    id: "react_fiber",
    matchQuestion: /\breact\b.*\b(fiber|reconcil)/i,
    subjectTokens: ["fiber", "reconciliation", "virtual dom", "workinprogress", "concurrent", "commit phase", "render phase"],
    criticalConcepts: [
      "Linked-list Fiber node architecture enabling interruptible rendering",
      "Render phase vs Commit phase separation",
    ],
    requiredConcepts: [
      "Virtual DOM / diffing heuristic",
      "Fiber node linked list",
      "workInProgress tree double buffering",
      "Interruptible render phase vs atomic synchronous commit phase",
    ],
    optionalConcepts: [
      "Priority scheduling lanes / time-slicing",
      "Stack reconciler recursive limitation",
    ],
    commonMisconceptions: [
      "fiber uses multithreading in the browser",
      "virtual dom is faster than real dom in every scenario",
    ],
    technicalRequirements: [
      "Must explain pause/resume cooperative multitasking rather than browser multithreading.",
    ],
    semanticEquivalents: [
      "fiber", "linked list", "workinprogress", "double buffering", "render phase",
      "commit phase", "concurrent", "time slicing", "interruptible", "virtual dom", "diffing",
    ],
  },
  {
    id: "db_indexing",
    matchQuestion: /\b(b-?tree|hash\s+index|database\s+index|indexing)\b/i,
    subjectTokens: ["b-tree", "btree", "b+ tree", "hash index", "index", "range query", "point lookup"],
    criticalConcepts: [
      "B-Tree sorted multi-way structure supporting range queries",
      "Hash index O(1) equality-only lookup",
    ],
    requiredConcepts: [
      "B-Tree / B+Tree O(log N) lookup and range queries (BETWEEN, <, >, ORDER BY)",
      "Hash index O(1) point equality lookup without range support",
    ],
    optionalConcepts: [
      "Sequential leaf node pointers in B+Tree",
      "Write amplification / disk page locality",
    ],
    commonMisconceptions: [
      "hash index supports range queries",
      "hash index supports order by",
      "b-tree is o(1)",
    ],
    technicalRequirements: [
      "Must contrast ordered range scan capability against equality-only hash hashing.",
    ],
    semanticEquivalents: [
      "b-tree", "b+ tree", "sorted", "range query", "range queries", "range scan", "order by",
      "hash", "equality", "point lookup", "o(log n)", "o(1)", "sequential", "leaf",
    ],
  },
  {
    id: "cap_theorem",
    matchQuestion: /\bcap\s+theorem\b/i,
    subjectTokens: ["cap", "consistency", "availability", "partition tolerance", "cp", "ap"],
    criticalConcepts: [
      "Consistency, Availability, Partition Tolerance definitions",
      "Network partitions are unavoidable in distributed networks -> CP vs AP choice",
    ],
    requiredConcepts: [
      "Consistency (linearizability / latest write)",
      "Availability (non-error response)",
      "Partition Tolerance (functions despite network drops)",
      "Partitions cannot be avoided, forcing CP vs AP tradeoff",
    ],
    optionalConcepts: [
      "PACELC extension",
      "Quorum / eventual consistency examples",
    ],
    commonMisconceptions: [
      "you can freely pick ca over distributed networks",
      "network partitions can be completely prevented",
    ],
    technicalRequirements: [
      "Must explain why CA is impossible in real partitioned distributed systems.",
    ],
    semanticEquivalents: [
      "consistency", "availability", "partition tolerance", "network partition",
      "inevitable", "unavoidable", "cannot be avoided", "cp vs ap", "cp", "ap", "quorum",
    ],
  },
  {
    id: "dbms_acid_mvcc",
    matchQuestion: /\b(acid|mvcc|write[\s-]?ahead\s+log|wal)\b/i,
    subjectTokens: ["acid", "atomicity", "consistency", "isolation", "durability", "wal", "write-ahead", "mvcc", "snapshot", "transactions"],
    criticalConcepts: [
      "ACID properties (Atomicity, Consistency, Isolation, Durability)",
      "WAL for Durability and MVCC / locking for Isolation",
    ],
    requiredConcepts: [
      "Atomicity (all-or-nothing transaction commits/rollback)",
      "Consistency & Isolation (concurrent transaction visibility control)",
      "Durability via Write-Ahead Logging (WAL)",
      "MVCC snapshot isolation (readers do not block writers)",
    ],
    optionalConcepts: [
      "Two-Phase Locking (2PL) / Redo & Undo logs",
      "Dirty reads, non-repeatable reads, and phantom reads",
    ],
    commonMisconceptions: [
      "durability means data is never lost even if physical disk shatters",
      "read committed prevents phantom reads",
    ],
    technicalRequirements: [
      "Must explain transaction guarantees (WAL durability and MVCC/locking isolation).",
    ],
    semanticEquivalents: [
      "acid", "atomicity", "consistency", "isolation", "durability",
      "write-ahead logging", "wal", "mvcc", "snapshot", "rollback", "commit",
    ],
  },
  {
    id: "avl_red_black_trees",
    matchQuestion: /\bavl\b.*\bred[\s-]?black\b|\bred[\s-]?black\b.*\bavl\b/i,
    subjectTokens: ["avl", "red-black", "bst", "binary search tree", "balance", "height", "rotations", "coloring", "tree", "trees"],
    criticalConcepts: [
      "Both AVL and Red-Black are self-balancing BSTs with O(log N) lookup",
      "AVL strict height balance vs Red-Black looser balance and fewer rotations",
    ],
    requiredConcepts: [
      "Self-balancing BST guaranteeing O(log N) height",
      "AVL strict balance factor (height diff <= 1) for faster reads",
      "Red-Black color invariants & looser balance (~2x depth)",
      "Fewer rotations on Red-Black inserts/deletes (<=2 / <=3) for write-heavy systems",
    ],
    optionalConcepts: [
      "Linux scheduler / Java TreeMap / C++ std::map usage",
      "Memory overhead of color bit vs balance factor integer",
    ],
    commonMisconceptions: [
      "avl and red-black have different asymptotic big-o bounds",
      "red-black trees have o(n) worst case",
    ],
    technicalRequirements: [
      "Must contrast strict balance (read performance) against looser rotation bounds (write performance).",
    ],
    semanticEquivalents: [
      "avl", "red-black", "self-balancing", "bst", "binary search tree",
      "balance factor", "height", "rotations", "color", "read", "write", "o(log n)",
    ],
  },
  {
    id: "sql_window_functions",
    matchQuestion: /\bwindow\s+functions?\b|\brow_number\b.*\bdense_rank\b/i,
    subjectTokens: ["window", "over", "partition", "order", "row_number", "rank", "dense_rank", "group by", "rows", "ranking"],
    criticalConcepts: [
      "Window functions preserve individual input rows unlike GROUP BY",
      "OVER (PARTITION BY ... ORDER BY ...) window frame + ROW_NUMBER/RANK/DENSE_RANK tie differences",
    ],
    requiredConcepts: [
      "Preserves individual rows rather than collapsing like GROUP BY",
      "OVER clause defining PARTITION BY and ORDER BY window",
      "ROW_NUMBER unique sequential numbering",
      "RANK (skips numbers on ties) vs DENSE_RANK (contiguous/no gaps on ties)",
    ],
    optionalConcepts: [
      "LEAD/LAG framing or QUALIFY filtering",
      "Frame specifications (ROWS BETWEEN ...)",
    ],
    commonMisconceptions: [
      "window functions collapse rows like group by",
      "dense_rank skips numbers on ties",
    ],
    technicalRequirements: [
      "Must explain row preservation vs GROUP BY aggregation and distinguish RANK vs DENSE_RANK on ties.",
    ],
    semanticEquivalents: [
      "window function", "analytic function", "over", "partition by", "order by",
      "row_number", "rank", "dense_rank", "group by", "preserve", "collapse", "ties", "gaps",
    ],
  },
  {
    id: "bst_validation",
    matchQuestion: /\bvalid\s+binary\s+search\s+tree\b|\bbst\b.*\bleft\s*<\s*root\b/i,
    subjectTokens: ["bst", "binary search tree", "left", "right", "root", "min", "max", "bounds", "in-order", "inorder", "ancestor", "grandparent", "subtree"],
    criticalConcepts: [
      "Local left < root < right check fails against ancestor bounds",
      "Recursive (min, max) range bounds OR strictly ascending In-Order traversal",
    ],
    requiredConcepts: [
      "Local check misses subtree nodes violating grandparent/ancestor bounds",
      "Pass recursive (min, max) value range bounds down subtrees",
      "In-Order traversal strictly ascending alternative",
      "O(N) time complexity visiting each node once",
    ],
    optionalConcepts: [
      "O(H) recursion stack space complexity",
      "Duplicate key boundary handling (< vs <=)",
    ],
    commonMisconceptions: [
      "checking left < root < right locally at each node is sufficient",
    ],
    technicalRequirements: [
      "Must explain why subtree values are constrained by ancestors and how bounds or In-Order traversal verify validity.",
    ],
    semanticEquivalents: [
      "ancestor", "grandparent", "subtree", "min", "max", "bounds", "range",
      "recursive", "in-order", "ascending", "increasing", "o(n)",
    ],
  },
  {
    id: "binary_search_complexity",
    matchQuestion: /\bbinary\s+search\b/i,
    subjectTokens: ["binary search", "sorted", "o(log n)", "logarithmic", "midpoint", "halving"],
    criticalConcepts: ["O(log n) time complexity", "Requires sorted collection"],
    requiredConcepts: ["O(log n) / logarithmic time complexity", "Dividing search space in half"],
    optionalConcepts: ["O(1) space iterative vs O(log n) recursive"],
    commonMisconceptions: ["binary search works on unsorted arrays", "binary search is o(1)"],
    technicalRequirements: ["Must state O(log n) or halving mechanism accurately."],
    semanticEquivalents: ["o(log n)", "o(logn)", "log n", "logarithmic", "half", "sorted", "divide and conquer"],
  },
];

export function extractContentKeywords(text: string): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[^a-z0-9_\-\/\+\.\s]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^[\.\-\/]+|[\.\-\/]+$/g, ""))
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function hashQuestionKey(str: string): string {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h).toString(36);
}

function resolveDefaultWeights(category: InterviewQuestion["category"], customRubric?: Record<string, number>): RubricWeights10 {
  if (customRubric) {
    const r = customRubric.relevance ?? 2;
    const c = customRubric.conceptualCorrectness ?? customRubric.conceptual ?? 3;
    const comp = customRubric.completeness ?? 2;
    const t = customRubric.technicalAccuracy ?? customRubric.accuracy ?? 2;
    const e = customRubric.explanationAndExamples ?? customRubric.clarity ?? 1;
    const total = r + c + comp + t + e;
    if (total > 0) {
      return {
        relevance: Number(((r / total) * 10).toFixed(2)),
        conceptualCorrectness: Number(((c / total) * 10).toFixed(2)),
        completeness: Number(((comp / total) * 10).toFixed(2)),
        technicalAccuracy: Number(((t / total) * 10).toFixed(2)),
        explanationAndExamples: Number(((e / total) * 10).toFixed(2)),
      };
    }
  }

  switch (category) {
    case "coding":
      return {
        relevance: 2,
        conceptualCorrectness: 2.5,
        completeness: 2,
        technicalAccuracy: 2.5,
        explanationAndExamples: 1,
      };
    case "behavioral":
    case "hr":
      return {
        relevance: 2,
        conceptualCorrectness: 2.5,
        completeness: 2,
        technicalAccuracy: 1.5,
        explanationAndExamples: 2,
      };
    case "system-design":
    case "technical":
    default:
      return {
        relevance: 2,
        conceptualCorrectness: 3,
        completeness: 2,
        technicalAccuracy: 2,
        explanationAndExamples: 1,
      };
  }
}

function detectQuestionIntent(text: string, category: InterviewQuestion["category"]): QuestionEvaluationRubric["questionIntent"] {
  if (category === "behavioral" || category === "hr") return "behavioral";
  if (category === "coding") return "coding";
  if (category === "system-design") return "design";
  const lower = text.toLowerCase();
  if (/\b(compare|difference|versus|vs\.?|contrast)\b/.test(lower)) return "comparison";
  if (/\b(what is|define|explain what|meaning of)\b/.test(lower)) return "definition";
  if (/\b(how does|internal|architecture|walk through|how do)\b/.test(lower)) return "how_it_works";
  if (/\b(design|architect|build|scale)\b/.test(lower)) return "design";
  return "general";
}

/**
 * Extracts core subject focus tokens from the question prompt, separating them from
 * broad background language wrappers (e.g., "Java" in "What is polymorphism in Java?").
 */
function extractSubjectAndContext(question: InterviewQuestion, profile?: TopicProfile): {
  subjectTokens: string[];
  contextTokens: string[];
} {
  const promptTokens = extractContentKeywords(question.text);
  const tagTokens = (question.tags || [])
    .flatMap((t) => extractContentKeywords(t))
    .filter((t) => !STOP_WORDS.has(t));

  const contextSet = new Set<string>();
  const subjectSet = new Set<string>(profile ? profile.subjectTokens : []);

  for (const tok of promptTokens) {
    if (CONTEXT_WRAPPER_TOKENS.has(tok)) {
      contextSet.add(tok);
    } else if (tok.length > 2) {
      subjectSet.add(tok);
    }
  }

  for (const tok of tagTokens) {
    if (CONTEXT_WRAPPER_TOKENS.has(tok) || GENERIC_TAGS.has(tok)) {
      contextSet.add(tok);
    } else if (tok.length > 2) {
      // Only add non-generic tag tokens to subject if no specific profile overrode it, or if mentioned in prompt/expectedAnswer
      if (!profile || question.text.toLowerCase().includes(tok)) {
        subjectSet.add(tok);
      }
    }
  }

  // Fallback: if all prompt tokens were context tokens (e.g., "Compare Java and Python"), treat them as subject
  if (subjectSet.size === 0) {
    promptTokens.forEach((t) => {
      if (t.length > 1) subjectSet.add(t);
    });
  }

  return {
    subjectTokens: Array.from(subjectSet),
    contextTokens: Array.from(contextSet),
  };
}

// Phase 10: Rubric cache to avoid recomputing rubrics repeatedly for identical questions
const rubricCache = new Map<string, QuestionEvaluationRubric>();
const MAX_RUBRIC_CACHE_SIZE = 250;

export function findTopicProfile(question: InterviewQuestion): TopicProfile | undefined {
  return DOMAIN_TOPIC_PROFILES.find((p) => p.matchQuestion.test(question.text));
}

export function getOrBuildQuestionRubric(question: InterviewQuestion): QuestionEvaluationRubric {
  if (question.rubricConfig && question.rubricConfig.requiredConcepts.length > 0) {
    return question.rubricConfig;
  }

  const cacheKey = `${question.id || "q"}::${hashQuestionKey(
    `${question.text}|${question.expectedAnswer || ""}|${(question.expectedConcepts || []).join(",")}|${question.category}`
  )}`;

  const cached = rubricCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const profile = findTopicProfile(question);
  const { subjectTokens, contextTokens } = extractSubjectAndContext(question, profile);

  // Derive required concepts from explicit question metadata first, then topic profile, then derived from expectedAnswer (never inventing unrelated topics)
  let requiredConcepts: string[] = [];
  if (question.expectedConcepts && question.expectedConcepts.length > 0) {
    requiredConcepts = [...question.expectedConcepts];
  } else if (question.keyPoints && question.keyPoints.length > 0) {
    requiredConcepts = [...question.keyPoints];
  } else if (profile) {
    requiredConcepts = [...profile.requiredConcepts];
  } else if (question.expectedAnswer && question.expectedAnswer.trim().length >= 15) {
    // Derive up to 4 factual clauses directly from expectedAnswer without breaking code/decimal identifiers like node.left or 0.75
    const clauses = question.expectedAnswer
      .split(/[.;]+(?:\s+|$)/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 12);
    requiredConcepts = clauses.slice(0, 4);
  } else {
    const specificTags = (question.tags || []).filter((t) => !GENERIC_TAGS.has(t.toLowerCase()));
    requiredConcepts = specificTags.length > 0 ? specificTags : (question.tags || []).slice(0, 3);
  }

  const criticalConcepts =
    question.criticalConcepts && question.criticalConcepts.length > 0
      ? [...question.criticalConcepts]
      : profile
      ? [...profile.criticalConcepts]
      : requiredConcepts.slice(0, Math.min(2, requiredConcepts.length));

  const optionalConcepts =
    question.optionalConcepts && question.optionalConcepts.length > 0
      ? [...question.optionalConcepts]
      : profile
      ? [...profile.optionalConcepts]
      : question.acceptableAlternatives && question.acceptableAlternatives.length > 0
      ? [...question.acceptableAlternatives]
      : [];

  const seenMisconceptions = new Set<string>();
  const commonMisconceptions: string[] = [];
  for (const rawMisc of [
    ...(question.commonMisconceptions || []),
    ...(profile ? profile.commonMisconceptions : []),
  ]) {
    const trimmedMisc = rawMisc.trim();
    const normMisc = trimmedMisc.toLowerCase();
    if (normMisc && !seenMisconceptions.has(normMisc)) {
      seenMisconceptions.add(normMisc);
      commonMisconceptions.push(trimmedMisc);
    }
  }

  const technicalCorrectnessRequirements =
    question.technicalCorrectnessRequirements && question.technicalCorrectnessRequirements.length > 0
      ? [...question.technicalCorrectnessRequirements]
      : profile
      ? [...profile.technicalRequirements]
      : [
          question.category === "behavioral" || question.category === "hr"
            ? "Concrete Situation, Task, personal Action, and measurable Result aligned with the prompt."
            : "Technically accurate explanation directly addressing the prompt without factual contradictions.",
        ];

  const rubric: QuestionEvaluationRubric = {
    questionId: question.id || `rubric_${cacheKey}`,
    questionText: question.text,
    expectedAnswer:
      question.expectedAnswer ||
      "Provide a direct, technically accurate explanation covering core mechanisms, tradeoffs, and concrete examples.",
    requiredConcepts,
    optionalConcepts,
    criticalConcepts,
    commonMisconceptions,
    technicalCorrectnessRequirements,
    targetSubjectTokens: subjectTokens,
    contextTokens,
    questionIntent: detectQuestionIntent(question.text, question.category),
    maxScore: question.maxScore || 10,
    difficultyLevel: question.difficulty || "medium",
    weights: resolveDefaultWeights(question.category, question.rubric),
  };

  if (rubricCache.size >= MAX_RUBRIC_CACHE_SIZE) {
    const firstKey = rubricCache.keys().next().value;
    if (firstKey) rubricCache.delete(firstKey);
  }
  rubricCache.set(cacheKey, rubric);

  return rubric;
}

export function clearRubricCache(): void {
  rubricCache.clear();
}
