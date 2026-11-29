import { InterviewQuestion } from "@/types";
import { QUESTIONS_DATASET } from "../datasets/questions";

export interface ContextAwareQuestionOptions {
  company: string;
  jobRole: string;
  technicalSkill: string;
  interviewType: 'technical' | 'hr' | 'behavioral' | 'coding' | 'system-design';
  difficulty: 'easy' | 'medium' | 'hard';
  experienceLevel: string;
  count: number;
}

// Role-specific technical topics map required by Phase 4
const ROLE_SKILL_TOPICS_MAP: Record<string, { topic: string; prompt: string; expected: string; tags: string[]; difficulty: 'easy' | 'medium' | 'hard' }[]> = {
  // Java Developer
  java: [
    {
      topic: "OOP & Basic Syntax",
      prompt: "Explain the four core principles of Object-Oriented Programming (Encapsulation, Inheritance, Polymorphism, Abstraction) and how they are implemented in Java.",
      expected: "Define each principle: Encapsulation via private fields and getters/setters; Inheritance via extends; Polymorphism via method overriding/overloading; Abstraction via abstract classes and interfaces.",
      tags: ["Java", "OOP", "Basics"],
      difficulty: "easy",
    },
    {
      topic: "Collections & Memory Layout",
      prompt: "Explain how Java's ArrayList and LinkedList differ in memory layout, CPU cache locality, and asymptotic complexity for random access vs insertion.",
      expected: "ArrayList uses a contiguous backing array with high CPU cache locality and O(1) random access. LinkedList stores non-contiguous Node objects with high pointer overhead and cache misses.",
      tags: ["Java", "Collections", "Data Structures", "Memory"],
      difficulty: "medium",
    },
    {
      topic: "Multithreading & Synchronization",
      prompt: "How does the synchronized keyword work under the hood in Java? Explain object headers (Mark Word), thin locks (biased/lightweight locking), and monitor inflation.",
      expected: "Every Java object has a Mark Word in its header. HotSpot uses biased locking, upgrades to lightweight CAS locking on light contention, and inflates to a heavyweight OS mutex monitor under heavy contention.",
      tags: ["Java", "Concurrency", "Multithreading", "JVM"],
      difficulty: "hard",
    },
    {
      topic: "JDBC & Transaction Isolation",
      prompt: "How do you manage database connection pools (HikariCP) and prevent SQL injection using PreparedStatement in Java? Explain ACID transaction isolation levels.",
      expected: "PreparedStatement precompiles SQL templates with placeholders (?), preventing attacker string concatenation. HikariCP pools physical TCP connections to avoid handshake latency. Isolation levels prevent dirty and phantom reads.",
      tags: ["Java", "JDBC", "SQL", "Databases"],
      difficulty: "medium",
    },
    {
      topic: "JVM Internals & Dynamic Dispatch",
      prompt: "Explain how polymorphism and dynamic method dispatch are implemented in the Java Virtual Machine (vtable / invokevirtual).",
      expected: "Explain vtable (virtual method table) in HotSpot JVM. Subclasses inherit parent vtables and overwrite entries for overridden methods. invokevirtual performs an offset lookup in O(1).",
      tags: ["Java", "OOP", "JVM", "Polymorphism"],
      difficulty: "hard",
    },
  ],

  // React / Frontend Developer
  react: [
    {
      topic: "State, Props & JSX",
      prompt: "What is the difference between state and props in React? How does one-way data flow prevent state mutation bugs in user interfaces?",
      expected: "Props are read-only inputs passed from parent to child; state is local, mutable memory managed within the component. One-way data flow guarantees that state changes have a single clear origin.",
      tags: ["React", "State", "Props", "Frontend"],
      difficulty: "easy",
    },
    {
      topic: "Component Lifecycle & Hooks",
      prompt: "Explain the rules of React Hooks. Why can hooks only be called at the top level, and how does React's internal fiber memoizedState linked list enforce this?",
      expected: "React stores hook state in a singly linked list on the Fiber node. Calling hooks inside conditions or loops mutates the call order, causing state pointers to misalign with previous render cycles.",
      tags: ["React", "Hooks", "Fiber", "Frontend"],
      difficulty: "medium",
    },
    {
      topic: "Rendering & Fiber Reconciliation",
      prompt: "Walk through React Fiber's double buffering technique (current tree vs workInProgress tree) during asynchronous concurrent rendering.",
      expected: "React creates a workInProgress tree during the interruptible render phase. Once all side-effects and diffs are computed, it flips the root pointer to the workInProgress tree in a single atomic commit.",
      tags: ["React", "Fiber", "Virtual DOM", "Architecture"],
      difficulty: "hard",
    },
    {
      topic: "Frontend Web Performance",
      prompt: "How do you diagnose and fix unnecessary re-renders in a complex React dashboard using the React DevTools Profiler and Chrome Performance panel?",
      expected: "Use React DevTools Profiler to record commit times and inspect 'Why did this render?'. Leverage memoization, dynamic imports (React.lazy), virtualization for lists, and state colocation.",
      tags: ["React", "Web Performance", "Optimization", "Profiling"],
      difficulty: "medium",
    },
    {
      topic: "API Integration & Server Components",
      prompt: "How do React 19 Server Actions and Server Components (RSC) simplify data mutations and eliminate API boilerplate compared to classic useEffect data fetching?",
      expected: "RSC executes directly on the server with direct database access and zero client bundle cost. Server Actions handle POST form submissions seamlessly with progressive enhancement without manual fetch/loading state boilerplate.",
      tags: ["React", "Next.js", "Server Components", "API Integration"],
      difficulty: "hard",
    },
  ],

  // Python Developer
  python: [
    {
      topic: "Core Python & Data Types",
      prompt: "Explain the differences between mutable types (list, dict, set) and immutable types (tuple, str, int) in Python. How does passing arguments by object reference work?",
      expected: "Immutable types cannot be changed in place; modifications create new objects. Python passes arguments by assignment (object reference): modifying a mutable object affects the caller, whereas reassigning a variable does not.",
      tags: ["Python", "Basics", "Data Types"],
      difficulty: "easy",
    },
    {
      topic: "Data Structures & Memory",
      prompt: "Explain how Python lists, dicts, and sets are implemented in CPython. How does Python's open-addressing dictionary achieve O(1) average lookup?",
      expected: "Python lists are variable-length array pointers. Dictionaries use a dense array of keys/values and a sparse index table resolving collisions via perturbation open addressing. Time complexity is O(1) amortized.",
      tags: ["Python", "Data Structures", "CPython", "Memory"],
      difficulty: "medium",
    },
    {
      topic: "Concurrency & Asyncio",
      prompt: "Explain Python's asyncio event loop, coroutines (async/await), and tasks. When should you use asyncio vs multiprocessing vs threading?",
      expected: "asyncio uses single-threaded cooperative multitasking for I/O-bound concurrency. Multiprocessing spawns separate OS processes to bypass the GIL for CPU-bound parallelism. Threading works for simple I/O tasks.",
      tags: ["Python", "Asyncio", "Concurrency", "GIL"],
      difficulty: "medium",
    },
    {
      topic: "Decorators & Metaprogramming",
      prompt: "How do Python descriptors (__get__, __set__) work? How do they power Python's property decorator and ORM field definitions in frameworks like Django?",
      expected: "Descriptors are objects with __get__, __set__, or __delete__ methods. Accessing an attribute on a class checks if it's a descriptor; if so, it invokes __get__ rather than normal __dict__ lookup.",
      tags: ["Python", "Decorators", "Metaprogramming", "OOP"],
      difficulty: "hard",
    },
    {
      topic: "Database Integration & ORMs",
      prompt: "Explain the N+1 query problem when using an ORM like SQLAlchemy or Django ORM. How do you resolve it using select_related vs prefetch_related?",
      expected: "N+1 happens when loading a list of records and executing a separate query for each foreign relation. select_related performs a SQL JOIN for single-valued relations. prefetch_related executes a batch IN query for many-to-many/reverse relations.",
      tags: ["Python", "SQL", "ORM", "Databases"],
      difficulty: "medium",
    },
  ],

  // Full Stack Developer
  fullstack: [
    {
      topic: "Client-Server Architecture & REST",
      prompt: "Describe the anatomy of an HTTP request and response. What are the key differences between GET, POST, PUT, and DELETE methods, and what are idempotent operations?",
      expected: "Explain HTTP headers, status codes (2xx, 4xx, 5xx), and body. GET, PUT, and DELETE are idempotent (repeated calls produce same side-effects); POST is non-idempotent.",
      tags: ["Full Stack", "HTTP", "REST", "API"],
      difficulty: "easy",
    },
    {
      topic: "Authentication & Security (JWT vs Sessions)",
      prompt: "Compare JWT (JSON Web Tokens) with server-side session cookies for authentication. How do you mitigate XSS and CSRF attacks in a modern full-stack web application?",
      expected: "Sessions store state on server with HttpOnly, SameSite cookies. JWT is stateless but cannot be easily revoked without blacklists. Prevent XSS via input sanitization and CSP; prevent CSRF via SameSite cookies or anti-CSRF tokens.",
      tags: ["Full Stack", "Authentication", "Security", "JWT"],
      difficulty: "medium",
    },
    {
      topic: "Database Indexing & Query Optimization",
      prompt: "How do B-Tree and Hash indexes work in relational databases (PostgreSQL/MySQL)? Explain Composite Indexes and the leftmost prefix rule.",
      expected: "B-Tree maintains sorted balanced tree supporting range queries and equality in O(log N). Hash index supports only exact equality in O(1). Composite indexes require queries to match columns from left to right to use the index.",
      tags: ["Full Stack", "SQL", "Indexing", "Databases"],
      difficulty: "medium",
    },
    {
      topic: "Microservices & Distributed Transactions",
      prompt: "In a microservices architecture, how do you handle distributed transactions across services without two-phase commit (2PC)? Explain the Saga Pattern.",
      expected: "The Saga pattern coordinates transactions through either Choreography (event-driven) or Orchestration (central coordinator). Each service executes local transactions and publishes events; failures trigger compensating transactions.",
      tags: ["Full Stack", "Microservices", "System Design", "Distributed Systems"],
      difficulty: "hard",
    },
    {
      topic: "Real-Time Communication & WebSockets",
      prompt: "When would you choose WebSockets vs Server-Sent Events (SSE) vs Long Polling? How do you scale WebSocket connections horizontally across multiple server instances?",
      expected: "SSE is unidirectional server-to-client over HTTP. WebSockets provide full-duplex bi-directional TCP communication. Scaling across multiple servers requires a pub/sub message broker (Redis Pub/Sub or Kafka) to route messages across instances.",
      tags: ["Full Stack", "WebSockets", "Real-Time", "Networking"],
      difficulty: "hard",
    },
  ],

  // Software Engineer / Systems / DSA
  software_engineer: [
    {
      topic: "Big-O Notation & Complexity Analysis",
      prompt: "Explain Big-O, Big-Omega, and Big-Theta notation. Analyze the time and space complexity of Merge Sort vs Quick Sort in best, average, and worst cases.",
      expected: "Big-O is upper bound, Big-Omega lower bound, Big-Theta tight bound. Merge Sort is always O(N log N) with O(N) auxiliary space. Quick Sort is O(N log N) average, O(N^2) worst case if pivots are chosen poorly, with O(log N) stack space.",
      tags: ["Software Engineer", "Algorithms", "Big-O", "Data Structures"],
      difficulty: "easy",
    },
    {
      topic: "System Design & Distributed Caching",
      prompt: "How do you design a distributed cache like Redis or Memcached? Explain Cache-Aside, Write-Through, Write-Behind strategies and how to prevent cache stampedes.",
      expected: "Cache-Aside loads from DB on miss; Write-Through updates cache and DB synchronously; Write-Behind updates cache immediately and queues async DB writes. Prevent cache stampede with mutex locks, probabilistic early expiration (XFetch), or background refresh.",
      tags: ["Software Engineer", "System Design", "Caching", "Redis"],
      difficulty: "medium",
    },
    {
      topic: "Distributed Systems & CAP Theorem",
      prompt: "Explain the CAP theorem and PACELC extension. Why can a distributed database never guarantee both 100% Consistency and 100% Availability in the presence of network partitions?",
      expected: "Under network partition (P), a system must choose between returning an error/waiting (Consistency) or serving stale data (Availability). PACELC extends this to normal operations: if no partition, choose between Latency (L) and Consistency (C).",
      tags: ["Software Engineer", "Distributed Systems", "CAP Theorem", "Architecture"],
      difficulty: "hard",
    },
    {
      topic: "Concurrency & Deadlock Prevention",
      prompt: "What are the four necessary Coffman conditions for a deadlock to occur in an operating system or concurrent program? How can you design software to prevent them?",
      expected: "1. Mutual Exclusion, 2. Hold and Wait, 3. No Preemption, 4. Circular Wait. Prevent deadlocks by imposing a strict global lock acquisition hierarchy (eliminates circular wait) or using timeouts/tryLock.",
      tags: ["Software Engineer", "Concurrency", "Operating Systems", "Deadlocks"],
      difficulty: "medium",
    },
    {
      topic: "Consistent Hashing & Partitioning",
      prompt: "Explain Consistent Hashing and virtual nodes. How does consistent hashing allow distributed storage systems to scale without rehashing all keys when nodes join or leave?",
      expected: "Consistent hashing maps nodes and keys to a 360-degree hash ring. Adding or removing a node only migrates keys from its immediate neighbor (K/N keys rehashed instead of all keys). Virtual nodes ensure even distribution across heterogeneous physical servers.",
      tags: ["Software Engineer", "Distributed Systems", "System Design", "Consistent Hashing"],
      difficulty: "hard",
    },
  ],

  // Data Analyst
  data_analyst: [
    {
      topic: "SQL Fundamentals & Joins",
      prompt: "Explain the differences between INNER JOIN, LEFT JOIN, RIGHT JOIN, and FULL OUTER JOIN in SQL with concrete examples of when rows are retained or excluded.",
      expected: "INNER JOIN returns only matching rows. LEFT JOIN returns all rows from left table and matched from right. RIGHT JOIN returns all from right. FULL OUTER returns all rows from both tables, filling unmatched columns with NULL.",
      tags: ["Data Analyst", "SQL", "Joins", "Databases"],
      difficulty: "easy",
    },
    {
      topic: "Advanced SQL & Aggregations",
      prompt: "Write a SQL query using window functions and Common Table Expressions (CTEs) to calculate rolling 7-day active user retention and identify churn risks.",
      expected: "Use CTEs for daily user activity. Use COUNT(DISTINCT user_id) OVER (ORDER BY date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) to compute the 7-day rolling active metric.",
      tags: ["Data Analyst", "SQL", "Window Functions", "Analytics"],
      difficulty: "medium",
    },
    {
      topic: "Statistical Testing & p-values",
      prompt: "Explain the difference between Type I and Type II errors in hypothesis testing. How do you choose sample size to ensure statistical power in an A/B test?",
      expected: "Type I (alpha) is false positive; Type II (beta) is false negative. Power is 1 - beta (typically 80%). Sample size is calculated using baseline conversion rate, minimum detectable effect (MDE), and variance.",
      tags: ["Data Analyst", "Statistics", "Hypothesis Testing", "A/B Testing"],
      difficulty: "hard",
    },
    {
      topic: "Data Cleaning & Wrangling",
      prompt: "How do you detect and handle outliers and missing data in Pandas? When would you use mean imputation vs median vs forward-fill vs dropping rows?",
      expected: "Detect outliers with IQR (Q3 - Q1) or Z-score. Use median for skewed distributions; forward-fill for time-series data; mean only for normal distributions; drop rows if missingness is completely random and < 3%.",
      tags: ["Data Analyst", "Pandas", "Data Cleaning", "Python"],
      difficulty: "medium",
    },
    {
      topic: "Business Metrics & Cohort Analysis",
      prompt: "Walk me through how you would construct a monthly user cohort retention matrix to analyze product stickiness and lifetime value (LTV).",
      expected: "Group users into cohorts by signup month. For subsequent months, compute percentage of cohort who performed an active engagement event. Visualize as a heatmap tracking decay curves.",
      tags: ["Data Analyst", "Cohort Analysis", "Metrics", "Business Intelligence"],
      difficulty: "hard",
    },
  ],

  // HR & Career
  hr: [
    {
      topic: "Self-Introduction & Elevator Pitch",
      prompt: "Walk me through your resume, key engineering transitions, and why you believe your skillset matches this specific company and role.",
      expected: "90-second structured narrative: academic background, technical focus, proudest project accomplishment with metrics, and why this company aligns with your career goals.",
      tags: ["HR", "Introduction", "Communication"],
      difficulty: "easy",
    },
    {
      topic: "Strengths and Weaknesses",
      prompt: "What is your single greatest engineering strength, and what is one technical area where you received constructive critical feedback?",
      expected: "State strength backed by evidence. For weakness, share an authentic technical challenge and explain the deliberate learning systems used to improve.",
      tags: ["HR", "Self-Awareness", "Growth Mindset"],
      difficulty: "medium",
    },
    {
      topic: "Teamwork & Conflict Resolution",
      prompt: "Describe an experience where a team member was not pulling their weight or missed deliverables on a deadline. How did you handle the situation?",
      expected: "Approach with empathy, private 1-on-1 check-in, understanding personal or technical blockers, redistributing tasks constructively, and delivering project goals.",
      tags: ["HR", "Teamwork", "Empathy", "Conflict Resolution"],
      difficulty: "medium",
    },
    {
      topic: "Career Goals & Trajectory",
      prompt: "Where do you see yourself technically and professionally in the next 3 to 5 years, and how do you plan to achieve that growth?",
      expected: "Deepening architectural mastery, mentoring junior developers, driving high-impact initiatives, and contributing to open-source or tech culture.",
      tags: ["HR", "Career Goals", "Ambition"],
      difficulty: "medium",
    },
  ],

  // Behavioral
  behavioral: [
    {
      topic: "STAR Scenario — Failure & Postmortem",
      prompt: "Tell me about a time you made a significant mistake or shipped a bug that broke production. What was your immediate response and how did you prevent recurrence?",
      expected: "STAR format: Situation (production outage), Task (stabilize system), Action (reverted code, communicated transparently, conducted blameless postmortem), Result (zero customer loss and automated integration test gate introduced).",
      tags: ["Behavioral", "STAR Method", "Failure", "Ownership"],
      difficulty: "medium",
    },
    {
      topic: "STAR Scenario — Ambiguity & Initiative",
      prompt: "Describe a project where requirements were vague or constantly changing. How did you establish engineering clarity and deliver impact?",
      expected: "STAR format: Took initiative, created an RFC design doc, conducted stakeholder alignment meetings, broke the initiative into iterative releases, and delivered a high-impact MVP.",
      tags: ["Behavioral", "STAR Method", "Ambiguity", "Initiative"],
      difficulty: "hard",
    },
    {
      topic: "STAR Scenario — Prioritization under Pressure",
      prompt: "Give an example of when you had multiple critical deadlines competing at the same time. How did you decide what to sacrifice and what to ship?",
      expected: "STAR format: Assessed business impact vs effort, communicated transparent trade-offs early to stakeholders, focused deeply on P0 items, and scheduled remaining work sequentially.",
      tags: ["Behavioral", "STAR Method", "Prioritization", "Time Management"],
      difficulty: "medium",
    },
  ],
};

