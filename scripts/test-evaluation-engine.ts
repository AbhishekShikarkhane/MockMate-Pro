import { evaluationEngine } from "../src/data/generators/evaluationEngine";
import { InterviewQuestion } from "../src/types";

const sampleTechnicalQuestion: InterviewQuestion = {
  id: "q_test_tech_01",
  text: "Explain how Java's HashMap works internally. How does it handle hash collisions, what changed in Java 8 regarding tree buckets, and what is the amortized vs worst-case time complexity?",
  category: "technical",
  company: "Google",
  jobRole: "Software Engineer",
  difficulty: "medium",
  tags: ["Java", "HashMap", "Data Structures", "Collections", "Hashing"],
  expectedConcepts: ["Hash code", "Buckets", "Collision resolution", "Separate chaining", "Red-Black Tree", "Java 8 threshold 8", "Amortized O(1)", "Worst-case O(log N)"],
  expectedAnswer: "Java HashMap is an array of Node buckets. Keys are hashed, bit-spread, and mapped to an index. Collisions initially use linked lists (separate chaining). In Java 8, when a bucket exceeds TREEIFY_THRESHOLD (8 entries) and capacity is at least 64, it converts to a Red-Black Tree (TreeNode), reducing worst-case lookup from O(N) to O(log N). Average get/put is O(1).",
  acceptableAlternatives: ["Trie index", "Open addressing explanation as contrast", "ConcurrentHashMap segmented locking"],
  commonMisconceptions: ["HashMap lookup is always guaranteed O(1)", "HashMap is thread-safe without synchronization"],
};

const sampleBehavioralQuestion: InterviewQuestion = {
  id: "q_test_hr_01",
  text: "Tell me about a time you faced a critical production incident or major team disagreement during a software delivery deadline. How did you resolve it?",
  category: "behavioral",
  company: "Amazon",
  jobRole: "SDE-2",
  difficulty: "medium",
  tags: ["Behavioral", "Conflict Resolution", "Incident Management", "Leadership"],
  expectedConcepts: ["Situation", "Task", "Action", "Result", "Ownership", "Root Cause Analysis"],
  expectedAnswer: "Structured STAR response: Situation context, Task responsibility, proactive technical Action taken with team alignment, and measurable Result with post-mortem learning.",
};

interface TestCase {
  id: number;
  categoryName: string;
  question: InterviewQuestion;
  answer: string;
  expectedMinScore: number;
  expectedMaxScore: number;
  expectedClassification?: string;
  validator: (res: any) => boolean;
}

