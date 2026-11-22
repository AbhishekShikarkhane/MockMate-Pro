import {
  User,
  UserProfile,
  Company,
  JobRole,
  InterviewQuestion,
  InterviewSession,
  PreparationPlan,
  Resume,
  NotificationItem,
  AnalyticsSummary,
} from "@/types";
import { COMPANIES_DATASET } from "@/data/datasets/companies";
import { JOB_ROLES_DATASET } from "@/data/datasets/jobRoles";
import { QUESTIONS_DATASET } from "@/data/datasets/questions";
import { PREPARATION_PLANS_DATASET } from "@/data/datasets/preparationPlans";
import { INTERVIEW_SESSIONS_DATASET } from "@/data/datasets/interviewSessions";

export const SEED_USER: User = {
  id: "user_demo_01",
  name: "Arjun Sharma",
  email: "arjun.sharma@college.edu",
  college: "National Institute of Technology, Surathkal",
  education: "B.Tech in Computer Science and Engineering",
  branch: "Computer Science",
  graduationYear: 2026,
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  isOnboarded: true,
  createdAt: "2026-09-10T10:00:00Z",
};

export const SEED_PROFILE: UserProfile = {
  id: "profile_demo_01",
  userId: "user_demo_01",
  fullName: "Arjun Sharma",
  email: "arjun.sharma@college.edu",
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  phoneNumber: "+91 98765 43210",
  bio: "Pre-final year CSE student passionate about scalable distributed systems, modern web architectures, and solving challenging algorithmic problems.",
  education: [
    {
      institutionName: "National Institute of Technology, Surathkal",
      degreeOrQualification: "B.Tech in Computer Science & Engineering",
      branchOrSpecialization: "Computer Science",
      startYear: 2022,
      graduationYear: 2026,
      currentStudyStatus: true,
      gradeOrPercentage: "8.82 CGPA",
    },
    {
      institutionName: "Delhi Public School, R.K. Puram",
      degreeOrQualification: "Senior Secondary (Class XII)",
      branchOrSpecialization: "Science (PCM + CS)",
      startYear: 2020,
      graduationYear: 2022,
      currentStudyStatus: false,
      gradeOrPercentage: "96.4%",
    },
  ],
  technicalSkills: [
    { skillName: "Data Structures & Algorithms", category: "Core CS", proficiencyLevel: "advanced" },
    { skillName: "JavaScript / TypeScript", category: "Languages", proficiencyLevel: "advanced" },
    { skillName: "Python", category: "Languages", proficiencyLevel: "intermediate" },
    { skillName: "React & Next.js", category: "Frameworks", proficiencyLevel: "advanced" },
    { skillName: "Node.js & Express", category: "Frameworks", proficiencyLevel: "intermediate" },
    { skillName: "PostgreSQL & SQL", category: "Databases", proficiencyLevel: "intermediate" },
    { skillName: "System Design & Microservices", category: "Core CS", proficiencyLevel: "intermediate" },
    { skillName: "Docker & Kubernetes Basics", category: "Cloud & DevOps", proficiencyLevel: "beginner" },
    { skillName: "Git & GitHub CI/CD", category: "Tools", proficiencyLevel: "advanced" },
  ],
  experience: [
    {
      organization: "CloudScale Technologies",
      jobTitle: "Software Engineering Intern",
      employmentType: "internship",
      startDate: "2025-05-01",
      endDate: "2025-07-31",
      currentRoleStatus: false,
      description: "Engineered real-time telemetry pipelines using Next.js and Redis Pub/Sub, boosting dashboard response time by 38%.",
      technologiesUsed: ["Next.js", "TypeScript", "Redis", "Tailwind CSS"],
    },
  ],
  projects: [
    {
      projectTitle: "AlgoVisualizer Pro",
      description: "Interactive pathfinding and tree algorithm visualizer with step-by-step state animations and time complexity analysis.",
      technologies: ["React", "TypeScript", "Canvas API", "Tailwind"],
      projectUrl: "https://algovis.example.com",
      repositoryUrl: "https://github.com/arjun/algovis",
      startDate: "2025-01-10",
      completionDate: "2025-03-15",
    },
    {
      projectTitle: "Distributed Key-Value Store",
      description: "Lightweight distributed store implementing the Raft consensus algorithm in Go with leader election and log replication.",
      technologies: ["Go", "gRPC", "Docker", "Raft"],
      projectUrl: "",
      repositoryUrl: "https://github.com/arjun/raft-kv",
      startDate: "2025-08-01",
      completionDate: "2025-10-20",
    },
  ],
  certifications: [
    {
      certificationName: "AWS Certified Cloud Practitioner",
      issuingOrganization: "Amazon Web Services",
      issueDate: "2025-04-12",
      expirationDate: "2028-04-12",
      credentialUrl: "https://aws.amazon.com/verify/demo",
    },
    {
      certificationName: "Meta Frontend Developer Professional Certificate",
      issuingOrganization: "Meta via Coursera",
      issueDate: "2024-11-20",
      expirationDate: "",
      credentialUrl: "https://coursera.org/verify/meta-demo",
    },
  ],
  careerGoals: {
    targetJobRole: "Software Development Engineer I (SDE-1)",
    preferredCompanies: ["Google", "Microsoft", "Amazon", "Atlassian", "Uber"],
    careerObjectives: "Aspiring to design and build fault-tolerant high-throughput systems, contributing to core engineering infrastructure in a collaborative tech culture.",
    areasForImprovement: "Low-level system design, edge case formulation in complex dynamic programming, and structured behavioral storytelling (STAR method).",
    preferredWorkLocation: "Bengaluru, Hyderabad, or Remote",
  },
  createdAt: "2026-09-10T10:00:00Z",
  updatedAt: "2026-11-18T14:30:00Z",
};

