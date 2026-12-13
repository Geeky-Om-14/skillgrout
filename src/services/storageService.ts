import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import { BLUEPRINT_LIMITS, type AssessmentRecord, type UserProfileRecord } from '../types.ts';

const LOCAL_ASSESSMENTS_KEY = 'skillgrout_assessments_v1';
const LEGACY_ASSESSMENTS_KEY = 'skillcheck_assessments_v1';
const LOCAL_RESUME_KEY = 'skillgrout_resume_draft_v1';
const LEGACY_RESUME_KEY = 'skillcheck_resume_draft_v1';
const SESSION_TOKEN_KEY = 'skillgrout_session_token';

function isPlainObject(val: unknown): val is Record<string, unknown> {
  if (!val || typeof val !== 'object') return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined) continue;
      out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  if (typeof value === 'number' && Number.isNaN(value)) {
    return 0 as unknown as T;
  }
  return value;
}

export function loadSessionToken(): string | null {
  try {
    return sessionStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveSessionToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function loadLocalResume(): string {
  try {
    return (
      localStorage.getItem(LOCAL_RESUME_KEY) ||
      localStorage.getItem(LEGACY_RESUME_KEY) ||
      ''
    );
  } catch {
    return '';
  }
}

export function saveLocalResume(resumeText: string): void {
  try {
    localStorage.setItem(
      LOCAL_RESUME_KEY,
      resumeText.slice(0, BLUEPRINT_LIMITS.RESUME_MAX)
    );
  } catch {
    // Ignore quota errors
  }
}

export function loadLocalAssessments(): AssessmentRecord[] {
  try {
    const raw =
      localStorage.getItem(LOCAL_ASSESSMENTS_KEY) ||
      localStorage.getItem(LEGACY_ASSESSMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalAssessments(list: AssessmentRecord[]): void {
  try {
    localStorage.setItem(LOCAL_ASSESSMENTS_KEY, JSON.stringify(list.slice(0, 25)));
  } catch {
    // Ignore quota errors
  }
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return (cleaned || `id_${Date.now()}`).slice(0, 128);
}

function clampInt(val: unknown, min = 0, max = 100): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function clampHours(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 2;
  return Math.max(0.5, Math.min(16, Math.round(n * 2) / 2));
}

export async function ensureUserProfile(
  user: User,
  resumeText = ''
): Promise<UserProfileRecord> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeDisplayName = (
    user.displayName ||
    user.email?.split('@')[0] ||
    'Candidate'
  ).slice(0, 120);
  const safeEmail = (user.email || '').slice(0, 200);
  const safeResume = resumeText.slice(0, BLUEPRINT_LIMITS.RESUME_MAX);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || safeDisplayName),
        email: String(data.email || safeEmail),
        resumeText: String(data.resumeText || ''),
        age: typeof data.age === 'number' ? data.age : undefined,
        qualification:
          typeof data.qualification === 'string' ? data.qualification : undefined,
        experience: typeof data.experience === 'string' ? data.experience : undefined,
        studentStatus:
          typeof data.studentStatus === 'string' ? data.studentStatus : undefined,
      };
    }

    await setDoc(ref, {
      uid: user.uid,
      displayName: safeDisplayName,
      email: safeEmail,
      resumeText: safeResume,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: user.uid,
      displayName: safeDisplayName,
      email: safeEmail,
      resumeText: safeResume,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function saveUserResumeToCloud(
  user: User,
  resumeText: string
): Promise<void> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const clipped = resumeText.slice(0, BLUEPRINT_LIMITS.RESUME_MAX);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        resumeText: clipped,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName: (
          user.displayName ||
          user.email?.split('@')[0] ||
          'Candidate'
        ).slice(0, 120),
        email: (user.email || '').slice(0, 200),
        resumeText: clipped,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveUserProfileDetailsToCloud(
  user: User,
  details: {
    displayName: string;
    age?: number;
    qualification?: string;
    experience?: string;
    studentStatus?: string;
  }
): Promise<void> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeDisplayName = (details.displayName || 'Candidate').trim().slice(0, 120);

  const optionalFields: Record<string, unknown> = {};
  if (
    typeof details.age === 'number' &&
    Number.isInteger(details.age) &&
    details.age >= 13 &&
    details.age <= 100
  ) {
    optionalFields.age = details.age;
  }
  if (details.qualification) {
    optionalFields.qualification = details.qualification.slice(0, 120);
  }
  if (details.experience) {
    optionalFields.experience = details.experience.slice(0, 80);
  }
  if (details.studentStatus) {
    optionalFields.studentStatus = details.studentStatus.slice(0, 60);
  }

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: safeDisplayName,
        ...optionalFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName: safeDisplayName,
        email: (user.email || '').slice(0, 200),
        resumeText: loadLocalResume(),
        ...optionalFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function loadCloudAssessments(uid: string): Promise<AssessmentRecord[]> {
  const collectionPath = `users/${uid}/assessments`;
  try {
    const q = query(
      collection(db, collectionPath),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    const results: AssessmentRecord[] = [];

    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const createdAtMs =
        typeof data.createdAt?.toMillis === 'function'
          ? data.createdAt.toMillis()
          : Date.now();
      const updatedAtMs =
        typeof data.updatedAt?.toMillis === 'function'
          ? data.updatedAt.toMillis()
          : createdAtMs;

      results.push({
        id: String(data.id || docSnap.id),
        ownerId: String(data.ownerId || uid),
        jobTitle: String(data.jobTitle || 'Target Role'),
        companyName: String(data.companyName || ''),
        jobDescription: String(data.jobDescription || ''),
        resumeSnapshot: String(data.resumeSnapshot || ''),
        timeCommitmentWeeks:
          typeof data.timeCommitmentWeeks === 'number' ? data.timeCommitmentWeeks : 6,
        hoursPerDay: typeof data.hoursPerDay === 'number' ? data.hoursPerDay : 2,
        oaScore: clampInt(data.oaScore),
        baseMatchScore: clampInt(data.baseMatchScore),
        currentMatchScore: clampInt(data.currentMatchScore),
        summary: String(data.summary || ''),
        skills: Array.isArray(data.skills) ? data.skills : [],
        improvements: Array.isArray(data.improvements) ? data.improvements : [],
        roadmap: Array.isArray(data.roadmap) ? data.roadmap : [],
        weeklyPlan: Array.isArray(data.weeklyPlan) ? data.weeklyPlan : [],
        proofTask:
          data.proofTask && typeof data.proofTask === 'object' ? data.proofTask : undefined,
        retestHistory: Array.isArray(data.retestHistory) ? data.retestHistory : [],
        completedTaskIds: Array.isArray(data.completedTaskIds)
          ? data.completedTaskIds
          : [],
        createdAtMs,
        updatedAtMs,
      });
    });

    results.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionPath);
  }
}

export async function saveAssessmentToCloud(
  user: User,
  record: AssessmentRecord
): Promise<void> {
  await ensureUserProfile(user, record.resumeSnapshot);

  const safeId = sanitizeId(record.id);
  const docPath = `users/${user.uid}/assessments/${safeId}`;
  const ref = doc(db, 'users', user.uid, 'assessments', safeId);

  const cleanSkills = stripUndefinedDeep(record.skills.slice(0, BLUEPRINT_LIMITS.SKILLS_MAX));
  const cleanImprovements = record.improvements
    .slice(0, BLUEPRINT_LIMITS.IMPROVEMENTS_MAX)
    .map((s) => String(s).slice(0, 250));
  const cleanRoadmap = stripUndefinedDeep(
    record.roadmap.slice(0, BLUEPRINT_LIMITS.ROADMAP_MAX)
  );
  const cleanWeeklyPlan = stripUndefinedDeep(
    (record.weeklyPlan || []).slice(0, BLUEPRINT_LIMITS.WEEKLY_PLAN_MAX)
  );
  const cleanCompleted = record.completedTaskIds
    .slice(0, BLUEPRINT_LIMITS.COMPLETED_TASKS_MAX)
    .map((id) => String(id).slice(0, 128));
  const cleanRetests = stripUndefinedDeep(
    (record.retestHistory || []).slice(0, BLUEPRINT_LIMITS.RETEST_HISTORY_MAX)
  );
  const cleanProofTask = record.proofTask
    ? stripUndefinedDeep(record.proofTask)
    : undefined;

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const updatePayload: Record<string, unknown> = {
        oaScore: clampInt(record.oaScore),
        baseMatchScore: clampInt(record.baseMatchScore),
        currentMatchScore: clampInt(record.currentMatchScore),
        summary: record.summary.slice(0, BLUEPRINT_LIMITS.SUMMARY_MAX),
        skills: cleanSkills,
        improvements: cleanImprovements,
        roadmap: cleanRoadmap,
        weeklyPlan: cleanWeeklyPlan,
        retestHistory: cleanRetests,
        completedTaskIds: cleanCompleted,
        updatedAt: serverTimestamp(),
      };
      if (cleanProofTask) {
        updatePayload.proofTask = cleanProofTask;
      }
      await updateDoc(ref, updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        id: safeId,
        ownerId: user.uid,
        jobTitle: (record.jobTitle || 'Target Role').slice(
          0,
          BLUEPRINT_LIMITS.JOB_TITLE_MAX
        ),
        companyName: (record.companyName || '').slice(
          0,
          BLUEPRINT_LIMITS.COMPANY_NAME_MAX
        ),
        jobDescription: record.jobDescription.slice(0, BLUEPRINT_LIMITS.JD_MAX),
        resumeSnapshot: record.resumeSnapshot.slice(0, BLUEPRINT_LIMITS.RESUME_MAX),
        timeCommitmentWeeks: clampInt(record.timeCommitmentWeeks ?? 6, 1, 52),
        hoursPerDay: clampHours(record.hoursPerDay ?? 2),
        oaScore: clampInt(record.oaScore),
        baseMatchScore: clampInt(record.baseMatchScore),
        currentMatchScore: clampInt(record.currentMatchScore),
        summary: record.summary.slice(0, BLUEPRINT_LIMITS.SUMMARY_MAX),
        skills: cleanSkills,
        improvements: cleanImprovements,
        roadmap: cleanRoadmap,
        weeklyPlan: cleanWeeklyPlan,
        retestHistory: cleanRetests,
        completedTaskIds: cleanCompleted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanProofTask) {
        createPayload.proofTask = cleanProofTask;
      }
      await setDoc(ref, createPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function updateAssessmentProgressInCloud(
  uid: string,
  assessmentId: string,
  completedTaskIds: string[],
  currentMatchScore: number,
  schedulePatch?: {
    timeCommitmentWeeks?: number;
    hoursPerDay?: number;
    weeklyPlan?: AssessmentRecord['weeklyPlan'];
  }
): Promise<void> {
  const safeId = sanitizeId(assessmentId);
  const docPath = `users/${uid}/assessments/${safeId}`;
  const ref = doc(db, 'users', uid, 'assessments', safeId);

  const payload: Record<string, unknown> = {
    completedTaskIds: completedTaskIds
      .slice(0, BLUEPRINT_LIMITS.COMPLETED_TASKS_MAX)
      .map((id) => String(id).slice(0, 128)),
    currentMatchScore: clampInt(currentMatchScore),
    updatedAt: serverTimestamp(),
  };

  if (schedulePatch) {
    if (typeof schedulePatch.timeCommitmentWeeks === 'number') {
      payload.timeCommitmentWeeks = clampInt(
        schedulePatch.timeCommitmentWeeks,
        1,
        52
      );
    }
    if (typeof schedulePatch.hoursPerDay === 'number') {
      payload.hoursPerDay = clampHours(schedulePatch.hoursPerDay);
    }
    if (Array.isArray(schedulePatch.weeklyPlan)) {
      payload.weeklyPlan = stripUndefinedDeep(
        schedulePatch.weeklyPlan.slice(0, BLUEPRINT_LIMITS.WEEKLY_PLAN_MAX)
      );
    }
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteAssessmentFromCloud(
  uid: string,
  assessmentId: string
): Promise<void> {
  const safeId = sanitizeId(assessmentId);
  const docPath = `users/${uid}/assessments/${safeId}`;
  const ref = doc(db, 'users', uid, 'assessments', safeId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