const testCases: TestCase[] = [
  // 1. EMPTY ANSWER
  {
    id: 1,
    categoryName: "Empty Answer",
    question: sampleTechnicalQuestion,
    answer: "",
    expectedMinScore: 0,
    expectedMaxScore: 0,
    expectedClassification: "EMPTY",
    validator: (r) => r.score === 0 && r.relevance === 0 && r.qualityClassification === "EMPTY",
  },
  // 2. GIBBERISH / RANDOM KEYBOARD MASH
  {
    id: 2,
    categoryName: "Random Keyboard Mash",
    question: sampleTechnicalQuestion,
    answer: "asdfghjkl qwertyuiop zxcvbnm lkjhgfdsapoiuytrewq asdfasdfasdf",
    expectedMinScore: 0,
    expectedMaxScore: 5,
    expectedClassification: "IRRELEVANT",
    validator: (r) => r.score <= 5 && r.qualityClassification === "IRRELEVANT",
  },
  // 3. REPETITIVE FILLER
  {
    id: 3,
    categoryName: "Repetitive Filler Words",
    question: sampleTechnicalQuestion,
    answer: "HashMap is good performance performance performance performance data structure performance performance collections performance performance hashmap performance data.",
    expectedMinScore: 0,
    expectedMaxScore: 10,
    expectedClassification: "IRRELEVANT",
    validator: (r) => r.score <= 10,
  },
  // 4. ADMITTING IGNORANCE
  {
    id: 4,
    categoryName: "Admission of Not Knowing",
    question: sampleTechnicalQuestion,
    answer: "I don't know the answer to this question.",
    expectedMinScore: 0,
    expectedMaxScore: 10,
    expectedClassification: "INCOMPLETE",
    validator: (r) => r.score <= 10 && r.technicalCorrectness === 0,
  },
  // 5. OFF-TOPIC / IRRELEVANT
  {
    id: 5,
    categoryName: "Off-Topic / Completely Irrelevant",
    question: sampleTechnicalQuestion,
    answer: "To cook delicious pasta, boil water with generous salt, cook for 8 minutes until al dente, and toss with olive oil and fresh basil sauce.",
    expectedMinScore: 0,
    expectedMaxScore: 15,
    expectedClassification: "IRRELEVANT",
    validator: (r) => r.score <= 15 && r.relevance <= 15,
  },
  // 6. FACTUALLY INCORRECT WITH MISCONCEPTION
  {
    id: 6,
    categoryName: "Factually Incorrect with Common Misconception",
    question: sampleTechnicalQuestion,
    answer: "HashMap lookup is always guaranteed O(1) in all conditions because hashing ensures unique slot allocation with zero collisions. HashMap is thread-safe without synchronization.",
    expectedMinScore: 15,
    expectedMaxScore: 40,
    expectedClassification: "INCORRECT",
    validator: (r) => r.score <= 40 && r.qualityClassification === "INCORRECT",
  },
  // 7. VERY BRIEF / SUPERFICIAL
  {
    id: 7,
    categoryName: "Superficial 1-Sentence Answer",
    question: sampleTechnicalQuestion,
    answer: "It uses buckets and keys to store data.",
    expectedMinScore: 20,
    expectedMaxScore: 50,
    expectedClassification: "INCOMPLETE",
    validator: (r) => r.score >= 20 && r.score <= 50 && r.qualityClassification === "INCOMPLETE",
  },
  // 8. PARTIALLY CORRECT
  {
    id: 8,
    categoryName: "Partially Correct (Covers Basics, Misses Java 8 & Complexity)",
    question: sampleTechnicalQuestion,
    answer: "In Java, a HashMap has an array of buckets. When you put an item, it calculates the hashCode and maps it to a bucket. If there is a collision, it stores nodes in a linked list using chaining.",
    expectedMinScore: 50,
    expectedMaxScore: 72,
    expectedClassification: "PARTIALLY_CORRECT",
    validator: (r) => r.score >= 50 && r.score <= 72,
  },
  // 9. CONCEPTUALLY SOUND BUT INFORMAL
  {
    id: 9,
    categoryName: "Conceptually Sound but Informal Terminology",
    question: sampleTechnicalQuestion,
    answer: "HashMap works by hashing keys to find an index slot. When collisions happen, Java used to just make a long chain of items. But since Java 8, if too many items clump into one slot (specifically 8 items), it changes the chain into a balanced search tree so search won't slow down to linear time.",
    expectedMinScore: 60,
    expectedMaxScore: 82,
    validator: (r) => r.score >= 60 && r.score <= 82,
  },
  // 10. CORRECT ALTERNATIVE EXPLANATION
  {
    id: 10,
    categoryName: "Recognized Valid Alternative Approach",
    question: sampleTechnicalQuestion,
    answer: "Java HashMap handles collisions via separate chaining with balanced trees. As an alternative valid approach in high-concurrency systems, ConcurrentHashMap segmented locking or lock-free CAS buckets are used. Open addressing explanation as contrast avoids pointer overhead but suffers from clustering.",
    expectedMinScore: 75,
    expectedMaxScore: 92,
    validator: (r) => r.score >= 75 && r.strengths.some((s: string) => s.includes("Alternative") || s.includes("complexity") || s.includes("concepts")),
  },
  // 11. GOOD TECHNICAL ANSWER
  {
    id: 11,
    categoryName: "Good Technical Answer",
    question: sampleTechnicalQuestion,
    answer: "Java's HashMap is backed by an array of Node<K,V> buckets. When a key-value pair is inserted, hash(key) calculates a 32-bit hash and bitwise ANDs with (n-1) to determine index. Collisions are resolved through separate chaining. In Java 8, once a bucket has >= 8 elements and capacity >= 64, it treeifies into a Red-Black Tree. Average time complexity is O(1) for get/put.",
    expectedMinScore: 72,
    expectedMaxScore: 88,
    expectedClassification: "GOOD",
    validator: (r) => r.score >= 72 && r.score <= 88,
  },
  // 12. EXCELLENT TECHNICAL ANSWER WITH COMPLEXITY AND TRADEOFFS
  {
    id: 12,
    categoryName: "Excellent Senior Technical Answer (Tradeoffs + Asymptotic Bounds)",
    question: sampleTechnicalQuestion,
    answer: "Java's HashMap is implemented as an array of buckets with separate chaining. When inserting, the key's hashCode undergoes a bit-spread function (h ^ (h >>> 16)) to mitigate poor hashing, and the bucket index is computed via (n - 1) & hash. First, collisions are resolved via linked lists. Second, in Java 8, when a bucket exceeds TREEIFY_THRESHOLD (8 entries) and table capacity reaches 64, the bin is converted into a Red-Black Tree (TreeNode). This caps worst-case search latency from O(N) down to O(log N). Average time complexity remains O(1) for get and put, with space complexity O(N). Architectural tradeoffs include memory overhead: TreeNodes occupy roughly double the memory footprint of normal Node objects, which is why untreeifying occurs if bin size drops below 6 during resizing.",
    expectedMinScore: 86,
    expectedMaxScore: 98,
    expectedClassification: "EXCELLENT",
    validator: (r) => r.score >= 86 && r.qualityClassification === "EXCELLENT" && r.technicalCorrectness >= 85,
  },
  // 13. HR GENERIC SUPERFICIAL ANSWER
  {
    id: 13,
    categoryName: "HR Generic Superficial Response",
    question: sampleBehavioralQuestion,
    answer: "Whenever there is a team disagreement, I always listen carefully to everyone. I am a perfectionist and work very hard to make sure our projects deliver on time without problems.",
    expectedMinScore: 45,
    expectedMaxScore: 68,
    expectedClassification: "PARTIALLY_CORRECT",
    validator: (r) => r.score >= 45 && r.score <= 68,
  },
  // 14. HR STRUCTURED STAR METHOD WITH METRICS
  {
    id: 14,
    categoryName: "HR Structured STAR Method with Quantifiable Impact",
    question: sampleBehavioralQuestion,
    answer: "In my previous engineering internship, our team faced a critical Situation: 3 days before release, our payment gateway service began throwing intermittent 504 timeouts under peak load. My Task was to identify the root cause and align backend and DevOps teams on an emergency mitigation. For my Action, I first instrumented OpenTelemetry tracing which isolated a connection pool leak in HikariCP. Second, I presented the telemetry data to the team, proposed increasing max pool size and fixing connection leaks, and led a rollout of the patch within 6 hours. As a Result, error rates dropped from 14% to 0.02%, enabling an on-time release and saving $40,000 in checkout abandonment.",
    expectedMinScore: 82,
    expectedMaxScore: 98,
    validator: (r) => r.score >= 82 && r.strengths.some((s: string) => s.includes("STAR")),
  },
  // 15. CODING / SYSTEM DESIGN DEEP DIVE
  {
    id: 15,
    categoryName: "System Design Deep Dive (Architecture, Consistency, Bottlenecks)",
    question: {
      id: "q_test_sysdesign_01",
      category: "system-design",
      company: "Google",
      jobRole: "Software Engineer",
      difficulty: "hard",
      tags: ["System Design", "Distributed Systems", "Caching", "Architecture", "Scalability", "NoSQL"],
      expectedAnswer: "Design a high-throughput URL shortener handling 100M writes/day. Address key generation (Base62 with KGS to prevent collisions), partitioned NoSQL storage (Cassandra/DynamoDB), multi-tier Redis caching with Bloom filters for read scalability, and eventual consistency tradeoffs.",
      text: "Design a distributed URL shortener service like TinyURL handling 100M new URLs per day. Discuss hash generation, data storage schema, caching, and scalability tradeoffs.",
      expectedConcepts: ["Base62 encoding", "KGS (Key Generation Service)", "Distributed Cache / Redis", "Read/Write ratio", "Eventual consistency", "Database sharding", "Bloom filter"],
    },
    answer: "First, let's analyze throughput: 100M URLs/day equals ~1,200 writes/sec and at a 100:1 read-to-write ratio, ~120,000 reads/sec. For storage, we need an optimal encoding: Base62 (a-z, A-Z, 0-9) using 7 characters yields 62^7 = 3.5 trillion unique keys. To prevent hash collision race conditions under distributed traffic, we use an asynchronous Key Generation Service (KGS) backed by ZooKeeper token ranges. Second, for data storage, we use Cassandra or DynamoDB partitioned by key hash for high write throughput and horizontal scaling. Third, for reads, we deploy a Redis distributed cache holding the top 20% hottest URLs (80/20 Pareto principle) with LRU eviction and a Bloom filter to reject non-existent URLs before querying the database. Scalability tradeoffs: we choose eventual consistency over strict serializability to guarantee 99.99% read uptime.",
    expectedMinScore: 85,
    expectedMaxScore: 98,
    validator: (r) => r.score >= 85 && r.qualityClassification === "EXCELLENT",
  },
];

