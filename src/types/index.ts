export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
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
  relevantCoursework?: string[];
}

export type TechnicalSkillCategory =
  | 'Languages'
  | 'Frameworks'
  | 'Databases'
  | 'Cloud & DevOps'
  | 'Core CS'
  | 'Tools'
  | 'Technologies'
  | 'Other';

export interface TechnicalSkill {
  skillName: string;
  category?: TechnicalSkillCategory;
  proficiencyLevel?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
}

export interface ExperienceItem {
  organization: string;
  jobTitle: string;
  employmentType?: 'full-time' | 'part-time' | 'internship' | 'contract' | 'freelance' | 'research';
  startDate?: string;
  endDate?: string;
  currentRoleStatus?: boolean;
  description?: string;
  responsibilities?: string[];
  achievements?: string[];
  measurableResults?: string[];
  technologiesUsed?: string[];
}

export interface ProjectItem {
  projectTitle: string;
  description: string;
  technologies?: string[];
  duration?: string;
  role?: string;
  problemSolved?: string;
  implementationDetails?: string;
  measurableImpact?: string;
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
  credentialId?: string;
  credentialUrl?: string;
}

export interface AchievementItem {
  title: string;
  category?: 'competition' | 'academic' | 'award' | 'accomplishment';
  issuerOrContext?: string;
  date?: string;
  description?: string;
}

export interface OptionalSectionEntry {
  title: string;
  organizationOrVenue?: string;
  dateOrDuration?: string;
  description?: string;
}

export interface OptionalProfileSections {
  leadership?: OptionalSectionEntry[];
  volunteering?: OptionalSectionEntry[];
  extracurriculars?: OptionalSectionEntry[];
  publications?: OptionalSectionEntry[];
  relevantCoursework?: string[];
}

