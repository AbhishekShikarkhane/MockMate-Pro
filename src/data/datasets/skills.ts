export interface SkillDefinition {
  name: string;
  category: 'Languages' | 'Frameworks' | 'Databases' | 'Cloud & DevOps' | 'Core CS' | 'Data & AI' | 'Behavioral';
  description: string;
  typicalRoles: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export const SKILLS_DATASET: SkillDefinition[] = [
  // 1. Languages
  { name: "Java", category: "Languages", description: "Object-oriented language with JVM memory model, multithreading, and collections framework.", typicalRoles: ["Backend Engineer", "Enterprise Developer", "SDE-1"], difficulty: "Intermediate" },
  { name: "Python", category: "Languages", description: "Dynamic language with rich ecosystems for backend APIs, data science, and AI/ML.", typicalRoles: ["Data Scientist", "Backend Developer", "ML Engineer"], difficulty: "Intermediate" },
  { name: "JavaScript", category: "Languages", description: "Core web scripting language with event-driven single-threaded asynchronous runtime.", typicalRoles: ["Frontend Engineer", "Full Stack Developer"], difficulty: "Intermediate" },
  { name: "TypeScript", category: "Languages", description: "Statically typed superset of JavaScript providing compile-time type safety and contracts.", typicalRoles: ["Frontend Engineer", "Full Stack Developer"], difficulty: "Intermediate" },
  { name: "Go", category: "Languages", description: "Concurrent, statically typed compiled language designed for high-throughput cloud microservices.", typicalRoles: ["Backend Engineer", "Cloud Infrastructure Engineer"], difficulty: "Intermediate" },
  { name: "C++", category: "Languages", description: "High-performance language with manual memory management, RAII, templates, and low latency.", typicalRoles: ["Systems Software Engineer", "Game Developer", "GPU Engineer"], difficulty: "Advanced" },
  { name: "SQL", category: "Languages", description: "Declarative language for querying, indexing, and manipulating relational databases.", typicalRoles: ["Data Analyst", "Backend Engineer", "Database Administrator"], difficulty: "Intermediate" },
  { name: "Rust", category: "Languages", description: "Memory-safe systems programming language without garbage collection using borrow checker.", typicalRoles: ["Systems Engineer", "Security Engineer", "WebAssembly Dev"], difficulty: "Advanced" },
  { name: "Kotlin", category: "Languages", description: "Modern concise language on the JVM and official language for Android development.", typicalRoles: ["Android Mobile Developer", "Backend Engineer"], difficulty: "Intermediate" },
  { name: "C#", category: "Languages", description: "Versatile object-oriented language on the .NET platform for enterprise services and games.", typicalRoles: ["Enterprise Developer", "Backend Engineer"], difficulty: "Intermediate" },

  // 2. Frameworks & Libraries
  { name: "React", category: "Frameworks", description: "Component-based declarative UI library with virtual DOM reconciliation and hooks.", typicalRoles: ["Frontend Engineer", "Full Stack Developer"], difficulty: "Intermediate" },
  { name: "Next.js", category: "Frameworks", description: "React production framework supporting Server Components, SSR, ISR, and API routing.", typicalRoles: ["Frontend Engineer", "Full Stack Developer"], difficulty: "Intermediate" },
  { name: "Node.js", category: "Frameworks", description: "V8-powered asynchronous non-blocking JavaScript runtime for scalable backend servers.", typicalRoles: ["Backend Engineer", "Full Stack Developer"], difficulty: "Intermediate" },
  { name: "Spring Boot", category: "Frameworks", description: "Enterprise Java framework featuring dependency injection, auto-configuration, and REST APIs.", typicalRoles: ["Backend Engineer", "Enterprise Developer"], difficulty: "Advanced" },
  { name: "Express.js", category: "Frameworks", description: "Minimalist and flexible web framework for building fast Node.js microservices.", typicalRoles: ["Full Stack Developer", "Backend Engineer"], difficulty: "Beginner" },
  { name: "FastAPI", category: "Frameworks", description: "Modern, high-performance Python web framework built on Starlette and Pydantic.", typicalRoles: ["Backend Developer", "ML Engineer"], difficulty: "Intermediate" },
  { name: "Django", category: "Frameworks", description: "Batteries-included Python web framework featuring robust ORM, admin panel, and security.", typicalRoles: ["Backend Developer", "Full Stack Developer"], difficulty: "Intermediate" },
  { name: "PyTorch", category: "Frameworks", description: "Tensors and dynamic computational graphs for deep learning research and deployment.", typicalRoles: ["Machine Learning Engineer", "AI Researcher"], difficulty: "Advanced" },
  { name: "TensorFlow", category: "Frameworks", description: "Comprehensive open-source platform for end-to-end machine learning workflows.", typicalRoles: ["ML Engineer", "Data Scientist"], difficulty: "Advanced" },
  { name: "Tailwind CSS", category: "Frameworks", description: "Utility-first CSS framework for rapidly styling responsive user interfaces.", typicalRoles: ["Frontend Engineer", "UI Developer"], difficulty: "Beginner" },
  { name: "Redux & State Management", category: "Frameworks", description: "Predictable state container with unidirectional data flow for complex client apps.", typicalRoles: ["Frontend Engineer"], difficulty: "Intermediate" },
  { name: "GraphQL", category: "Frameworks", description: "Query language for APIs enabling clients to request exactly the data fields needed.", typicalRoles: ["Full Stack Developer", "Backend Engineer"], difficulty: "Intermediate" },

  // 3. Databases & Storage
  { name: "PostgreSQL", category: "Databases", description: "Advanced open-source relational database with ACID compliance, JSONB, and indexing.", typicalRoles: ["Backend Engineer", "Data Architect"], difficulty: "Intermediate" },
  { name: "MySQL", category: "Databases", description: "Widely adopted relational database with InnoDB storage engine and replication.", typicalRoles: ["Backend Developer", "Full Stack Developer"], difficulty: "Intermediate" },
  { name: "MongoDB", category: "Databases", description: "Flexible document-oriented database with horizontal sharding and JSON-like schemas.", typicalRoles: ["Backend Developer", "Full Stack Developer"], difficulty: "Intermediate" },
  { name: "Redis", category: "Databases", description: "In-memory key-value data store used for sub-millisecond caching, rate-limiting, and queues.", typicalRoles: ["Backend Engineer", "Systems Architect"], difficulty: "Intermediate" },
  { name: "Apache Kafka", category: "Databases", description: "Distributed event streaming platform for real-time high-throughput message publishing.", typicalRoles: ["Data Platform Engineer", "Backend Engineer"], difficulty: "Advanced" },
  { name: "Cassandra", category: "Databases", description: "Highly scalable, distributed wide-column NoSQL database with masterless peer-to-peer ring.", typicalRoles: ["Big Data Engineer", "Distributed Systems Engineer"], difficulty: "Advanced" },
  { name: "Elasticsearch", category: "Databases", description: "Distributed RESTful search and analytics engine built on Apache Lucene.", typicalRoles: ["Search Engineer", "DevOps Engineer"], difficulty: "Intermediate" },
  { name: "DynamoDB", category: "Databases", description: "AWS managed serverless key-value and document database with single-digit millisecond latency.", typicalRoles: ["Cloud Developer", "Backend Engineer"], difficulty: "Intermediate" },

  // 4. Cloud & DevOps
  { name: "Docker & Containerization", category: "Cloud & DevOps", description: "Packaging applications and dependencies into standardized lightweight containers.", typicalRoles: ["DevOps Engineer", "Backend Developer"], difficulty: "Intermediate" },
  { name: "Kubernetes (K8s)", category: "Cloud & DevOps", description: "Open-source container orchestration engine for automated scaling, deployments, and healing.", typicalRoles: ["Site Reliability Engineer", "Cloud Architect"], difficulty: "Advanced" },
  { name: "AWS (Amazon Web Services)", category: "Cloud & DevOps", description: "Comprehensive cloud ecosystem (EC2, S3, Lambda, VPC, IAM, RDS, CloudFront).", typicalRoles: ["Cloud Engineer", "Solutions Architect"], difficulty: "Intermediate" },
  { name: "Google Cloud Platform (GCP)", category: "Cloud & DevOps", description: "Cloud suite specialized in big data analytics (BigQuery), Kubernetes (GKE), and AI.", typicalRoles: ["Data Engineer", "Cloud Developer"], difficulty: "Intermediate" },
  { name: "Microsoft Azure", category: "Cloud & DevOps", description: "Enterprise cloud services suite tightly integrated with Active Directory and .NET.", typicalRoles: ["Enterprise Cloud Engineer", "SRE"], difficulty: "Intermediate" },
  { name: "CI/CD & GitHub Actions", category: "Cloud & DevOps", description: "Automating building, testing, linting, security scanning, and deployment pipelines.", typicalRoles: ["DevOps Engineer", "Software Engineer"], difficulty: "Intermediate" },
  { name: "Terraform & IaC", category: "Cloud & DevOps", description: "Declarative Infrastructure as Code (IaC) tool for provisioning multi-cloud resources.", typicalRoles: ["Cloud Engineer", "DevOps Engineer"], difficulty: "Advanced" },
  { name: "Linux Systems & Shell Scripting", category: "Cloud & DevOps", description: "Operating system internals, process management, bash scripting, and permissions.", typicalRoles: ["Site Reliability Engineer", "Backend Developer"], difficulty: "Intermediate" },
  { name: "Prometheus & Grafana", category: "Cloud & DevOps", description: "Time-series metrics monitoring and dashboarding platform for distributed microservices.", typicalRoles: ["Site Reliability Engineer"], difficulty: "Intermediate" },

  // 5. Core CS & Architecture
  { name: "Data Structures & Algorithms", category: "Core CS", description: "Foundational arrays, linked lists, trees, graphs, heaps, dynamic programming, and complexity.", typicalRoles: ["Software Development Engineer", "Algorithm Engineer"], difficulty: "Advanced" },
  { name: "High-Level System Design", category: "Core CS", description: "Architecting distributed services, CDNs, load balancers, caching tiers, and datastores.", typicalRoles: ["Senior SDE", "Systems Architect"], difficulty: "Advanced" },
  { name: "Low-Level Object Oriented Design", category: "Core CS", description: "Designing modular, extensible class hierarchies applying SOLID principles and Design Patterns.", typicalRoles: ["Software Engineer", "Backend Developer"], difficulty: "Intermediate" },
  { name: "Distributed Systems & Raft", category: "Core CS", description: "Consensus protocols, CAP theorem, partition tolerance, and distributed transactions.", typicalRoles: ["Distributed Systems Engineer", "Backend Engineer"], difficulty: "Advanced" },
  { name: "Concurrency & Multithreading", category: "Core CS", description: "Threads, race conditions, deadlocks, semaphores, mutexes, and non-blocking I/O.", typicalRoles: ["Backend Engineer", "Systems Engineer"], difficulty: "Advanced" },
  { name: "Computer Networks & Protocols", category: "Core CS", description: "TCP/IP, UDP, HTTP/2, HTTP/3, WebSockets, DNS, and TLS handshake mechanics.", typicalRoles: ["Network Engineer", "Backend Developer"], difficulty: "Intermediate" },
  { name: "Operating Systems Internals", category: "Core CS", description: "Virtual memory, paging, CPU scheduling, context switching, and kernel syscalls.", typicalRoles: ["Systems Software Engineer", "Core Platform Dev"], difficulty: "Advanced" },
  { name: "Database Internals & Indexing", category: "Core CS", description: "B-Trees, LSM trees, Write-Ahead Logging (WAL), transaction isolation, and query plans.", typicalRoles: ["Database Engineer", "Backend Engineer"], difficulty: "Advanced" },

  // 6. Data Science & AI
  { name: "Machine Learning Foundations", category: "Data & AI", description: "Supervised and unsupervised models, gradient descent, overfitting, and regularization.", typicalRoles: ["Data Scientist", "ML Engineer"], difficulty: "Intermediate" },
  { name: "Deep Learning & Neural Networks", category: "Data & AI", description: "CNNs, RNNs, Transformers, backpropagation, attention mechanisms, and activation functions.", typicalRoles: ["AI Researcher", "Computer Vision Engineer"], difficulty: "Advanced" },
  { name: "Natural Language Processing (NLP)", category: "Data & AI", description: "Tokenization, embeddings, vector stores, fine-tuning LLMs, and prompt engineering.", typicalRoles: ["NLP Engineer", "GenAI Developer"], difficulty: "Advanced" },
  { name: "Computer Vision", category: "Data & AI", description: "Image classification, object detection (YOLO), segmentation, and OpenCV processing.", typicalRoles: ["Computer Vision Engineer", "Robotics Dev"], difficulty: "Advanced" },
  { name: "Statistics & Hypothesis Testing", category: "Data & AI", description: "Normal distributions, p-values, confidence intervals, A/B testing, and Bayesian probability.", typicalRoles: ["Data Analyst", "Data Scientist"], difficulty: "Intermediate" },
  { name: "Pandas & Data Wrangling", category: "Data & AI", description: "Data manipulation, merging, aggregations, missing values handling, and vectorized ops.", typicalRoles: ["Data Analyst", "Data Engineer"], difficulty: "Intermediate" },
  { name: "Data Visualization & Dashboards", category: "Data & AI", description: "Translating data insights into actionable executive charts using Matplotlib, Seaborn, Tableau.", typicalRoles: ["Data Analyst", "BI Developer"], difficulty: "Beginner" },
  { name: "ETL & Data Pipeline Engineering", category: "Data & AI", description: "Building data pipelines with Apache Spark, Airflow, and BigQuery / Snowflake.", typicalRoles: ["Data Engineer", "Analytics Engineer"], difficulty: "Advanced" },

  // 7. Behavioral & Professional
  { name: "STAR Method Storytelling", category: "Behavioral", description: "Structuring interview answers using Situation, Task, Action, and Result to convey impact.", typicalRoles: ["All Candidates", "Tech Lead"], difficulty: "Intermediate" },
  { name: "Conflict Resolution & Disagreement", category: "Behavioral", description: "De-escalating technical disagreements, using data to decide, and disagreeing & committing.", typicalRoles: ["All Candidates", "Senior SDE"], difficulty: "Intermediate" },
  { name: "Ownership & Taking Initiative", category: "Behavioral", description: "Driving ambiguous projects to completion, fixing unassigned blockers, and long-term thinking.", typicalRoles: ["All Candidates"], difficulty: "Intermediate" },
  { name: "Failure Analysis & Postmortems", category: "Behavioral", description: "Conducting blameless postmortems, identifying root causes, and implementing preventative guardrails.", typicalRoles: ["All Candidates", "SRE"], difficulty: "Intermediate" },
  { name: "Tradeoff Communication", category: "Behavioral", description: "Explaining speed vs perfection, technical debt tradeoffs, and communicating with stakeholders.", typicalRoles: ["All Candidates", "Product Manager"], difficulty: "Intermediate" },
  { name: "Cross-Functional Collaboration", category: "Behavioral", description: "Working smoothly across product managers, designers, QA engineers, and clients.", typicalRoles: ["All Candidates"], difficulty: "Beginner" },
];