export const SEED_COMPANIES: Company[] = COMPANIES_DATASET;
export const SEED_JOB_ROLES: JobRole[] = JOB_ROLES_DATASET;
export const SEED_QUESTIONS: InterviewQuestion[] = QUESTIONS_DATASET;
export const SEED_PREPARATION_PLANS: PreparationPlan[] = PREPARATION_PLANS_DATASET;
export const SEED_SESSIONS: InterviewSession[] = INTERVIEW_SESSIONS_DATASET;

export const SEED_RESUMES: Resume[] = [
  {
    id: "res_primary_01",
    userId: "user_demo_01",
    title: "Arjun_Sharma_SDE_Resume_2026.pdf",
    originalFilename: "Arjun_Sharma_SDE_Resume_2026.pdf",
    fileType: "pdf",
    fileSize: 245760,
    fileSizeFormatted: "240 KB",
    isPrimary: true,
    targetRole: "Software Development Engineer (SDE-1)",
    description: "Tailored for Big Tech SDE roles emphasizing algorithms, distributed systems, and real-time frontend engineering.",
    skillsExtracted: ["Data Structures & Algorithms", "TypeScript", "React", "Next.js", "Go", "PostgreSQL", "Docker", "System Design"],
    uploadedAt: "2026-11-10T12:00:00Z",
    contentSummary: "3rd year CSE at NIT Surathkal (8.82 CGPA). Prior intern at CloudScale Technologies. Built Raft-based KV store and AlgoVisualizer Pro. AWS Certified.",
  },
  {
    id: "res_fe_specialist_02",
    userId: "user_demo_01",
    title: "Arjun_Sharma_Frontend_Specialist.pdf",
    originalFilename: "Arjun_Sharma_Frontend_Specialist.pdf",
    fileType: "pdf",
    fileSize: 218112,
    fileSizeFormatted: "213 KB",
    isPrimary: false,
    targetRole: "Frontend Engineer",
    description: "Highlights deep web performance optimizations, React Fiber internals, and modern UX engineering.",
    skillsExtracted: ["React.js", "Next.js", "TypeScript", "Tailwind CSS", "Web Vitals", "State Management", "Jest / Vitest"],
    uploadedAt: "2026-11-05T09:30:00Z",
    contentSummary: "Focused on modern component architectures, Web Vitals (LCP, INP, CLS), accessible UI components, and rich micro-interactions.",
  },
];