console.log("================================================================================");
console.log("   MOCKMATE EVALUATION ENGINE — 15-CATEGORY VALIDATION SUITE");
console.log("================================================================================");

let passedCount = 0;
let failedCount = 0;

for (const tc of testCases) {
  const result = evaluationEngine.evaluateAnswer(tc.question, tc.answer, 120);
  const isValid = tc.validator(result);
  const scoreInRange = result.score >= tc.expectedMinScore && result.score <= tc.expectedMaxScore;
  const passed = isValid && scoreInRange;

  if (passed) {
    passedCount++;
    console.log(`✓ [PASS] Category ${tc.id.toString().padStart(2, "0")}: ${tc.categoryName}`);
    console.log(`         Score: ${result.score}/100 | Class: ${result.qualityClassification} | Rel: ${result.relevance}% | Tech: ${result.technicalCorrectness}%`);
  } else {
    failedCount++;
    console.error(`✗ [FAIL] Category ${tc.id.toString().padStart(2, "0")}: ${tc.categoryName}`);
    console.error(`         Score: ${result.score} (Expected ${tc.expectedMinScore}-${tc.expectedMaxScore})`);
    console.error(`         Class: ${result.qualityClassification} (Expected: ${tc.expectedClassification || "N/A"})`);
    console.error(`         Result details:`, JSON.stringify(result, null, 2));
  }
}

console.log("--------------------------------------------------------------------------------");
console.log(`Validation Results: ${passedCount}/15 Passed (${failedCount} Failed)`);
console.log("================================================================================");

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log("All 15 validation categories verified with 100% precision!");
  process.exit(0);
}