export interface CareerGoals {
  targetJobRole?: string;
  preferredCompanies?: string[];
  careerObjectives?: string;
  professionalSummary?: string;
  careerInterests?: string[];
  preferredIndustry?: string;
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
  location?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  websiteUrl?: string;
  bio?: string;
  education: EducationItem[];
  technicalSkills: TechnicalSkill[];
  softSkills?: string[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  achievements?: AchievementItem[];
  optionalSections?: OptionalProfileSections;
  careerGoals: CareerGoals;
  createdAt: string;
  updatedAt: string;
}

export type ValidationSeverity = 'error' | 'warning' | 'suggestion';

export interface ProfileValidationIssue {
  id: string;
  severity: ValidationSeverity;
  section:
    | 'personal'
    | 'career'
    | 'education'
    | 'skills'
    | 'projects'
    | 'experience'
    | 'certifications'
    | 'achievements'
    | 'optional';
  field?: string;
  message: string;
  actionLabel?: string;
}

export interface ProfileValidationReport {
  isValid: boolean;
  canGenerateResume: boolean;
  errors: ProfileValidationIssue[];
  warnings: ProfileValidationIssue[];
  suggestions: ProfileValidationIssue[];
}

export interface ProfileCategoryCompleteness {
  category:
    | 'Personal Information'
    | 'Career Information'
    | 'Education'
    | 'Skills'
    | 'Projects'
    | 'Experience'
    | 'Certifications & Achievements';
  sectionKey: ProfileValidationIssue['section'];
  score: number;
  maxScore: number;
  percentage: number;
  status: 'complete' | 'partial' | 'incomplete';
  missingItems: string[];
  reason: string;
}

export interface ProfileCompletenessReport {
  overallPercentage: number;
  careerStage: 'fresher' | 'experienced';
  categories: ProfileCategoryCompleteness[];
  missingCritical: string[];
  recommendedNextActions: { label: string; sectionKey: ProfileValidationIssue['section'] }[];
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

export interface RubricWeights10 {
  relevance: number; // default 2
  conceptualCorrectness: number; // default 3
  completeness: number; // default 2
  technicalAccuracy: number; // default 2
  explanationAndExamples: number; // default 1
}

export interface QuestionEvaluationRubric {
  questionId: string;
  questionText: string;
  expectedAnswer: string;
  requiredConcepts: string[];
  optionalConcepts: string[];
  criticalConcepts: string[];
  commonMisconceptions: string[];
  technicalCorrectnessRequirements: string[];
  targetSubjectTokens: string[];
  contextTokens: string[];
  questionIntent: 'definition' | 'comparison' | 'how_it_works' | 'design' | 'behavioral' | 'coding' | 'general';
  maxScore: number; // 10
  difficultyLevel: 'easy' | 'medium' | 'hard';
  weights: RubricWeights10;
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
  criticalConcepts?: string[];
  optionalConcepts?: string[];
  technicalCorrectnessRequirements?: string[];
  keyPoints?: string[];
  acceptableAlternatives?: string[];
  commonMisconceptions?: string[];
  rubric?: Record<string, number>;
  rubricConfig?: QuestionEvaluationRubric;
  maxScore?: number;
}

export interface RubricCriterionBreakdown {
  criterion: string;
  earned: number;
  max: number;
  reason: string;
}

export interface AIAnswerEvaluation {
  score: number; // 0 to 100 percentage for cross-module analytics & history compatibility
  scoreOutOf10?: number; // 0 to 10 weighted rubric score
  maxScore?: number; // 10
  isValid?: boolean;
  isRelevant?: boolean;
  isTechnicallyCorrect?: boolean;
  relevance: number;
  accuracy: number;
  clarity: number;
  communication: number;
  structure: number;
  depth?: number;
  technicalAccuracy?: number;
  technicalCorrectness?: number;
  topicRelevance?: number;
  conceptualDepth?: number;
  conceptualUnderstanding?: number;
  completeness?: number;
  qualityClassification?: 'EXCELLENT' | 'GOOD' | 'PARTIALLY_CORRECT' | 'INCOMPLETE' | 'INCORRECT' | 'IRRELEVANT' | 'EMPTY' | 'NEEDS_REVIEW' | 'POOR' | 'GIBBERISH';
  confidenceScore?: number; // 0 to 1
  strengths: string[];
  weaknesses: string[];
  incorrectStatements?: string[];
  feedback: string;
  whyIncorrect?: string;
  keyPointsCovered: string[];
  keyPointsMissed: string[];
  missingConcepts?: string[];
  improvementSuggestions?: string[];
  suggestedImprovement: string;
  suggestedAnswer: string;
  rubricBreakdown?: RubricCriterionBreakdown[];
  evaluationMethod?: 'gemini' | 'local-semantic' | 'local-validation';
  rubricId?: string;
  evaluatedAt: string;
  evaluatedBy: 'ai' | 'gemini' | 'simulated';
}

export type QuestionAttemptStatus = 'ANSWERED' | 'SKIPPED' | 'PENDING';

export interface InterviewAnswer {
  id: string;
  questionId: string;
  questionText: string;
  category: string;
  answer: string;
  skipped: boolean;
  status?: QuestionAttemptStatus;
  timeSpentSeconds: number;
  score?: number | null;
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
  answeredCount?: number;
  unansweredCount?: number;
  configuredDurationMinutes?: number;
  durationLimitSeconds?: number;
  experienceLevel?: string;
  skillsOrTopics?: string;
  strengths?: string[];
  improvements?: string[];
  recommendedSkills?: string[];
  nextRecommendations?: string[];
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

export type ResumeTemplateId =
  | 'ats-professional'
  | 'modern-professional'
  | 'technical'
  | 'graduate-fresher';

export type ResumeSectionKey =
  | 'summary'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'education'
  | 'certifications'
  | 'achievements'
  | 'optional';

export interface ResumeDocumentHeader {
  fullName: string;
  email: string;
  phoneNumber?: string;
  location?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  websiteUrl?: string;
}

export interface ResumeDocumentExperienceEntry {
  organization: string;
  jobTitle: string;
  employmentType?: string;
  startDate?: string;
  endDate?: string;
  currentRoleStatus?: boolean;
  bullets: string[];
  technologiesUsed?: string[];
}

export interface ResumeDocumentProjectEntry {
  projectTitle: string;
  role?: string;
  duration?: string;
  bullets: string[];
  technologies?: string[];
  repositoryUrl?: string;
  projectUrl?: string;
}

export interface ResumeDocument {
  id: string;
  templateId: ResumeTemplateId;
  targetRole: string;
  targetCompany?: string;
  header: ResumeDocumentHeader;
  summary: string;
  sectionOrder: ResumeSectionKey[];
  enabledSections: ResumeSectionKey[];
  education: EducationItem[];
  technicalSkills: TechnicalSkill[];
  softSkills: string[];
  experience: ResumeDocumentExperienceEntry[];
  projects: ResumeDocumentProjectEntry[];
  certifications: CertificationItem[];
  achievements: AchievementItem[];
  optionalSections: OptionalProfileSections;
  updatedAt: string;
}

export interface ResumeExtractedData {
  rawText: string;
  fileFormat: 'pdf' | 'docx' | 'text';
  extractionStatus: 'success' | 'partial' | 'failed';
  extractionConfidence: number; // 0..100
  warnings: string[];
  detectedSections: string[];
  personal: {
    fullName?: string;
    email?: string;
    phoneNumber?: string;
    location?: string;
    linkedinUrl?: string;
    githubUrl?: string;
    portfolioUrl?: string;
    websiteUrl?: string;
  };
  summary?: string;
  skills: string[];
  educationLines: string[];
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  achievements: AchievementItem[];
}

export interface ResumeAnalysisCategoryScore {
  category:
    | 'Content Quality'
    | 'Technical Skills'
    | 'Projects'
    | 'Experience'
    | 'Education'
    | 'ATS Compatibility'
    | 'Language Quality'
    | 'Impact';
  score: number;
  maxScore: number;
  percentage: number;
  explanation: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

export interface ResumeRecommendation {
  id: string;
  category: ResumeAnalysisCategoryScore['category'];
  targetSection: ResumeSectionKey | 'header';
  targetIndex?: number;
  originalContent: string;
  problem: string;
  suggestedImprovement: string;
  reason: string;
  requiresUserMetric?: boolean;
  source: 'deterministic' | 'gemini';
  status: 'pending' | 'accepted' | 'rejected';
}

export interface JobOptimizationReport {
  targetRole: string;
  targetCompany?: string;
  jobRelevanceScore: number; // 0..100 (distinct from resumeQualityScore & atsScore)
  existingProfileSkills: string[];
  evidencedInResumeSkills: string[];
  profileSkillsNotInResume: string[];
  missingFromProfileAndResume: string[];
  relevantProjects: string[];
  relevantExperience: string[];
  prioritizationAdvice: string[];
}

export interface ProfileResumeDiffReport {
  missingInProfile: {
    skills: string[];
    projects: ProjectItem[];
    experience: ExperienceItem[];
    education: EducationItem[];
    certifications: CertificationItem[];
    contactFields: { field: string; value: string }[];
  };
  missingInResume: {
    skills: string[];
    projects: string[];
    experience: string[];
    education: string[];
  };
  discrepancies: {
    field: string;
    profileValue: string;
    resumeValue: string;
  }[];
  duplicatesInResume: string[];
}

export interface ResumeAnalysisReport {
  analyzedAt: string;
  resumeQualityScore: number; // 0..100 (distinct!)
  atsCompatibilityScore: number; // 0..100 (distinct!)
  jobRelevanceScore?: number; // 0..100 when target job/JD provided
  categories: ResumeAnalysisCategoryScore[];
  strengths: string[];
  weaknesses: string[];
  languageIssues: { issue: string; excerpt: string }[];
  atsIssues: string[];
  recommendations: ResumeRecommendation[];
  jobOptimization?: JobOptimizationReport;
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
  targetCompany?: string;
  description?: string;
  skillsExtracted: string[];
  uploadedAt: string;
  updatedAt?: string;
  contentSummary?: string;
  origin?: 'uploaded' | 'generated-from-profile' | 'improved-version';
  sourceResumeId?: string;
  templateId?: ResumeTemplateId;
  extractedData?: ResumeExtractedData;
  document?: ResumeDocument;
  analysisReport?: ResumeAnalysisReport;
  profileSyncedAt?: string;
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

export interface AnalyticsFilterOptions {
  dateRange?: '7d' | '30d' | '90d' | 'all';
  company?: string;
  jobRole?: string;
  interviewType?: string;
  interactionMode?: string;
  difficulty?: string;
  skill?: string;
}

export interface AnalyticsInsightItem {
  id: string;
  title: string;
  text: string;
  metricComparison?: string;
  actionableStep: string;
  type: 'positive' | 'warning' | 'info';
  source: 'gemini' | 'deterministic';
  category?: string;
}

export interface AnalyticsSummary {
  overallAverageScore: number;
  totalInterviews: number;
  completedInterviews: number;
  totalQuestionsPracticed: number;
  questionsAnswered: number;
  skippedQuestionsCount: number;
  sessionProgressQuestions?: number;
  evaluatedQuestionsCount?: number;
  sessionProgressRate?: number;
  practiceStreakDays: number;
  totalPracticeTimeMinutes: number;
  technicalAverage: number;
  hrAverage: number;
  behavioralAverage: number;
  weeklyTrend: { day: string; date?: string; score: number; questions: number }[];
  monthlyTrend: { month: string; score: number }[];
  skillBreakdown: { skill: string; score: number; count: number }[];
  categoryPerformance: { category: string; score: number; fullMark: number }[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  bestScore?: number;
  highestScore?: number;
  completionRate?: number;
  averageQuestionTimeSeconds?: number;
  readinessPercentile?: string;
  activePlansCount?: number;
  overallPlanCompletionRate?: number;
  dailyConsistencyStreak?: number;
  detailedInsights?: AnalyticsInsightItem[];
  scoreTierDistribution?: {
    excellent: { count: number; percentage: number };
    good: { count: number; percentage: number };
    needsImprovement: { count: number; percentage: number };
  };
  companyBreakdown?: {
    company: string;
    role: string;
    attempts: number;
    completed: number;
    averageScore: number;
    highestScore?: number;
    latestDate: string;
  }[];
  roleBreakdown?: {
    role: string;
    attempts: number;
    completed: number;
    averageScore: number;
    highestScore?: number;
  }[];
  interviewTypeBreakdown?: {
    type: string;
    label: string;
    attempts: number;
    completed: number;
    averageScore: number;
    completionRate?: number;
  }[];
  interactionModeBreakdown?: {
    mode: string;
    label: string;
    attempts: number;
    completed: number;
    averageScore: number;
    completionRate?: number;
    durationMinutes?: number;
  }[];
  preparationPlanMetrics?: {
    totalPlans: number;
    activePlans: number;
    completedPlans: number;
    totalScheduledActivities: number;
    completedActivities: number;
    skippedActivities: number;
    pendingActivities: number;
    activityCompletionRate: number;
    dailyConsistencyStreak: number;
    activityTimeline?: { date: string; completed: number; skipped: number }[];
  };
  skillProficiencies?: {
    skill: string;
    score: number;
    count: number;
    status: 'Strong' | 'Improving' | 'Needs Improvement' | 'Insufficient Data';
    trend?: 'improving' | 'stable' | 'declining' | 'new';
  }[];
}

export interface UserMediaPreferences {
  speechSynthesisEnabled: boolean;
  completionSoundEnabled: boolean;
  microphoneEnabled: boolean;
  cameraEnabled: boolean;
}

