export type SkillLevel = 'None' | 'Beginner' | 'Intermediate' | 'Advanced';
export type RequiredLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type SkillStatus = 'Meets Requirement' | 'Partial Gap' | 'Missing';
export type SkillImportance = 'Must-Have' | 'Core Requirement' | 'Basic Requirement' | 'Nice-to-Have';
export type CoursePlatform = 'Coursera' | 'NPTEL' | 'freeCodeCamp' | 'YouTube';

export const BLUEPRINT_LIMITS = {
  JOB_TITLE_MAX: 160,
  COMPANY_NAME_MAX: 120,
  JD_MAX: 15000,
  RESUME_MAX: 20000,
  SUMMARY_MAX: 2500,
  SKILLS_MAX: 25,
  IMPROVEMENTS_MAX: 20,
  ROADMAP_MAX: 30,
  WEEKLY_PLAN_MAX: 24,
  RETEST_HISTORY_MAX: 25,
  COMPLETED_TASKS_MAX: 60,
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
} as const;

export interface CuratedCourse {
  id: string;
  title: string;
  platform: CoursePlatform;
  url: string;
  level: RequiredLevel;
  skills: string[];
  isFree: boolean;
  freeOptionNote: string;
  duration: string;
  provider: string;
  description: string;
}

export interface ExtractedSkill {
  name: string;
  category: string;
  importance: SkillImportance;
  requiredLevel: RequiredLevel;
  requiredScore: number;
  resumeClaimedLevel: SkillLevel;
  weight: number;
}

export interface OAQuestion {
  id: string;
  skillName: string;
  difficulty: RequiredLevel;
  prompt: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ProofTaskPrompt {
  id: string;
  title: string;
  skillNames: string[];
  scenario: string;
  requirements: string[];
  starterCode: string;
  language: string;
  timeLimitMinutes: number;
  submittedCode?: string;
  timeSpentSeconds?: number;
  timedOut?: boolean;
  score?: number;
  feedback?: string;
}

export interface GeneratedTestPayload {
  jobTitle: string;
  companyName: string;
  timeCommitmentWeeks: number;
  hoursPerDay: number;
  extractedRequiredSkills: ExtractedSkill[];
  questions: OAQuestion[];
  proofTask: ProofTaskPrompt;
}

export interface EvaluatedSkill {
  name: string;
  category: string;
  importance?: SkillImportance;
  importanceRank?: number;
  claimedLevel: SkillLevel;
  provedScore?: number;
  requiredScore?: number;
  verifiedLevel: SkillLevel;
  requiredLevel: RequiredLevel;
  status: SkillStatus;
  evidence: string;
  improvementTip: string;
}

export interface RoadmapItem {
  id: string;
  phase: string;
  skillName: string;
  title: string;
  platform: CoursePlatform | 'Project Milestone';
  url: string;
  level: RequiredLevel;
  isFree: boolean;
  freeNote: string;
  duration: string;
  type: 'course' | 'project';
  reason: string;
}

export interface WeeklyLearnItem {
  id: string;
  title: string;
  platform: string;
  url: string;
  duration: string;
  isFree: boolean;
}

export interface WeeklyBuildProject {
  id: string;
  title: string;
  description: string;
  deliverables: string[];
}

export interface WeeklyPlanItem {
  id: string;
  weekRange: string;
  startWeek: number;
  endWeek: number;
  title: string;
  focusSkills: string[];
  allocatedHours: number;
  learnItems: WeeklyLearnItem[];
  buildProject: WeeklyBuildProject;
  checkpointAction: 'study' | 'retest' | 'apply';
  checkpointLabel: string;
  statusNote: string;
}

export interface RetestSkillDelta {
  skillName: string;
  beforeScore: number;
  afterScore: number;
  requiredScore: number;
}

export interface RetestEntry {
  id: string;
  takenAtMs: number;
  weekLabel: string;
  overallScoreBefore: number;
  overallScoreAfter: number;
  skillDeltas: RetestSkillDelta[];
  adjustmentSummary: string;
}

export interface AssessmentRecord {
  id: string;
  ownerId: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  resumeSnapshot: string;
  timeCommitmentWeeks?: number;
  hoursPerDay?: number;
  oaScore: number;
  baseMatchScore: number;
  currentMatchScore: number;
  summary: string;
  skills: EvaluatedSkill[];
  improvements: string[];
  roadmap: RoadmapItem[];
  weeklyPlan?: WeeklyPlanItem[];
  proofTask?: ProofTaskPrompt;
  retestHistory?: RetestEntry[];
  completedTaskIds: string[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  resumeText: string;
  age?: number;
  qualification?: string;
  experience?: string;
  studentStatus?: string;
}

export interface CustomAccountUser {
  uid: string;
  username: string;
  email: string;
  age: number;
  qualification: string;
  experience: string;
  studentStatus: string;
  resumeText: string;
}
