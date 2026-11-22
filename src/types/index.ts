export interface User {
  id: string;
  name: string;
  email: string;
  college?: string;
  education?: string;
  branch?: string;
  graduationYear?: number;
  avatarUrl?: string;
  isOnboarded: boolean;
  createdAt: string;
}

export interface EducationItem {
  institutionName: string;
  degreeOrQualification: string;
  branchOrSpecialization?: string;
  startYear?: number;
  graduationYear?: number;
  currentStudyStatus?: boolean;
  gradeOrPercentage?: number | string;
}

export interface TechnicalSkill {
  skillName: string;
  category?: 'Languages' | 'Frameworks' | 'Databases' | 'Cloud & DevOps' | 'Core CS' | 'Tools';
  proficiencyLevel?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
}

export interface ExperienceItem {
  organization: string;
  jobTitle: string;
  employmentType?: 'full-time' | 'part-time' | 'internship' | 'contract' | 'freelance';
  startDate?: string;
  endDate?: string;
  currentRoleStatus?: boolean;
  description?: string;
  technologiesUsed?: string[];
}

export interface ProjectItem {
  projectTitle: string;
  description: string;
  technologies?: string[];
  projectUrl?: string;
  repositoryUrl?: string;
  startDate?: string;
  completionDate?: string;
}

export interface CertificationItem {
  certificationName: string;
  issuingOrganization: string;
  issueDate?: string;
  expirationDate?: string;
  credentialUrl?: string;
}

export interface CareerGoals {
  targetJobRole?: string;
  preferredCompanies?: string[];
  careerObjectives?: string;
  areasForImprovement?: string;
  preferredWorkLocation?: string;
}

export interface UserProfile {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  phoneNumber?: string;
  bio?: string;
  education: EducationItem[];
  technicalSkills: TechnicalSkill[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  careerGoals: CareerGoals;
  createdAt: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  industry: string;
  website: string;
  logoUrl?: string;
  size: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  headquarters: string;
  foundedYear: number;
  hiringDifficulty: 'Moderate' | 'Challenging' | 'High' | 'Very High';
  interviewProcess: string[];
  popularRoles: string[];
  techStack?: string[];
  cultureNotes?: string[];
  bookmarked?: boolean;
  isSyntheticDemo?: boolean;
}

export interface JobRole {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  department?: string;
  category: 'Software Engineering' | 'Data Science' | 'Data Science & AI' | 'Cloud & DevOps' | 'Product & Design' | 'Cybersecurity' | 'Mobile Development' | 'QA & SDET';
  description: string;
  responsibilities?: string[];
  requiredSkills: string[];
  preferredSkills?: string[];
  experienceLevel: 'entry' | 'mid' | 'senior' | 'internship';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  averageSalary: string;
  questionCount: number;
  interviewTopics?: string[];
  suggestedPreparationDays?: number;
  bookmarked?: boolean;
  isSyntheticDemo?: boolean;
}

export interface InterviewQuestion {
  id: string;
  text: string;
  category: 'technical' | 'hr' | 'behavioral' | 'coding' | 'system-design';
  company?: string;
  jobRole?: string;
  topic?: string;
  expectedAnswer?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  timeEstimate?: number; // seconds
  source?: 'seeded' | 'ai-generated' | 'gemini-live' | 'curated-local';
  expectedConcepts?: string[];
  keyPoints?: string[];
  acceptableAlternatives?: string[];
  commonMisconceptions?: string[];
  rubric?: Record<string, number>;
  maxScore?: number;
}

export interface AIAnswerEvaluation {
  score: number;
  relevance: number;
  accuracy: number;
  clarity: number;
  communication: number;
  structure: number;
  technicalCorrectness?: number;
  conceptualUnderstanding?: number;
  completeness?: number;
  qualityClassification?: 'EXCELLENT' | 'GOOD' | 'PARTIALLY_CORRECT' | 'INCOMPLETE' | 'INCORRECT' | 'IRRELEVANT' | 'EMPTY' | 'NEEDS_REVIEW';
  confidenceScore?: number; // 0 to 1
  strengths: string[];
  weaknesses: string[];
  feedback: string;
  whyIncorrect?: string;
  keyPointsCovered: string[];
  keyPointsMissed: string[];
  suggestedImprovement: string;
  suggestedAnswer: string;
  evaluatedAt: string;
  evaluatedBy: 'ai' | 'gemini' | 'simulated';
}

export interface InterviewAnswer {
  id: string;
  questionId: string;
  questionText: string;
  category: string;
  answer: string;
  skipped: boolean;
  timeSpentSeconds: number;
  score?: number;
  aiEvaluation?: AIAnswerEvaluation;
  submittedAt: string;
}

export interface InterviewSession {
  id: string;
  userId: string;
  title: string;
  company: string;
  jobRole: string;
  interviewType: 'technical' | 'hr' | 'behavioral' | 'mock' | 'coding' | 'system-design';
  interactionMode: 'text' | 'voice' | 'video';
  difficulty: 'easy' | 'medium' | 'hard';
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
  currentQuestionIndex: number;
  status: 'setup' | 'in-progress' | 'completed' | 'abandoned';
  overallScore?: number;
  durationSeconds: number;
  summaryFeedback?: string;
  createdAt: string;
  completedAt?: string;
  planId?: string;
  activityId?: string;
  skippedCount?: number;
}

export type DayStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED';

export interface ActivityAnswer {
  questionId: string;
  answer: string;
  skipped: boolean;
  submittedAt: string;
  score?: number;
}

export interface PlanDayProgress {
  dayNumber: number;
  status: DayStatus;
  totalActivities: number;
  completedActivities: number;
  skippedActivities: number;
  totalQuestions: number;
  answeredQuestions: number;
  skippedQuestions: number;
  remainingQuestions: number;
}

export interface PlanActivity {
  id: string;
  dayNumber: number;
  title: string;
  description: string;
  category: 'technical' | 'hr' | 'behavioral' | 'coding' | 'revision' | 'mock-interview';
  estimatedDuration: number; // minutes
  completed: boolean;
  skipped: boolean;
  completedAt?: string;
  questions?: InterviewQuestion[];
  answers?: Record<string, ActivityAnswer>;
  status?: DayStatus;
  score?: number;
}

export interface PreparationPlan {
  id: string;
  userId: string;
  title: string;
  targetCompany: string;
  jobRole: string;
  totalDays: number;
  currentDay: number;
  dailyHours: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Intensive';
  targetSkills: string[];
  startDate: string;
  activities: PlanActivity[];
  completedCount: number;
  totalActivitiesCount: number;
  status: 'active' | 'completed' | 'paused';
  createdAt: string;
  updatedAt: string;
}

export interface Resume {
  id: string;
  userId: string;
  title: string;
  originalFilename: string;
  fileType: 'pdf' | 'docx';
  fileSize: number;
  fileSizeFormatted: string;
  isPrimary: boolean;
  targetRole?: string;
  description?: string;
  skillsExtracted: string[];
  uploadedAt: string;
  contentSummary?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'interview' | 'plan';
  read: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  overallAverageScore: number;
  totalInterviews: number;
  completedInterviews: number;
  totalQuestionsPracticed: number;
  practiceStreakDays: number;
  totalPracticeTimeMinutes: number;
  technicalAverage: number;
  hrAverage: number;
  behavioralAverage: number;
  weeklyTrend: { day: string; score: number; questions: number }[];
  monthlyTrend: { month: string; score: number }[];
  skillBreakdown: { skill: string; score: number; count: number }[];
  categoryPerformance: { category: string; score: number; fullMark: number }[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}
