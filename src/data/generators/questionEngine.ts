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
const ROLE_SKILL_TOPICS_MAP: Record<string, { topic: string; prompt: string; expected: string; tags: string[] }[]> = {
  // Java Developer
  java: [
    {
      topic: "OOP & Polymorphism",
      prompt: "Explain how polymorphism and dynamic method dispatch are implemented in the Java Virtual Machine (vtable / invokevirtual).",
      expected: "Explain vtable (virtual method table) in HotSpot JVM. Subclasses inherit parent vtables and overwrite entries for overridden methods. invokevirtual performs an offset lookup in O(1).",
      tags: ["Java", "OOP", "JVM", "Polymorphism"],
    },
    {
      topic: "Collections & Fail-Fast",
      prompt: "Explain how Java's ArrayList and LinkedList differ in memory layout, CPU cache locality, and asymptotic complexity for random access vs insertion.",
      expected: "ArrayList uses a contiguous backing array with high CPU cache locality and O(1) random access. LinkedList stores non-contiguous Node objects with high pointer overhead and cache misses.",
      tags: ["Java", "Collections", "Data Structures", "Memory"],
    },
    {
      topic: "Multithreading & Synchronization",
      prompt: "How does the synchronized keyword work under the hood in Java? Explain object headers (Mark Word), thin locks (biased/lightweight locking), and monitor inflation.",
      expected: "Every Java object has a Mark Word in its header. HotSpot uses biased locking, upgrades to lightweight CAS locking on light contention, and inflates to a heavyweight OS mutex monitor under heavy contention.",
      tags: ["Java", "Concurrency", "Multithreading", "JVM"],
    },
    {
      topic: "JDBC & Transaction Isolation",
      prompt: "How do you manage database connection pools (HikariCP) and prevent SQL injection using PreparedStatement in Java? Explain ACID transaction isolation levels.",
      expected: "PreparedStatement precompiles SQL templates with placeholders (?), preventing attacker string concatenation. HikariCP pools physical TCP connections to avoid handshake latency. Isolation levels prevent dirty and phantom reads.",
      tags: ["Java", "JDBC", "SQL", "Databases"],
    },
    {
      topic: "Exception Handling & Best Practices",
      prompt: "Contrast checked vs unchecked exceptions in Java. Why is catching Throwable or swallowed empty catch blocks considered dangerous in production services?",
      expected: "Checked exceptions enforce compile-time handling (Exception subclasses); unchecked (RuntimeException) indicate programming bugs. Swallowing exceptions hides root-cause failures and leaves resources unclosed.",
      tags: ["Java", "Exceptions", "Clean Code"],
    },
  ],

  // React Developer
  react: [
    {
      topic: "Component Lifecycle & Hooks",
      prompt: "Explain the rules of React Hooks. Why can hooks only be called at the top level, and how does React's internal fiber memoizedState linked list enforce this?",
      expected: "React stores hook state in a singly linked list on the Fiber node. Calling hooks inside conditions or loops mutates the call order, causing state pointers to misalign with previous render cycles.",
      tags: ["React", "Hooks", "Fiber", "Frontend"],
    },
    {
      topic: "State Management & Context",
      prompt: "When should you choose React Context vs an external state store (Zustand, Redux)? How do you prevent unnecessary re-renders in consumer trees using Context?",
      expected: "Context triggers re-renders on all consuming components when value changes. Split contexts into StateContext and DispatchContext, or use selector-based stores like Zustand that subscribe only to specific state slices.",
      tags: ["React", "State Management", "Performance"],
    },
    {
      topic: "Rendering & Fiber Reconciliation",
      prompt: "Walk through React Fiber's double buffering technique (current tree vs workInProgress tree) during asynchronous concurrent rendering.",
      expected: "React creates a workInProgress tree during the interruptible render phase. Once all side-effects and diffs are computed, it flips the root pointer to the workInProgress tree in a single atomic commit.",
      tags: ["React", "Fiber", "Virtual DOM", "Architecture"],
    },
    {
      topic: "Frontend Web Performance",
      prompt: "How do you diagnose and fix unnecessary re-renders in a complex React dashboard using the React DevTools Profiler and Chrome Performance panel?",
      expected: "Use React DevTools Profiler to record commit times and inspect 'Why did this render?'. Leverage memoization, dynamic imports (React.lazy), virtualization for lists, and state colocation.",
      tags: ["React", "Web Performance", "Optimization", "Profiling"],
    },
    {
      topic: "API Integration & Server Components",
      prompt: "How does React 19 Server Actions and Server Components (RSC) simplify data mutations and eliminate API boilerplate compared to classic useEffect data fetching?",
      expected: "RSC executes directly on the server with direct database access and zero client bundle cost. Server Actions handle POST form submissions seamlessly with progressive enhancement without manual fetch/loading state boilerplate.",
      tags: ["React", "Next.js", "Server Components", "API Integration"],
    },
  ],

  // Python Developer
  python: [
    {
      topic: "Data Structures & Memory",
      prompt: "Explain how Python lists, dicts, and sets are implemented in CPython. How does Python's open-addressing dictionary achieve O(1) average lookup?",
      expected: "Python lists are variable-length array pointers. Dictionaries use a dense array of keys/values and a sparse index table resolving collisions via perturbation open addressing. Time complexity is O(1) amortized.",
      tags: ["Python", "Data Structures", "CPython", "Memory"],
    },
    {
      topic: "Decorators & Metaprogramming",
      prompt: "How do Python descriptors (__get__, __set__) work? How do they power Python's property decorator and ORM field definitions in frameworks like Django?",
      expected: "Descriptors are objects with __get__, __set__, or __delete__ methods. Accessing an attribute on a class checks if it's a descriptor; if so, it invokes __get__ rather than normal __dict__ lookup.",
      tags: ["Python", "Decorators", "Metaprogramming", "OOP"],
    },
    {
      topic: "Concurrency & Asyncio",
      prompt: "Explain Python's asyncio event loop, coroutines (async/await), and tasks. When should you use asyncio vs multiprocessing vs threading?",
      expected: "asyncio uses single-threaded cooperative multitasking for I/O-bound concurrency. Multiprocessing spawns separate OS processes to bypass the GIL for CPU-bound parallelism. Threading works for simple I/O tasks.",
      tags: ["Python", "Asyncio", "Concurrency", "GIL"],
    },
    {
      topic: "Database Integration & ORMs",
      prompt: "Explain the N+1 query problem when using an ORM like SQLAlchemy or Django ORM. How do you resolve it using select_related vs prefetch_related?",
      expected: "N+1 happens when loading a list of records and executing a separate query for each foreign relation. select_related performs a SQL JOIN for single-valued relations. prefetch_related executes a batch IN query for many-to-many/reverse relations.",
      tags: ["Python", "SQL", "ORM", "Databases"],
    },
  ],

  // Data Analyst
  data_analyst: [
    {
      topic: "Advanced SQL & Aggregations",
      prompt: "Write a SQL query using window functions and Common Table Expressions (CTEs) to calculate rolling 7-day active user retention and identify churn risks.",
      expected: "Use CTEs for daily user activity. Use COUNT(DISTINCT user_id) OVER (ORDER BY date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) to compute the 7-day rolling active metric.",
      tags: ["Data Analyst", "SQL", "Window Functions", "Analytics"],
    },
    {
      topic: "Statistical Testing & p-values",
      prompt: "Explain the difference between Type I and Type II errors in hypothesis testing. How do you choose sample size to ensure statistical power in an A/B test?",
      expected: "Type I (alpha) is false positive; Type II (beta) is false negative. Power is 1 - beta (typically 80%). Sample size is calculated using baseline conversion rate, minimum detectable effect (MDE), and variance.",
      tags: ["Data Analyst", "Statistics", "Hypothesis Testing", "A/B Testing"],
    },
    {
      topic: "Data Cleaning & Wrangling",
      prompt: "How do you detect and handle outliers and missing data in Pandas? When would you use mean imputation vs median vs forward-fill vs dropping rows?",
      expected: "Detect outliers with IQR (Q3 - Q1) or Z-score. Use median for skewed distributions; forward-fill for time-series data; mean only for normal distributions; drop rows if missingness is completely random and < 3%.",
      tags: ["Data Analyst", "Pandas", "Data Cleaning", "Python"],
    },
    {
      topic: "Business Metrics & Cohort Analysis",
      prompt: "Walk me through how you would construct a monthly user cohort retention matrix to analyze product stickiness and lifetime value (LTV).",
      expected: "Group users into cohorts by signup month. For subsequent months, compute percentage of cohort who performed an active engagement event. Visualize as a heatmap tracking decay curves.",
      tags: ["Data Analyst", "Cohort Analysis", "Metrics", "Business Intelligence"],
    },
  ],

  // HR & Career
  hr: [
    {
      topic: "Self-Introduction & Elevator Pitch",
      prompt: "Walk me through your resume, key engineering transitions, and why you believe your skillset matches this specific company and role.",
      expected: "90-second structured narrative: academic background, technical focus, proudest project accomplishment with metrics, and why this company aligns with your career goals.",
      tags: ["HR", "Introduction", "Communication"],
    },
    {
      topic: "Strengths and Weaknesses",
      prompt: "What is your single greatest engineering strength, and what is one technical area where you received constructive critical feedback?",
      expected: "State strength backed by evidence. For weakness, share an authentic technical challenge and explain the deliberate learning systems used to improve.",
      tags: ["HR", "Self-Awareness", "Growth Mindset"],
    },
    {
      topic: "Teamwork & Conflict Resolution",
      prompt: "Describe an experience where a team member was not pulling their weight or missed deliverables on a deadline. How did you handle the situation?",
      expected: "Approach with empathy, private 1-on-1 check-in, understanding personal or technical blockers, redistributing tasks constructively, and delivering project goals.",
      tags: ["HR", "Teamwork", "Empathy", "Conflict Resolution"],
    },
    {
      topic: "Career Goals & Trajectory",
      prompt: "Where do you see yourself technically and professionally in the next 3 to 5 years, and how do you plan to achieve that growth?",
      expected: "Deepening architectural mastery, mentoring junior developers, driving high-impact initiatives, and contributing to open-source or tech culture.",
      tags: ["HR", "Career Goals", "Ambition"],
    },
  ],

  // Behavioral
  behavioral: [
    {
      topic: "STAR Scenario — Failure & Postmortem",
      prompt: "Tell me about a time you made a significant mistake or shipped a bug that broke production. What was your immediate response and how did you prevent recurrence?",
      expected: "STAR format: Situation (production outage), Task (stabilize system), Action (reverted code, communicated transparently, conducted blameless postmortem), Result (zero customer loss and automated integration test gate introduced).",
      tags: ["Behavioral", "STAR Method", "Failure", "Ownership"],
    },
    {
      topic: "STAR Scenario — Ambiguity & Initiative",
      prompt: "Describe a project where requirements were vague or constantly changing. How did you establish engineering clarity and deliver impact?",
      expected: "STAR format: Took initiative, created an RFC design doc, conducted stakeholder alignment meetings, broke the initiative into iterative releases, and delivered a high-impact MVP.",
      tags: ["Behavioral", "STAR Method", "Ambiguity", "Initiative"],
    },
    {
      topic: "STAR Scenario — Prioritization under Pressure",
      prompt: "Give an example of when you had multiple critical deadlines competing at the same time. How did you decide what to sacrifice and what to ship?",
      expected: "STAR format: Assessed business impact vs effort, communicated transparent trade-offs early to stakeholders, focused deeply on P0 items, and scheduled remaining work sequentially.",
      tags: ["Behavioral", "STAR Method", "Prioritization", "Time Management"],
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
    if (roleLower.includes("react") || roleLower.includes("frontend") || skillLower.includes("react") || skillLower.includes("javascript") || skillLower.includes("typescript")) {
      domainKey = "react";
    } else if (roleLower.includes("python") || roleLower.includes("data scientist") || roleLower.includes("machine learning") || skillLower.includes("python") || skillLower.includes("pytorch")) {
      domainKey = "python";
    } else if (roleLower.includes("analyst") || roleLower.includes("analytics") || skillLower.includes("sql") || skillLower.includes("pandas")) {
      domainKey = "data_analyst";
    } else if (type === "hr") {
      domainKey = "hr";
    } else if (type === "behavioral") {
      domainKey = "behavioral";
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

    // 2. Select authentic questions from domain-specific topics with randomized rotation (BUG-11)
    const shuffledDomain = [...domainList].sort(() => Math.random() - 0.5);
    const shuffledGeneral = [...generalPool].sort(() => Math.random() - 0.5);

    for (const item of shuffledDomain) {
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
