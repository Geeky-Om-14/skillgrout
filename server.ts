import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { CURATED_COURSES } from './src/data/courseCatalog.ts';
import type {
  AssessmentRecord,
  CustomAccountUser,
  EvaluatedSkill,
  ExtractedSkill,
  OAQuestion,
  ProofTaskPrompt,
  RequiredLevel,
  RetestEntry,
  RoadmapItem,
  SkillImportance,
  SkillLevel,
  WeeklyPlanItem,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

const DATA_DIR = path.resolve(__dirname, '.data');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const SECRET_FILE = path.join(DATA_DIR, '.session_secret');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getOrCreateSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 16) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

const SESSION_SECRET = getOrCreateSessionSecret();

interface StoredAccount {
  uid: string;
  username: string;
  email: string;
  passwordHash: string;
  age: number;
  qualification: string;
  experience: string;
  studentStatus: string;
  resumeText: string;
  assessments: AssessmentRecord[];
  createdAtMs: number;
  updatedAtMs: number;
}

interface AuthedRequest extends Request {
  authUid?: string;
}

function readAccounts(): StoredAccount[] {
  try {
    ensureDataDir();
    if (!fs.existsSync(ACCOUNTS_FILE)) return [];
    const raw = fs.readFileSync(ACCOUNTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  ensureDataDir();
  const tmpFile = `${ACCOUNTS_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(accounts, null, 2), 'utf8');
  fs.renameSync(tmpFile, ACCOUNTS_FILE);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createBearerToken(uid: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid,
      email,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 14,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyBearerToken(token: string): { uid: string; email: string } | null {
  try {
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expected = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payload)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      email?: string;
      exp?: number;
    };
    if (!decoded.uid || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return { uid: decoded.uid, email: decoded.email || '' };
  } catch {
    return null;
  }
}

function requireBearerAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const verified = verifyBearerToken(token);
  if (!verified) {
    return res.status(401).json({ error: 'Authentication required. Please log in again.' });
  }
  req.authUid = verified.uid;
  return next();
}

function sanitizeAccountResponse(acct: StoredAccount): CustomAccountUser {
  return {
    uid: acct.uid,
    username: acct.username,
    email: acct.email,
    age: acct.age,
    qualification: acct.qualification,
    experience: acct.experience,
    studentStatus: acct.studentStatus,
    resumeText: acct.resumeText,
  };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'Unexpected server error';
}

function clampScore(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeReqLevel(val: unknown): RequiredLevel {
  const s = String(val || '').toLowerCase();
  if (s.includes('adv')) return 'Advanced';
  if (s.includes('beg')) return 'Beginner';
  return 'Intermediate';
}

function normalizeSkillLevel(val: unknown): SkillLevel {
  const s = String(val || '').toLowerCase();
  if (s === 'none' || s.includes('missing')) return 'None';
  if (s.includes('adv')) return 'Advanced';
  if (s.includes('beg')) return 'Beginner';
  return 'Intermediate';
}

function normalizeImportance(val: unknown): SkillImportance {
  const s = String(val || '').toLowerCase();
  if (s.includes('must')) return 'Must-Have';
  if (s.includes('basic')) return 'Basic Requirement';
  if (s.includes('nice')) return 'Nice-to-Have';
  return 'Core Requirement';
}

function getCatalogSummary() {
  return CURATED_COURSES.map((c) => ({
    id: c.id,
    title: c.title,
    platform: c.platform,
    url: c.url,
    level: c.level,
    skills: c.skills,
    isFree: c.isFree,
    freeNote: c.freeOptionNote,
    duration: c.duration,
  }));
}

function sanitizeWeeklyPlan(
  rawPlan: unknown,
  weeks: number,
  dailyHours: number
): WeeklyPlanItem[] {
  const arr = Array.isArray(rawPlan) ? rawPlan : [];
  return arr.slice(0, 24).map((rawItem, idx) => {
    const item = (rawItem && typeof rawItem === 'object' ? rawItem : {}) as Record<string, unknown>;
    const startW = Math.max(1, Math.min(weeks, Number(item.startWeek) || idx + 1));
    const endW = Math.max(startW, Math.min(weeks, Number(item.endWeek) || startW));
    const learnArr = Array.isArray(item.learnItems) ? item.learnItems : [];
    const proj = (
      item.buildProject && typeof item.buildProject === 'object' ? item.buildProject : {}
    ) as Record<string, unknown>;
    const actionRaw = String(item.checkpointAction || '').toLowerCase();
    const checkpointAction: WeeklyPlanItem['checkpointAction'] =
      actionRaw === 'apply' ? 'apply' : actionRaw === 'retest' ? 'retest' : 'study';

    return {
      id: String(item.id || `wk-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
      weekRange: String(
        item.weekRange || (startW === endW ? `Week ${startW}` : `Weeks ${startW}–${endW}`)
      ).slice(0, 50),
      startWeek: startW,
      endWeek: endW,
      title: String(item.title || `Week ${startW} Focus`).slice(0, 140),
      focusSkills: Array.isArray(item.focusSkills)
        ? item.focusSkills.slice(0, 5).map((s) => String(s).slice(0, 80))
        : [],
      allocatedHours: Math.max(
        1,
        Math.min(120, Math.round(Number(item.allocatedHours) || (endW - startW + 1) * 7 * dailyHours))
      ),
      learnItems: learnArr.slice(0, 4).map((li, lIdx) => {
        const lObj = (li && typeof li === 'object' ? li : {}) as Record<string, unknown>;
        return {
          id: String(lObj.id || `wk-${idx + 1}-learn-${lIdx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
          title: String(lObj.title || 'Focused Practice Module').slice(0, 140),
          platform: String(lObj.platform || 'freeCodeCamp').slice(0, 60),
          url: String(lObj.url || '#').slice(0, 300),
          duration: String(lObj.duration || 'Self-paced').slice(0, 40),
          isFree: lObj.isFree !== false,
        };
      }),
      buildProject: {
        id: String(proj.id || `wk-${idx + 1}-proj`).replace(/[^a-zA-Z0-9_-]/g, ''),
        title: String(proj.title || 'Practical Build Milestone').slice(0, 140),
        description: String(
          proj.description || 'Build a verifiable mini-project exercising this week’s focus skills.'
        ).slice(0, 320),
        deliverables: Array.isArray(proj.deliverables)
          ? proj.deliverables.slice(0, 5).map((d) => String(d).slice(0, 160))
          : ['Working implementation', 'Clean error handling'],
      },
      checkpointAction,
      checkpointLabel: String(
        item.checkpointLabel ||
          (checkpointAction === 'apply'
            ? 'Retest & Start Applying'
            : checkpointAction === 'retest'
            ? 'Retest Checkpoint'
            : 'Complete Milestone')
      ).slice(0, 100),
      statusNote: String(item.statusNote || '').slice(0, 260),
    };
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'SkillGrout' });
  });

  // Step 1: Generate Diagnostic Quiz + Timed Practical Proof Task
  app.post('/api/generate-test', async (req, res) => {
    try {
      const {
        resumeText,
        jobDescription,
        jobTitle,
        companyName,
        timeCommitmentWeeks,
        hoursPerDay,
      } = req.body as {
        resumeText?: string;
        jobDescription?: string;
        jobTitle?: string;
        companyName?: string;
        timeCommitmentWeeks?: number;
        hoursPerDay?: number;
      };

      if (!resumeText || resumeText.trim().length < 15) {
        return res.status(400).json({ error: 'Please add your resume or skills first.' });
      }
      if (!jobDescription || jobDescription.trim().length < 20) {
        return res.status(400).json({ error: 'Please paste a target job description first.' });
      }

      const weeks = Math.max(1, Math.min(52, Math.round(Number(timeCommitmentWeeks) || 6)));
      const dailyHours = Math.max(0.5, Math.min(16, Number(hoursPerDay) || 2));

      const ai = getGeminiClient();
      const prompt = `You are designing a SkillGrout job-readiness verification assessment.

TARGET ROLE HINT: ${jobTitle || 'Extract from JD'}
COMPANY HINT: ${companyName || 'Target Company'}
TIME BUDGET: ${weeks} weeks, ${dailyHours} hours/day

STUDENT RESUME:
${resumeText.slice(0, 8000)}

JOB DESCRIPTION:
${jobDescription.slice(0, 8000)}

TASK:
1. Infer 'jobTitle' and 'companyName' cleanly.
2. Extract 5 to 8 concrete technical skills ('extractedRequiredSkills') required by the JD:
   - importance: 'Must-Have' | 'Core Requirement' | 'Basic Requirement' | 'Nice-to-Have'
   - requiredLevel: 'Beginner' | 'Intermediate' | 'Advanced'
   - requiredScore: integer 55..90 representing the bar needed to pass interviews/OAs (e.g. 70 for JS, 60 for APIs, 70 for HTML/CSS).
   - resumeClaimedLevel: 'None' | 'Beginner' | 'Intermediate' | 'Advanced' inferred honestly from their resume.
   - weight: integer 1..10.
3. Generate exactly 8 realistic OA diagnostic multiple-choice questions ('questions') covering the extracted skills (test debugging, edge cases, async/error behavior, SQL/API logic — not trivia). Each question has 4 options and correctIndex (0..3).
4. Generate 1 timed Practical Proof Task ('proofTask') that tests the #1/#2 Must-Have skills in a real coding/debugging scenario (for example: building a small fetch/API handler or debugging a query/endpoint with proper error handling and edge cases within 15 minutes):
   - title, skillNames (1-3 skills), scenario, requirements (3-4 testable acceptance checks including error handling!), starterCode (concise runnable/editable template with clear TODOs), language (e.g. 'javascript', 'python', 'sql', 'typescript'), timeLimitMinutes (integer 10..20).`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              jobTitle: { type: Type.STRING },
              companyName: { type: Type.STRING },
              extractedRequiredSkills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    importance: { type: Type.STRING },
                    requiredLevel: { type: Type.STRING },
                    requiredScore: { type: Type.INTEGER },
                    resumeClaimedLevel: { type: Type.STRING },
                    weight: { type: Type.INTEGER },
                  },
                  required: [
                    'name',
                    'category',
                    'importance',
                    'requiredLevel',
                    'requiredScore',
                    'resumeClaimedLevel',
                    'weight',
                  ],
                },
              },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    skillName: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    codeSnippet: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'skillName',
                    'difficulty',
                    'prompt',
                    'options',
                    'correctIndex',
                    'explanation',
                  ],
                },
              },
              proofTask: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  skillNames: { type: Type.ARRAY, items: { type: Type.STRING } },
                  scenario: { type: Type.STRING },
                  requirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                  starterCode: { type: Type.STRING },
                  language: { type: Type.STRING },
                  timeLimitMinutes: { type: Type.INTEGER },
                },
                required: [
                  'id',
                  'title',
                  'skillNames',
                  'scenario',
                  'requirements',
                  'starterCode',
                  'language',
                  'timeLimitMinutes',
                ],
              },
            },
            required: ['jobTitle', 'companyName', 'extractedRequiredSkills', 'questions', 'proofTask'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        jobTitle?: string;
        companyName?: string;
        extractedRequiredSkills?: ExtractedSkill[];
        questions?: OAQuestion[];
        proofTask?: ProofTaskPrompt;
      };

      const cleanSkills: ExtractedSkill[] = (parsed.extractedRequiredSkills || [])
        .slice(0, 10)
        .map((s) => ({
          name: String(s.name || 'Core Skill').slice(0, 80),
          category: String(s.category || 'Engineering').slice(0, 60),
          importance: normalizeImportance(s.importance),
          requiredLevel: normalizeReqLevel(s.requiredLevel),
          requiredScore: Math.max(45, Math.min(95, clampScore(s.requiredScore || 70))),
          resumeClaimedLevel: normalizeSkillLevel(
            s.resumeClaimedLevel === 'None' ? 'None' : s.resumeClaimedLevel
          ),
          weight: Math.max(1, Math.min(10, Number(s.weight) || 5)),
        }));

      const cleanQuestions: OAQuestion[] = (parsed.questions || []).slice(0, 10).map((q, idx) => ({
        id: String(q.id || `q-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
        skillName: String(q.skillName || cleanSkills[0]?.name || 'Engineering'),
        difficulty: normalizeReqLevel(q.difficulty),
        prompt: String(q.prompt || '').trim(),
        codeSnippet: q.codeSnippet ? String(q.codeSnippet).trim() : undefined,
        options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : ['A', 'B', 'C', 'D'],
        correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex) || 0)),
        explanation: String(q.explanation || '').trim(),
      }));

      const pt = parsed.proofTask;
      const cleanProofTask: ProofTaskPrompt = {
        id: String(pt?.id || `proof-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, ''),
        title: String(pt?.title || 'Practical Proof Task').slice(0, 140),
        skillNames: Array.isArray(pt?.skillNames)
          ? pt.skillNames.slice(0, 4).map(String)
          : cleanSkills.slice(0, 2).map((s) => s.name),
        scenario: String(
          pt?.scenario ||
            'Implement the core feature below and handle both valid responses and error states gracefully.'
        ).slice(0, 1400),
        requirements: Array.isArray(pt?.requirements)
          ? pt.requirements.slice(0, 5).map((r) => String(r).slice(0, 240))
          : [
              'Handle happy-path data cleanly',
              'Handle non-2xx or network error states without crashing',
              'Return predictable structured state',
            ],
        starterCode: String(pt?.starterCode || '// Write your solution here\n').slice(0, 6000),
        language: String(pt?.language || 'javascript').slice(0, 30),
        timeLimitMinutes: Math.max(5, Math.min(30, Number(pt?.timeLimitMinutes) || 15)),
      };

      return res.json({
        jobTitle: String(jobTitle || parsed.jobTitle || 'Target Role').slice(0, 160),
        companyName: String(companyName || parsed.companyName || 'Target Company').slice(0, 120),
        timeCommitmentWeeks: weeks,
        hoursPerDay: dailyHours,
        extractedRequiredSkills: cleanSkills,
        questions: cleanQuestions,
        proofTask: cleanProofTask,
      });
    } catch (err) {
      console.error('Error in /api/generate-test:', err);
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  // Step 2: Grade Quiz + Proof Task -> Ranked Reality Check + Adaptive Career GPS Weekly Plan
  app.post('/api/evaluate-test', async (req, res) => {
    try {
      const {
        resumeText,
        jobDescription,
        jobTitle,
        companyName,
        timeCommitmentWeeks,
        hoursPerDay,
        extractedRequiredSkills,
        questions,
        userAnswers,
        proofTask,
        proofTaskSubmission,
      } = req.body as {
        resumeText: string;
        jobDescription: string;
        jobTitle: string;
        companyName: string;
        timeCommitmentWeeks?: number;
        hoursPerDay?: number;
        extractedRequiredSkills: ExtractedSkill[];
        questions: OAQuestion[];
        userAnswers: Record<string, number>;
        proofTask?: ProofTaskPrompt;
        proofTaskSubmission?: {
          submittedCode: string;
          timeSpentSeconds: number;
          timedOut: boolean;
        };
      };

      if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: 'Missing test questions for evaluation.' });
      }

      const weeks = Math.max(1, Math.min(52, Math.round(Number(timeCommitmentWeeks) || 6)));
      const dailyHours = Math.max(0.5, Math.min(16, Number(hoursPerDay) || 2));
      const totalWeeklyHours = Math.round(dailyHours * 7);

      let totalCorrect = 0;
      const skillPerf: Record<string, { total: number; correct: number; misses: string[] }> = {};
      for (const q of questions) {
        const isCorrect =
          typeof userAnswers?.[q.id] === 'number' && userAnswers[q.id] === q.correctIndex;
        if (isCorrect) totalCorrect += 1;
        if (!skillPerf[q.skillName]) {
          skillPerf[q.skillName] = { total: 0, correct: 0, misses: [] };
        }
        skillPerf[q.skillName].total += 1;
        if (isCorrect) {
          skillPerf[q.skillName].correct += 1;
        } else {
          skillPerf[q.skillName].misses.push(q.prompt.slice(0, 120));
        }
      }

      const quizPct = Math.round((totalCorrect / questions.length) * 100);
      const submittedCode = String(proofTaskSubmission?.submittedCode || '').trim();
      const timeSpentSeconds = Number(proofTaskSubmission?.timeSpentSeconds || 0);
      const timedOut = Boolean(proofTaskSubmission?.timedOut);

      const ai = getGeminiClient();

      const evalPrompt = `You are evaluating a student's REAL skill readiness for "${jobTitle}" at "${companyName}" based on:
1. Their Resume
2. Their Diagnostic Quiz results (${quizPct}%, ${totalCorrect}/${questions.length} correct)
3. Their Practical Proof Task code submission (time spent: ${timeSpentSeconds}s, timedOut: ${timedOut})

STUDENT TIME BUDGET FOR GPS ROADMAP:
- Total Weeks Available: ${weeks} weeks
- Daily Study Time: ${dailyHours} hours/day (${totalWeeklyHours} hours/week, ${totalWeeklyHours * weeks} total hours)

REQUIRED SKILLS & RESUME CLAIMS:
${JSON.stringify(extractedRequiredSkills, null, 2)}

PER-SKILL QUIZ PERFORMANCE:
${JSON.stringify(skillPerf, null, 2)}

PRACTICAL PROOF TASK PROMPT:
${JSON.stringify(
  proofTask
    ? {
        title: proofTask.title,
        skillNames: proofTask.skillNames,
        scenario: proofTask.scenario,
        requirements: proofTask.requirements,
      }
    : null,
  null,
  2
)}

STUDENT'S SUBMITTED PROOF TASK CODE:
"""
${submittedCode.slice(0, 8000) || '[No code submitted / left blank]'}
"""

CURATED COURSE CATALOG (prefer these exact real courses whenever a skill matches):
${JSON.stringify(getCatalogSummary(), null, 2)}

RESUME EXCERPT:
${resumeText.slice(0, 3500)}

JOB DESCRIPTION EXCERPT:
${jobDescription.slice(0, 3500)}

TASK:
1. Evaluate the Practical Proof Task ('proofTaskScore' 0-100 and 'proofTaskFeedback'):
   - Check specifically if they met each acceptance requirement (especially error handling, edge cases, async handling, validation). If they left starter TODOs unfinished or skipped error handling, score strictly and explain EXACTLY why their implementation would fail (e.g., "Your code handles the happy path fetch, but breaks when the API returns an error because response.ok is never checked and there is no try/catch.").
2. Calculate combined 'oaScore' (0-100, combining 55% quiz accuracy + 45% practical proof task score) and 'baseMatchScore' (0-100 overall readiness).
3. Write a direct 2-3 sentence 'summary' explaining their Reality Check verdict.
4. For EVERY skill in extractedRequiredSkills, output a RANKED EvaluatedSkill ordered by importanceRank (1 = most urgent Must-Have gap, ascending; skills that already meet requirements go last):
   - importance: 'Must-Have' | 'Core Requirement' | 'Basic Requirement' | 'Nice-to-Have'
   - importanceRank: integer 1..N
   - claimedLevel: 'None' | 'Beginner' | 'Intermediate' | 'Advanced'
   - provedScore: integer 0-100 (honest percentage proved by quiz + proof task!)
   - requiredScore: integer 50-95 (from JD bar)
   - verifiedLevel: 'None' | 'Beginner' | 'Intermediate' | 'Advanced'
   - requiredLevel: 'Beginner' | 'Intermediate' | 'Advanced'
   - status: 'Meets Requirement' (when provedScore >= requiredScore) | 'Partial Gap' | 'Missing'
   - evidence: specific "Why" referencing quiz misses or proof task behavior.
   - improvementTip: concrete actionable fix.
5. Output 3 to 6 'improvements' (short imperative priorities).
6. Build BOTH:
   a) 'weeklyPlan': A week-by-week Career GPS schedule spanning Weeks 1 to ${weeks} (${dailyHours} hrs/day = ${totalWeeklyHours} hrs/week):
      - Give almost NO time to skills where provedScore >= requiredScore (explicitly note in statusNote why minimal time was assigned!).
      - Allocate the early/main weeks to the highest-ranked Must-Have / Core gaps.
      - Include a mid-point week with checkpointAction: 'retest' (e.g. Week ${Math.max(2, Math.ceil(weeks * 0.65))} Retest Checkpoint), and make the final week block (Week ${weeks}) checkpointAction: 'apply' with checkpointLabel: "Retest & Start Applying"!
      - Each week block must include 'learnItems' (1-2 curated courses from catalog or real resources) AND 1 concrete 'buildProject' (what to build, e.g., Weather App with API error handling, or a combined capstone project).
   b) 'roadmap': 6 to 10 flat RoadmapItem entries matching the weekly plan courses & projects.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: evalPrompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              proofTaskScore: { type: Type.INTEGER },
              proofTaskFeedback: { type: Type.STRING },
              oaScore: { type: Type.INTEGER },
              baseMatchScore: { type: Type.INTEGER },
              summary: { type: Type.STRING },
              skills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    importance: { type: Type.STRING },
                    importanceRank: { type: Type.INTEGER },
                    claimedLevel: { type: Type.STRING },
                    provedScore: { type: Type.INTEGER },
                    requiredScore: { type: Type.INTEGER },
                    verifiedLevel: { type: Type.STRING },
                    requiredLevel: { type: Type.STRING },
                    status: { type: Type.STRING },
                    evidence: { type: Type.STRING },
                    improvementTip: { type: Type.STRING },
                  },
                  required: [
                    'name',
                    'category',
                    'importance',
                    'importanceRank',
                    'claimedLevel',
                    'provedScore',
                    'requiredScore',
                    'verifiedLevel',
                    'requiredLevel',
                    'status',
                    'evidence',
                    'improvementTip',
                  ],
                },
              },
              improvements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              weeklyPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    weekRange: { type: Type.STRING },
                    startWeek: { type: Type.INTEGER },
                    endWeek: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    focusSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    allocatedHours: { type: Type.INTEGER },
                    learnItems: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          title: { type: Type.STRING },
                          platform: { type: Type.STRING },
                          url: { type: Type.STRING },
                          duration: { type: Type.STRING },
                          isFree: { type: Type.BOOLEAN },
                        },
                        required: ['id', 'title', 'platform', 'url', 'duration', 'isFree'],
                      },
                    },
                    buildProject: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        deliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
                      },
                      required: ['id', 'title', 'description', 'deliverables'],
                    },
                    checkpointAction: { type: Type.STRING },
                    checkpointLabel: { type: Type.STRING },
                    statusNote: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'weekRange',
                    'startWeek',
                    'endWeek',
                    'title',
                    'focusSkills',
                    'allocatedHours',
                    'learnItems',
                    'buildProject',
                    'checkpointAction',
                    'checkpointLabel',
                    'statusNote',
                  ],
                },
              },
              roadmap: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    phase: { type: Type.STRING },
                    skillName: { type: Type.STRING },
                    title: { type: Type.STRING },
                    platform: { type: Type.STRING },
                    url: { type: Type.STRING },
                    level: { type: Type.STRING },
                    isFree: { type: Type.BOOLEAN },
                    freeNote: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    type: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'phase',
                    'skillName',
                    'title',
                    'platform',
                    'url',
                    'level',
                    'isFree',
                    'freeNote',
                    'duration',
                    'type',
                    'reason',
                  ],
                },
              },
            },
            required: [
              'proofTaskScore',
              'proofTaskFeedback',
              'oaScore',
              'baseMatchScore',
              'summary',
              'skills',
              'improvements',
              'weeklyPlan',
              'roadmap',
            ],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        proofTaskScore?: number;
        proofTaskFeedback?: string;
        oaScore?: number;
        baseMatchScore?: number;
        summary?: string;
        skills?: EvaluatedSkill[];
        improvements?: string[];
        weeklyPlan?: unknown[];
        roadmap?: RoadmapItem[];
      };

      const cleanSkills: EvaluatedSkill[] = (parsed.skills || [])
        .slice(0, 25)
        .map((s, idx) => {
          const provedScore = clampScore(s.provedScore);
          const requiredScore = Math.max(40, Math.min(95, clampScore(s.requiredScore || 70)));
          return {
            name: String(s.name || '').slice(0, 80),
            category: String(s.category || 'Core').slice(0, 60),
            importance: normalizeImportance(s.importance),
            importanceRank: Math.max(1, Number(s.importanceRank) || idx + 1),
            claimedLevel: normalizeSkillLevel(s.claimedLevel === 'None' ? 'None' : s.claimedLevel),
            provedScore,
            requiredScore,
            verifiedLevel: normalizeSkillLevel(s.verifiedLevel === 'None' ? 'None' : s.verifiedLevel),
            requiredLevel: normalizeReqLevel(s.requiredLevel),
            status: (['Meets Requirement', 'Partial Gap', 'Missing'].includes(s.status)
              ? s.status
              : provedScore >= requiredScore
              ? 'Meets Requirement'
              : 'Partial Gap') as EvaluatedSkill['status'],
            evidence: String(s.evidence || '').slice(0, 320),
            improvementTip: String(s.improvementTip || '').slice(0, 300),
          };
        })
        .sort((a, b) => (a.importanceRank || 99) - (b.importanceRank || 99));

      const cleanImprovements: string[] = (parsed.improvements || [])
        .slice(0, 20)
        .map((item) => String(item).slice(0, 250));

      const cleanRoadmap: RoadmapItem[] = (parsed.roadmap || []).slice(0, 30).map((r, idx) => {
        const validPlatforms = ['Coursera', 'NPTEL', 'freeCodeCamp', 'YouTube', 'Project Milestone'];
        const platform = validPlatforms.includes(r.platform)
          ? (r.platform as RoadmapItem['platform'])
          : 'YouTube';
        return {
          id: String(r.id || `rm-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
          phase: String(r.phase || 'Phase 1: Core Foundations').slice(0, 80),
          skillName: String(r.skillName || '').slice(0, 80),
          title: String(r.title || '').slice(0, 140),
          platform,
          url: String(r.url || '#').slice(0, 300),
          level: normalizeReqLevel(r.level),
          isFree: Boolean(r.isFree),
          freeNote: String(r.freeNote || (r.isFree ? 'Free access' : 'Free to audit')).slice(0, 80),
          duration: String(r.duration || 'Self-paced').slice(0, 40),
          type: r.type === 'project' ? 'project' : 'course',
          reason: String(r.reason || '').slice(0, 220),
        };
      });

      const cleanWeeklyPlan = sanitizeWeeklyPlan(parsed.weeklyPlan, weeks, dailyHours);
      const proofTaskScore = clampScore(parsed.proofTaskScore);
      const combinedScore = clampScore(
        parsed.oaScore !== undefined ? parsed.oaScore : Math.round(quizPct * 0.55 + proofTaskScore * 0.45)
      );
      const baseMatchScore = clampScore(parsed.baseMatchScore);

      const evaluatedProofTask: ProofTaskPrompt | undefined = proofTask
        ? {
            ...proofTask,
            submittedCode: submittedCode.slice(0, 8000),
            timeSpentSeconds,
            timedOut,
            score: proofTaskScore,
            feedback: String(parsed.proofTaskFeedback || '').slice(0, 600),
          }
        : undefined;

      return res.json({
        oaScore: combinedScore,
        baseMatchScore,
        currentMatchScore: baseMatchScore,
        summary: String(parsed.summary || '').slice(0, 2400),
        skills: cleanSkills,
        improvements: cleanImprovements,
        weeklyPlan: cleanWeeklyPlan,
        roadmap: cleanRoadmap,
        proofTask: evaluatedProofTask,
      });
    } catch (err) {
      console.error('Error in /api/evaluate-test:', err);
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  // Generate focused Retest (Mini Quiz + New Proof Task) targeting remaining weak skills
  app.post('/api/retest-generate', async (req, res) => {
    try {
      const { assessment, weekLabel } = req.body as {
        assessment?: AssessmentRecord;
        weekLabel?: string;
      };
      if (!assessment || !Array.isArray(assessment.skills) || assessment.skills.length === 0) {
        return res.status(400).json({ error: 'Missing assessment context for retest.' });
      }

      const weakSkills = assessment.skills.filter((s) => s.status !== 'Meets Requirement');
      const focusSkills = weakSkills.length > 0 ? weakSkills : assessment.skills.slice(0, 3);

      const ai = getGeminiClient();
      const prompt = `You are creating a Retest checkpoint (${weekLabel || 'Progress Retest'}) for a student targeting "${assessment.jobTitle}" at "${assessment.companyName}".

CURRENT VERIFIED REALITY CHECK SCORES:
${JSON.stringify(
  assessment.skills.map((s) => ({
    name: s.name,
    importance: s.importance || 'Core Requirement',
    provedScore: s.provedScore ?? 40,
    requiredScore: s.requiredScore ?? 70,
    status: s.status,
    previousIssue: s.evidence,
  })),
  null,
  2
)}

TASK:
1. Generate exactly 5 targeted diagnostic questions focusing primarily on the weak/gap skills (${focusSkills.map((s) => s.name).join(', ')}). Include realistic edge cases and error handling scenarios.
2. Generate 1 fresh timed Practical Proof Task ('proofTask') specifically testing the weakest Must-Have / Core skills so the student can prove they fixed their previous errors!`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    skillName: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    codeSnippet: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['id', 'skillName', 'difficulty', 'prompt', 'options', 'correctIndex', 'explanation'],
                },
              },
              proofTask: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  skillNames: { type: Type.ARRAY, items: { type: Type.STRING } },
                  scenario: { type: Type.STRING },
                  requirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                  starterCode: { type: Type.STRING },
                  language: { type: Type.STRING },
                  timeLimitMinutes: { type: Type.INTEGER },
                },
                required: [
                  'id',
                  'title',
                  'skillNames',
                  'scenario',
                  'requirements',
                  'starterCode',
                  'language',
                  'timeLimitMinutes',
                ],
              },
            },
            required: ['questions', 'proofTask'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        questions?: OAQuestion[];
        proofTask?: ProofTaskPrompt;
      };

      const cleanQuestions: OAQuestion[] = (parsed.questions || []).slice(0, 6).map((q, idx) => ({
        id: String(q.id || `rq-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
        skillName: String(q.skillName || focusSkills[0]?.name || 'Core'),
        difficulty: normalizeReqLevel(q.difficulty),
        prompt: String(q.prompt || '').trim(),
        codeSnippet: q.codeSnippet ? String(q.codeSnippet).trim() : undefined,
        options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : ['A', 'B', 'C', 'D'],
        correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex) || 0)),
        explanation: String(q.explanation || '').trim(),
      }));

      const pt = parsed.proofTask;
      const cleanProofTask: ProofTaskPrompt = {
        id: String(pt?.id || `retest-proof-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, ''),
        title: String(pt?.title || 'Checkpoint Proof Task').slice(0, 140),
        skillNames: Array.isArray(pt?.skillNames)
          ? pt.skillNames.slice(0, 5).map(String)
          : focusSkills.slice(0, 2).map((s) => s.name),
        scenario: String(pt?.scenario || 'Complete this practical task to verify your skill growth.').slice(0, 1200),
        requirements: Array.isArray(pt?.requirements)
          ? pt.requirements.slice(0, 5).map((r) => String(r).slice(0, 220))
          : ['Handle valid input cleanly', 'Handle failure states gracefully'],
        starterCode: String(pt?.starterCode || '// Implement your solution here\n').slice(0, 6000),
        language: String(pt?.language || 'javascript').slice(0, 30),
        timeLimitMinutes: Math.max(5, Math.min(25, Number(pt?.timeLimitMinutes) || 12)),
      };

      return res.json({
        jobTitle: assessment.jobTitle,
        companyName: assessment.companyName,
        timeCommitmentWeeks: assessment.timeCommitmentWeeks || 6,
        hoursPerDay: assessment.hoursPerDay || 2,
        extractedRequiredSkills: assessment.skills.map((s) => ({
          name: s.name,
          category: s.category,
          importance: s.importance || 'Core Requirement',
          requiredLevel: s.requiredLevel,
          requiredScore: s.requiredScore ?? 70,
          resumeClaimedLevel: s.claimedLevel,
          weight: 5,
        })),
        questions: cleanQuestions,
        proofTask: cleanProofTask,
      });
    } catch (err) {
      console.error('Error in /api/retest-generate:', err);
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  // Grade Retest and Dynamically Re-balance Remaining GPS Roadmap
  app.post('/api/retest-evaluate', async (req, res) => {
    try {
      const {
        assessment,
        weekLabel,
        questions,
        userAnswers,
        proofTask,
        proofTaskSubmission,
      } = req.body as {
        assessment: AssessmentRecord;
        weekLabel?: string;
        questions: OAQuestion[];
        userAnswers: Record<string, number>;
        proofTask: ProofTaskPrompt;
        proofTaskSubmission?: {
          submittedCode: string;
          timeSpentSeconds: number;
          timedOut: boolean;
        };
      };

      if (!assessment || !Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: 'Missing retest payload.' });
      }

      let totalCorrect = 0;
      const skillPerf: Record<string, { total: number; correct: number }> = {};
      for (const q of questions) {
        const isCorrect = typeof userAnswers?.[q.id] === 'number' && userAnswers[q.id] === q.correctIndex;
        if (isCorrect) totalCorrect += 1;
        if (!skillPerf[q.skillName]) skillPerf[q.skillName] = { total: 0, correct: 0 };
        skillPerf[q.skillName].total += 1;
        if (isCorrect) skillPerf[q.skillName].correct += 1;
      }

      const retestQuizPct = Math.round((totalCorrect / questions.length) * 100);
      const submittedCode = String(proofTaskSubmission?.submittedCode || '').trim();
      const weeks = Math.max(1, Math.min(52, Math.round(assessment.timeCommitmentWeeks || 6)));
      const dailyHours = Math.max(0.5, Math.min(16, assessment.hoursPerDay || 2));

      const ai = getGeminiClient();
      const prompt = `You are re-evaluating a student on a Retest ("${weekLabel || 'Checkpoint Retest'}") for "${assessment.jobTitle}" and AUTOMATICALLY REBALANCING their Career GPS roadmap.

PREVIOUS REALITY CHECK SKILLS:
${JSON.stringify(assessment.skills, null, 2)}

RETEST QUIZ PERFORMANCE: ${retestQuizPct}% (${totalCorrect}/${questions.length} correct)
${JSON.stringify(skillPerf, null, 2)}

RETEST PRACTICAL PROOF TASK:
${JSON.stringify({ title: proofTask.title, skillNames: proofTask.skillNames, requirements: proofTask.requirements }, null, 2)}

SUBMITTED RETEST CODE:
"""
${submittedCode.slice(0, 8000) || '[Blank]'}
"""

TIME BUDGET: ${weeks} total weeks, ${dailyHours} hours/day.
CATALOG:
${JSON.stringify(getCatalogSummary(), null, 2)}

TASK:
1. Score the new proof task ('proofTaskScore' 0-100 and 'proofTaskFeedback').
2. Update EVERY skill in the student's Reality Check ('skills'):
   - Keep skills not covered in this retest at their previous 'provedScore' (or adjust conservatively if demonstrated in the proof task).
   - Update skills tested in this retest with their NEW honest 'provedScore' (0-100), updated 'status', updated 'evidence', and re-sort by 'importanceRank' (weakest Must-Haves ranked #1!).
3. Calculate the new 'currentMatchScore' (0-100) and new 'oaScore' (0-100).
4. Write a clear 'adjustmentSummary' explaining how scores changed (e.g. "APIs rose from 20% to 55%. Remaining weeks shifted to focus on edge-case error handling and combined project.")
5. Output an updated 'weeklyPlan' (re-allocating remaining study time toward whichever skills are STILL below requiredScore!) and updated 'improvements'.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              proofTaskScore: { type: Type.INTEGER },
              proofTaskFeedback: { type: Type.STRING },
              oaScore: { type: Type.INTEGER },
              currentMatchScore: { type: Type.INTEGER },
              summary: { type: Type.STRING },
              adjustmentSummary: { type: Type.STRING },
              skills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    importance: { type: Type.STRING },
                    importanceRank: { type: Type.INTEGER },
                    claimedLevel: { type: Type.STRING },
                    provedScore: { type: Type.INTEGER },
                    requiredScore: { type: Type.INTEGER },
                    verifiedLevel: { type: Type.STRING },
                    requiredLevel: { type: Type.STRING },
                    status: { type: Type.STRING },
                    evidence: { type: Type.STRING },
                    improvementTip: { type: Type.STRING },
                  },
                  required: [
                    'name',
                    'category',
                    'importance',
                    'importanceRank',
                    'claimedLevel',
                    'provedScore',
                    'requiredScore',
                    'verifiedLevel',
                    'requiredLevel',
                    'status',
                    'evidence',
                    'improvementTip',
                  ],
                },
              },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              weeklyPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    weekRange: { type: Type.STRING },
                    startWeek: { type: Type.INTEGER },
                    endWeek: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    focusSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    allocatedHours: { type: Type.INTEGER },
                    learnItems: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          title: { type: Type.STRING },
                          platform: { type: Type.STRING },
                          url: { type: Type.STRING },
                          duration: { type: Type.STRING },
                          isFree: { type: Type.BOOLEAN },
                        },
                        required: ['id', 'title', 'platform', 'url', 'duration', 'isFree'],
                      },
                    },
                    buildProject: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        deliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
                      },
                      required: ['id', 'title', 'description', 'deliverables'],
                    },
                    checkpointAction: { type: Type.STRING },
                    checkpointLabel: { type: Type.STRING },
                    statusNote: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'weekRange',
                    'startWeek',
                    'endWeek',
                    'title',
                    'focusSkills',
                    'allocatedHours',
                    'learnItems',
                    'buildProject',
                    'checkpointAction',
                    'checkpointLabel',
                    'statusNote',
                  ],
                },
              },
            },
            required: [
              'proofTaskScore',
              'proofTaskFeedback',
              'oaScore',
              'currentMatchScore',
              'summary',
              'adjustmentSummary',
              'skills',
              'improvements',
              'weeklyPlan',
            ],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        proofTaskScore?: number;
        proofTaskFeedback?: string;
        oaScore?: number;
        currentMatchScore?: number;
        summary?: string;
        adjustmentSummary?: string;
        skills?: EvaluatedSkill[];
        improvements?: string[];
        weeklyPlan?: unknown[];
      };

      const prevSkillMap = new Map(assessment.skills.map((s) => [s.name.toLowerCase(), s]));
      const cleanSkills: EvaluatedSkill[] = (parsed.skills || [])
        .slice(0, 25)
        .map((s, idx) => {
          const provedScore = clampScore(s.provedScore);
          const requiredScore = Math.max(40, Math.min(95, clampScore(s.requiredScore || 70)));
          return {
            name: String(s.name || '').slice(0, 80),
            category: String(s.category || 'Core').slice(0, 60),
            importance: normalizeImportance(s.importance),
            importanceRank: Math.max(1, Number(s.importanceRank) || idx + 1),
            claimedLevel: normalizeSkillLevel(s.claimedLevel === 'None' ? 'None' : s.claimedLevel),
            provedScore,
            requiredScore,
            verifiedLevel: normalizeSkillLevel(s.verifiedLevel === 'None' ? 'None' : s.verifiedLevel),
            requiredLevel: normalizeReqLevel(s.requiredLevel),
            status: (['Meets Requirement', 'Partial Gap', 'Missing'].includes(s.status)
              ? s.status
              : provedScore >= requiredScore
              ? 'Meets Requirement'
              : 'Partial Gap') as EvaluatedSkill['status'],
            evidence: String(s.evidence || '').slice(0, 320),
            improvementTip: String(s.improvementTip || '').slice(0, 300),
          };
        })
        .sort((a, b) => (a.importanceRank || 99) - (b.importanceRank || 99));

      const deltas = cleanSkills
        .map((s) => {
          const prev = prevSkillMap.get(s.name.toLowerCase());
          return {
            skillName: s.name,
            beforeScore: prev?.provedScore ?? 40,
            afterScore: s.provedScore ?? 50,
            requiredScore: s.requiredScore ?? 70,
          };
        })
        .slice(0, 8);

      const newMatchScore = clampScore(parsed.currentMatchScore);
      const newOaScore = clampScore(parsed.oaScore);
      const retestEntry: RetestEntry = {
        id: `retest-${Date.now()}`,
        takenAtMs: Date.now(),
        weekLabel: String(weekLabel || 'Progress Retest').slice(0, 60),
        overallScoreBefore: assessment.currentMatchScore,
        overallScoreAfter: newMatchScore,
        skillDeltas: deltas,
        adjustmentSummary: String(
          parsed.adjustmentSummary || 'Roadmap rebalanced based on your updated skill scores.'
        ).slice(0, 350),
      };

      const cleanWeeklyPlan = sanitizeWeeklyPlan(parsed.weeklyPlan, weeks, dailyHours);
      const cleanImprovements = (parsed.improvements || [])
        .slice(0, 20)
        .map((i) => String(i).slice(0, 250));

      return res.json({
        oaScore: newOaScore,
        currentMatchScore: newMatchScore,
        summary: String(parsed.summary || assessment.summary).slice(0, 2400),
        skills: cleanSkills,
        improvements: cleanImprovements,
        weeklyPlan: cleanWeeklyPlan,
        proofTask: {
          ...proofTask,
          submittedCode: submittedCode.slice(0, 8000),
          timeSpentSeconds: Number(proofTaskSubmission?.timeSpentSeconds || 0),
          timedOut: Boolean(proofTaskSubmission?.timedOut),
          score: clampScore(parsed.proofTaskScore),
          feedback: String(parsed.proofTaskFeedback || '').slice(0, 600),
        },
        retestEntry,
      });
    } catch (err) {
      console.error('Error in /api/retest-evaluate:', err);
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  // Custom Student Account Registration
  app.post('/api/auth/register', (req, res) => {
    const body = req.body as {
      username?: string;
      email?: string;
      password?: string;
      age?: number | string;
      qualification?: string;
      experience?: string;
      studentStatus?: string;
      resumeText?: string;
    };

    const username = String(body.username || '').trim().slice(0, 60);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const password = String(body.password || '');
    const age = Number(body.age);
    const qualification = String(body.qualification || '').trim().slice(0, 120);
    const experience = String(body.experience || '').trim().slice(0, 80);
    const studentStatus = String(body.studentStatus || '').trim().slice(0, 60);
    const resumeText = String(body.resumeText || '').slice(0, 20000);

    if (username.length < 2) {
      return res.status(400).json({ error: 'Username must be at least 2 characters.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    }
    if (!Number.isInteger(age) || age < 13 || age > 100) {
      return res.status(400).json({ error: 'Please enter a valid age between 13 and 100.' });
    }
    if (!qualification || !experience || !studentStatus) {
      return res.status(400).json({ error: 'Qualification, experience, and student status are required.' });
    }

    const accounts = readAccounts();
    const conflict = accounts.find(
      (a) => a.email === email || a.username.toLowerCase() === username.toLowerCase()
    );
    if (conflict) {
      return res.status(409).json({ error: 'An account with that email or username already exists.' });
    }

    const now = Date.now();
    const newAccount: StoredAccount = {
      uid: `acct_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`,
      username,
      email,
      passwordHash: hashPassword(password),
      age,
      qualification,
      experience,
      studentStatus,
      resumeText,
      assessments: [],
      createdAtMs: now,
      updatedAtMs: now,
    };

    accounts.push(newAccount);
    writeAccounts(accounts);

    const token = createBearerToken(newAccount.uid, newAccount.email);
    return res.status(201).json({
      token,
      user: sanitizeAccountResponse(newAccount),
      assessments: newAccount.assessments,
    });
  });

  // Custom Student Account Login
  app.post('/api/auth/login', (req, res) => {
    const body = req.body as { identifier?: string; password?: string };
    const identifier = String(body.identifier || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Please enter both username/email and password.' });
    }

    const accounts = readAccounts();
    const account = accounts.find(
      (a) => a.email === identifier || a.username.toLowerCase() === identifier
    );
    if (!account || !verifyPassword(password, account.passwordHash)) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const token = createBearerToken(account.uid, account.email);
    return res.json({
      token,
      user: sanitizeAccountResponse(account),
      assessments: account.assessments,
    });
  });

  // Hydrate authenticated custom student account across page refreshes
  app.get('/api/auth/me', requireBearerAuth, (req: AuthedRequest, res) => {
    const accounts = readAccounts();
    const account = accounts.find((a) => a.uid === req.authUid);
    if (!account) {
      return res.status(404).json({ error: 'Account session expired or not found.' });
    }
    return res.json({
      user: sanitizeAccountResponse(account),
      assessments: account.assessments,
    });
  });

  // Update Custom Account Profile / Resume
  app.put('/api/auth/profile', requireBearerAuth, (req: AuthedRequest, res) => {
    const body = req.body as {
      username?: string;
      age?: number;
      qualification?: string;
      experience?: string;
      studentStatus?: string;
      resumeText?: string;
    };

    const accounts = readAccounts();
    const idx = accounts.findIndex((a) => a.uid === req.authUid);
    if (idx === -1) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const acct = accounts[idx];
    if (typeof body.username === 'string' && body.username.trim().length >= 2) {
      acct.username = body.username.trim().slice(0, 60);
    }
    if (typeof body.age === 'number' && Number.isInteger(body.age) && body.age >= 13 && body.age <= 100) {
      acct.age = body.age;
    }
    if (typeof body.qualification === 'string' && body.qualification.trim()) {
      acct.qualification = body.qualification.trim().slice(0, 120);
    }
    if (typeof body.experience === 'string' && body.experience.trim()) {
      acct.experience = body.experience.trim().slice(0, 80);
    }
    if (typeof body.studentStatus === 'string' && body.studentStatus.trim()) {
      acct.studentStatus = body.studentStatus.trim().slice(0, 60);
    }
    if (typeof body.resumeText === 'string') {
      acct.resumeText = body.resumeText.slice(0, 20000);
    }
    acct.updatedAtMs = Date.now();
    accounts[idx] = acct;
    writeAccounts(accounts);

    return res.json({ user: sanitizeAccountResponse(acct) });
  });

  // Save Assessment for Custom Account (Upsert)
  app.post('/api/auth/assessments', requireBearerAuth, (req: AuthedRequest, res) => {
    const record = req.body as AssessmentRecord;
    if (!record || !record.id || !record.jobTitle) {
      return res.status(400).json({ error: 'Invalid assessment payload.' });
    }
    const accounts = readAccounts();
    const idx = accounts.findIndex((a) => a.uid === req.authUid);
    if (idx === -1) return res.status(404).json({ error: 'Account not found.' });

    const cleanRecord: AssessmentRecord = {
      ...record,
      ownerId: accounts[idx].uid,
    };
    const filtered = accounts[idx].assessments.filter((a) => a.id !== cleanRecord.id);
    accounts[idx].assessments = [cleanRecord, ...filtered].slice(0, 25);
    accounts[idx].updatedAtMs = Date.now();
    writeAccounts(accounts);

    return res.status(201).json({ assessment: cleanRecord });
  });

  // Update Assessment Progress, Pace Schedule, or Retest Recalibration for Custom Account
  app.patch('/api/auth/assessments/:id', requireBearerAuth, (req: AuthedRequest, res) => {
    const { id } = req.params;
    const body = req.body as Partial<AssessmentRecord>;
    const accounts = readAccounts();
    const idx = accounts.findIndex((a) => a.uid === req.authUid);
    if (idx === -1) return res.status(404).json({ error: 'Account not found.' });

    const aIdx = accounts[idx].assessments.findIndex((a) => a.id === id);
    if (aIdx === -1) return res.status(404).json({ error: 'Assessment not found.' });

    const target = accounts[idx].assessments[aIdx];
    if (Array.isArray(body.completedTaskIds)) {
      target.completedTaskIds = body.completedTaskIds.slice(0, 60).map(String);
    }
    if (typeof body.currentMatchScore === 'number') {
      target.currentMatchScore = clampScore(body.currentMatchScore);
    }
    if (typeof body.oaScore === 'number') {
      target.oaScore = clampScore(body.oaScore);
    }
    if (typeof body.timeCommitmentWeeks === 'number') {
      target.timeCommitmentWeeks = Math.max(1, Math.min(52, Math.round(body.timeCommitmentWeeks)));
    }
    if (typeof body.hoursPerDay === 'number') {
      target.hoursPerDay = Math.max(0.5, Math.min(16, body.hoursPerDay));
    }
    if (typeof body.summary === 'string') {
      target.summary = body.summary.slice(0, 2500);
    }
    if (Array.isArray(body.skills)) {
      target.skills = body.skills.slice(0, 25);
    }
    if (Array.isArray(body.improvements)) {
      target.improvements = body.improvements.slice(0, 20);
    }
    if (Array.isArray(body.weeklyPlan)) {
      target.weeklyPlan = body.weeklyPlan.slice(0, 24);
    }
    if (body.proofTask && typeof body.proofTask === 'object') {
      target.proofTask = body.proofTask;
    }
    if (Array.isArray(body.retestHistory)) {
      target.retestHistory = body.retestHistory.slice(0, 25);
    }

    target.updatedAtMs = Date.now();
    accounts[idx].assessments[aIdx] = target;
    writeAccounts(accounts);

    return res.json({ assessment: target });
  });

  // Delete Assessment for Custom Account
  app.delete('/api/auth/assessments/:id', requireBearerAuth, (req: AuthedRequest, res) => {
    const { id } = req.params;
    const accounts = readAccounts();
    const idx = accounts.findIndex((a) => a.uid === req.authUid);
    if (idx === -1) return res.status(404).json({ error: 'Account not found.' });

    accounts[idx].assessments = accounts[idx].assessments.filter((a) => a.id !== id);
    writeAccounts(accounts);
    return res.json({ ok: true });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillGrout server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