export const SEED_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif_01",
    userId: "user_demo_01",
    title: "Daily Preparation Streak Active! 🔥",
    message: "You've maintained your preparation streak for 4 consecutive days. Complete today's DP practice to keep it going!",
    type: "plan",
    read: false,
    actionUrl: "/preparation-plans",
    createdAt: "2026-11-20T08:00:00Z",
  },
  {
    id: "notif_02",
    userId: "user_demo_01",
    title: "Google SDE-1 Video Mock Evaluated",
    message: "Your AI Video Mock Interview scored 88/100! Tap to review detailed metric breakdowns and suggested model answers.",
    type: "interview",
    read: false,
    actionUrl: "/evaluation/session_video_google_01",
    createdAt: "2026-11-19T14:16:00Z",
  },
  {
    id: "notif_03",
    userId: "user_demo_01",
    title: "New Questions Added for Google & Amazon",
    message: "12 new high-frequency technical questions have been added to the AI Question Generator.",
    type: "info",
    read: true,
    actionUrl: "/question-generator",
    createdAt: "2026-11-18T10:30:00Z",
  },
];

export const SEED_ANALYTICS: AnalyticsSummary = {
  overallAverageScore: 86,
  totalInterviews: 8,
  completedInterviews: 7,
  totalQuestionsPracticed: 34,
  practiceStreakDays: 4,
  totalPracticeTimeMinutes: 245,
  technicalAverage: 88,
  hrAverage: 84,
  behavioralAverage: 82,
  weeklyTrend: [
    { day: "Mon", score: 81, questions: 4 },
    { day: "Tue", score: 84, questions: 6 },
    { day: "Wed", score: 82, questions: 5 },
    { day: "Thu", score: 89, questions: 7 },
    { day: "Fri", score: 88, questions: 8 },
    { day: "Sat", score: 91, questions: 4 },
    { day: "Sun", score: 86, questions: 0 },
  ],
  monthlyTrend: [
    { month: "Aug", score: 72 },
    { month: "Sep", score: 78 },
    { month: "Oct", score: 83 },
    { month: "Nov", score: 88 },
  ],
  skillBreakdown: [
    { skill: "Data Structures & Algorithms", score: 91, count: 14 },
    { skill: "System Design & Architecture", score: 84, count: 6 },
    { skill: "Frontend & Web Internals", score: 93, count: 8 },
    { skill: "Behavioral & STAR Method", score: 82, count: 4 },
    { skill: "Databases & Operating Systems", score: 87, count: 5 },
  ],
  categoryPerformance: [
    { category: "Relevance", score: 92, fullMark: 100 },
    { category: "Technical Accuracy", score: 89, fullMark: 100 },
    { category: "Clarity of Thought", score: 88, fullMark: 100 },
    { category: "Communication Pacing", score: 83, fullMark: 100 },
    { category: "Answer Structure", score: 85, fullMark: 100 },
  ],
  strengths: [
    "High accuracy in core Data Structures and algorithmic complexity analysis.",
    "Strong technical articulation when explaining architectural tradeoffs.",
    "Consistent and structured problem breakdown before proposing solutions.",
    "Excellent adherence to the STAR framework in behavioral scenarios.",
  ],
  weaknesses: [
    "Sometimes skips verbalizing edge-case validation before writing code.",
    "Slight hesitation when formulating low-level system design concurrency models.",
    "Could improve vocal pacing when answering open-ended HR motivation queries.",
  ],
  recommendations: [
    "Practice stating boundary conditions and zero/null cases aloud before deep-diving into solutions.",
    "Complete 2 additional Low-Level Design (LLD) practice sessions focusing on concurrency & mutexes.",
    "Refine the 60-second elevator pitch for 'Tell me about yourself' to sound effortless and conversational.",
  ],
};