export const questionEngine = {
  /**
   * Generates tailored, context-aware interview questions based on all inputs
   */
  generateContextualQuestions(options: ContextAwareQuestionOptions): InterviewQuestion[] {
    const roleLower = options.jobRole.toLowerCase();
    const skillLower = options.technicalSkill.toLowerCase();
    const type = options.interviewType;

    // 1. Identify domain track
    let domainKey = "java";
    if (type === "hr") {
      domainKey = "hr";
    } else if (type === "behavioral") {
      domainKey = "behavioral";
    } else if (roleLower.includes("full stack") || roleLower.includes("fullstack") || skillLower.includes("fullstack") || skillLower.includes("node") || skillLower.includes("web development")) {
      domainKey = "fullstack";
    } else if (roleLower.includes("react") || roleLower.includes("frontend") || skillLower.includes("react") || skillLower.includes("javascript") || skillLower.includes("typescript")) {
      domainKey = "react";
    } else if (roleLower.includes("python") || roleLower.includes("data scientist") || roleLower.includes("machine learning") || skillLower.includes("python") || skillLower.includes("pytorch")) {
      domainKey = "python";
    } else if (roleLower.includes("analyst") || roleLower.includes("analytics") || skillLower.includes("sql") || skillLower.includes("pandas")) {
      domainKey = "data_analyst";
    } else if (roleLower.includes("software engineer") || roleLower.includes("sde") || skillLower.includes("system design") || skillLower.includes("dsa") || skillLower.includes("algorithms") || skillLower.includes("distributed")) {
      domainKey = "software_engineer";
    } else if (roleLower.includes("java") || skillLower.includes("java") || skillLower.includes("spring")) {
      domainKey = "java";
    }

    const domainList = ROLE_SKILL_TOPICS_MAP[domainKey] || ROLE_SKILL_TOPICS_MAP.java;
    const generalPool = QUESTIONS_DATASET.filter((q) => {
      if (type === "hr" || type === "behavioral") return q.category === type;
      if (type === "coding") return q.category === "coding";
      if (type === "system-design") return q.category === "system-design";
      return q.category === "technical" || q.category === "coding" || q.category === "system-design";
    });

    const results: InterviewQuestion[] = [];
    const usedTexts = new Set<string>();

    // 2. Select authentic questions from domain-specific topics, prioritizing exact difficulty match
    const difficultyMatched = domainList.filter((item) => item.difficulty === options.difficulty);
    const otherDifficulty = domainList.filter((item) => item.difficulty !== options.difficulty);
    const orderedDomain = [
      ...difficultyMatched.sort(() => Math.random() - 0.5),
      ...otherDifficulty.sort(() => Math.random() - 0.5),
    ];
    const shuffledGeneral = [...generalPool].sort(() => Math.random() - 0.5);

    for (const item of orderedDomain) {
      if (results.length >= options.count) break;
      if (!usedTexts.has(item.prompt)) {
        usedTexts.add(item.prompt);
        results.push({
          id: `q_ctx_${Date.now()}_${results.length}`,
          text: item.prompt,
          category: type,
          company: options.company,
          jobRole: options.jobRole,
          expectedAnswer: item.expected,
          difficulty: options.difficulty,
          tags: [...item.tags, options.company, options.difficulty],
          timeEstimate: options.difficulty === "hard" ? 240 : options.difficulty === "medium" ? 180 : 120,
          source: 'seeded',
        });
      }
    }

    // 3. Fill remaining count from curated general pool with variation
    for (const q of shuffledGeneral) {
      if (results.length >= options.count) break;
      if (!usedTexts.has(q.text)) {
        usedTexts.add(q.text);
        results.push({
          ...q,
          id: `q_ctx_${Date.now()}_${results.length}`,
          company: options.company,
          jobRole: options.jobRole,
          difficulty: options.difficulty,
        });
      }
    }

    return results;
  },
};
