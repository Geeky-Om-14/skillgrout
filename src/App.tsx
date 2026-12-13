import React, { useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
  Compass,
  GitCompare,
  LayoutDashboard,
  LogIn,
  UserCheck,
} from 'lucide-react';
import { auth, googleProvider } from './firebase.ts';
import {
  deleteAssessmentFromCloud,
  ensureUserProfile,
  loadCloudAssessments,
  loadLocalAssessments,
  loadLocalResume,
  loadSessionToken,
  saveAssessmentToCloud,
  saveLocalAssessments,
  saveLocalResume,
  saveSessionToken,
  saveUserProfileDetailsToCloud,
  saveUserResumeToCloud,
  updateAssessmentProgressInCloud,
} from './services/storageService.ts';
import { SAMPLE_JOBS } from './data/samplePresets.ts';
import type {
  AssessmentRecord,
  CustomAccountUser,
  GeneratedTestPayload,
  OAQuestion,
  ProofTaskPrompt,
  RetestEntry,
  RoadmapItem,
  WeeklyPlanItem,
} from './types.ts';
import { LandingOverviewPage } from './components/LandingOverviewPage.tsx';
import { EmployabilityDashboard } from './components/EmployabilityDashboard.tsx';
import { ResumeSkillsPage } from './components/ResumeSkillsPage.tsx';
import { TargetJobPage } from './components/TargetJobPage.tsx';
import {
  MockTestStage,
  type ProofTaskSubmission,
} from './components/MockTestStage.tsx';
import { SkillGapReport } from './components/SkillGapReport.tsx';
import { RoadmapGPSView } from './components/RoadmapGPSView.tsx';
import { CompareJobsView } from './components/CompareJobsView.tsx';
import { CourseCatalogView } from './components/CourseCatalogView.tsx';
import { AuthPage } from './components/AuthPage.tsx';
import { PixelTrailOverlay } from './components/PixelTrailOverlay.tsx';
import { DinoButton } from './components/DinoButton.tsx';
import { BrandLogo } from './components/BrandLogo.tsx';
import { Footer, type FooterPageTarget } from './components/Footer.tsx';

type ActivePage = FooterPageTarget;

function countTotalRoadmapTasks(record: AssessmentRecord): number {
  const uniqueIds = new Set<string>();
  for (const r of record.roadmap) uniqueIds.add(r.id);
  for (const wk of record.weeklyPlan || []) {
    for (const li of wk.learnItems) uniqueIds.add(li.id);
    uniqueIds.add(wk.buildProject.id);
  }
  return Math.max(1, uniqueIds.size);
}

function recalculateMatchScore(
  record: AssessmentRecord,
  completedIds: string[]
): number {
  const totalTasks = countTotalRoadmapTasks(record);
  const completedCount = Math.min(totalTasks, completedIds.length);
  const ratio = completedCount / totalTasks;
  const maxBoost = Math.max(0, 98 - record.baseMatchScore);
  return Math.min(100, Math.round(record.baseMatchScore + ratio * maxBoost));
}

function rescaleWeeklyPlan(
  plan: WeeklyPlanItem[] | undefined,
  newWeeks: number,
  newHoursPerDay: number
): WeeklyPlanItem[] {
  const list = plan || [];
  if (list.length === 0) return [];
  const totalTargetHours = Math.max(7, Math.round(newWeeks * 7 * newHoursPerDay));
  const oldTotalHours = Math.max(
    1,
    list.reduce((sum, w) => sum + (w.allocatedHours || 8), 0)
  );
  const spanPerBlock = Math.max(1, Math.floor(newWeeks / list.length));

  return list.map((wk, idx) => {
    const startWeek = Math.min(newWeeks, idx * spanPerBlock + 1);
    const endWeek =
      idx === list.length - 1
        ? newWeeks
        : Math.max(startWeek, Math.min(newWeeks, (idx + 1) * spanPerBlock));
    const share = (wk.allocatedHours || 8) / oldTotalHours;
    const allocatedHours = Math.max(2, Math.round(share * totalTargetHours));

    return {
      ...wk,
      startWeek,
      endWeek,
      weekRange:
        startWeek === endWeek ? `Week ${startWeek}` : `Weeks ${startWeek}–${endWeek}`,
      allocatedHours,
      statusNote: `Recalibrated for ${newWeeks}-week / ${newHoursPerDay} hrs-per-day pace.`,
    };
  });
}

export function App() {
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [customUser, setCustomUser] = useState<CustomAccountUser | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(() =>
    loadSessionToken()
  );
  const [authReady, setAuthReady] = useState(false);
  const [isAuthBusy, setIsAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [cloudProfileDetails, setCloudProfileDetails] = useState<{
    displayName: string;
    age?: number;
    qualification?: string;
    experience?: string;
    studentStatus?: string;
  } | null>(null);

  const [resumeText, setResumeText] = useState<string>(() => loadLocalResume());
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [timeCommitmentWeeks, setTimeCommitmentWeeks] = useState<number>(6);
  const [hoursPerDay, setHoursPerDay] = useState<number>(2);

  const [assessments, setAssessments] = useState<AssessmentRecord[]>(() =>
    loadLocalAssessments()
  );
  const [activeAssessmentId, setActiveAssessmentId] = useState<string | null>(null);

  const [activeTest, setActiveTest] = useState<GeneratedTestPayload | null>(null);
  const [retestContext, setRetestContext] = useState<{
    assessmentId: string;
    weekLabel: string;
  } | null>(null);
  const [testAnswers, setTestAnswers] = useState<Record<string, number>>({});
  const [isGeneratingTest, setIsGeneratingTest] = useState(false);
  const [isGeneratingRetest, setIsGeneratingRetest] = useState(false);
  const [isEvaluatingTest, setIsEvaluatingTest] = useState(false);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const resumeSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate custom student session across page refreshes
  useEffect(() => {
    const token = loadSessionToken();
    if (!token) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          saveSessionToken(null);
          if (!cancelled) setSessionToken(null);
          return;
        }
        const data = (await res.json()) as {
          user: CustomAccountUser;
          assessments: AssessmentRecord[];
        };
        if (cancelled) return;

        setCustomUser(data.user);
        setSessionToken(token);
        if (data.user.resumeText) {
          setResumeText(data.user.resumeText);
          saveLocalResume(data.user.resumeText);
        }
        if (Array.isArray(data.assessments) && data.assessments.length > 0) {
          setAssessments(data.assessments);
          saveLocalAssessments(data.assessments);
          setActiveAssessmentId((prev) => prev || data.assessments[0].id);
        }
      } catch {
        // Keep local fallback intact on transient network failure
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Firebase auth observer & cloud data hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setFirebaseUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setCloudProfileDetails(null);
        return;
      }

      try {
        const profile = await ensureUserProfile(nextUser, loadLocalResume());
        setCloudProfileDetails({
          displayName: profile.displayName,
          age: profile.age,
          qualification: profile.qualification,
          experience: profile.experience,
          studentStatus: profile.studentStatus,
        });
        if (profile.resumeText && profile.resumeText.trim().length > 0) {
          setResumeText(profile.resumeText);
          saveLocalResume(profile.resumeText);
        }

        const cloudList = await loadCloudAssessments(nextUser.uid);
        if (cloudList.length > 0) {
          setAssessments(cloudList);
          saveLocalAssessments(cloudList);
          setActiveAssessmentId((prev) => prev || cloudList[0].id);
        }
        setSyncNotice(null);
      } catch (err) {
        setSyncNotice(
          err instanceof Error
            ? 'Cloud Firestore sync hit a permission or network issue — local browser backup remains active.'
            : 'Cloud sync unavailable right now.'
        );
      }
    });

    return () => unsubscribe();
  }, []);

  // Ensure an activeAssessmentId stays selected when assessments exist
  useEffect(() => {
    if (assessments.length === 0) {
      if (activeAssessmentId !== null) setActiveAssessmentId(null);
      return;
    }
    const exists = assessments.some((a) => a.id === activeAssessmentId);
    if (!exists) {
      setActiveAssessmentId(assessments[0].id);
    }
  }, [assessments, activeAssessmentId]);

  const activeAssessment =
    assessments.find((a) => a.id === activeAssessmentId) || assessments[0] || null;

  const handleResumeChange = (nextText: string) => {
    setResumeText(nextText);
    saveLocalResume(nextText);

    if (resumeSaveTimer.current) {
      clearTimeout(resumeSaveTimer.current);
    }
    resumeSaveTimer.current = setTimeout(() => {
      if (firebaseUser) {
        saveUserResumeToCloud(firebaseUser, nextText).catch(() => {
          setSyncNotice('Could not sync resume draft to Cloud Firestore.');
        });
      } else if (customUser && sessionToken) {
        fetch('/api/auth/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({ resumeText: nextText }),
        }).catch(() => {
          setSyncNotice('Could not sync resume draft to your Student Account.');
        });
      }
    }, 1100);
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setCustomUser(null);
      setSessionToken(null);
      saveSessionToken(null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleCustomRegister = async (payload: {
    username: string;
    email: string;
    password: string;
    age: number;
    qualification: string;
    experience: string;
    studentStatus: string;
    resumeText: string;
  }) => {
    setAuthError(null);
    setIsAuthBusy(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: CustomAccountUser;
        assessments?: AssessmentRecord[];
        error?: string;
      };
      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'Could not create student account.');
      }

      setCustomUser(data.user);
      setSessionToken(data.token);
      saveSessionToken(data.token);

      if (Array.isArray(data.assessments) && data.assessments.length > 0) {
        setAssessments(data.assessments);
        saveLocalAssessments(data.assessments);
      } else if (assessments.length > 0) {
        // Persist existing local assessments into the newly created account
        for (const item of assessments.slice(0, 10)) {
          await fetch('/api/auth/assessments', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${data.token}`,
            },
            body: JSON.stringify(item),
          });
        }
      }
      setSyncNotice(null);
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleCustomLogin = async (payload: {
    identifier: string;
    password: string;
  }) => {
    setAuthError(null);
    setIsAuthBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: CustomAccountUser;
        assessments?: AssessmentRecord[];
        error?: string;
      };
      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'Invalid login credentials.');
      }

      setCustomUser(data.user);
      setSessionToken(data.token);
      saveSessionToken(data.token);

      if (data.user.resumeText) {
        setResumeText(data.user.resumeText);
        saveLocalResume(data.user.resumeText);
      }
      if (Array.isArray(data.assessments)) {
        setAssessments(data.assessments);
        saveLocalAssessments(data.assessments);
        setActiveAssessmentId(data.assessments[0]?.id || null);
      }
      setSyncNotice(null);
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleUpdateProfileDetails = async (details: {
    displayName: string;
    age: number;
    qualification: string;
    experience: string;
    studentStatus: string;
  }) => {
    setAuthError(null);
    setIsAuthBusy(true);
    try {
      if (firebaseUser) {
        await saveUserProfileDetailsToCloud(firebaseUser, details);
        setCloudProfileDetails(details);
      } else if (customUser && sessionToken) {
        const res = await fetch('/api/auth/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            username: details.displayName,
            age: details.age,
            qualification: details.qualification,
            experience: details.experience,
            studentStatus: details.studentStatus,
          }),
        });
        const data = (await res.json()) as {
          user?: CustomAccountUser;
          error?: string;
        };
        if (!res.ok || !data.user) {
          throw new Error(data.error || 'Failed to update profile.');
        }
        setCustomUser(data.user);
      }
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleSignOutAll = async () => {
    setIsAuthBusy(true);
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
      setCustomUser(null);
      setSessionToken(null);
      saveSessionToken(null);
      setCloudProfileDetails(null);
      setAuthError(null);
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleGenerateTest = async () => {
    setWorkflowError(null);
    setIsGeneratingTest(true);
    setRetestContext(null);

    try {
      const res = await fetch('/api/generate-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          jobDescription,
          jobTitle,
          companyName,
          timeCommitmentWeeks,
          hoursPerDay,
        }),
      });
      const data = (await res.json()) as GeneratedTestPayload & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate quiz & proof task.');
      }
      setActiveTest(data);
      setTestAnswers({});
    } catch (err) {
      setWorkflowError(
        err instanceof Error ? err.message : 'Unable to generate verification test.'
      );
    } finally {
      setIsGeneratingTest(false);
    }
  };

  const handleStartRetest = async (weekLabel = 'Checkpoint Retest') => {
    if (!activeAssessment) return;
    setWorkflowError(null);
    setIsGeneratingRetest(true);
    try {
      const res = await fetch('/api/retest-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessment: activeAssessment,
          weekLabel,
        }),
      });
      const data = (await res.json()) as GeneratedTestPayload & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate retest checkpoint.');
      }
      setRetestContext({ assessmentId: activeAssessment.id, weekLabel });
      setActiveTest(data);
      setTestAnswers({});
    } catch (err) {
      setWorkflowError(
        err instanceof Error ? err.message : 'Unable to launch retest right now.'
      );
    } finally {
      setIsGeneratingRetest(false);
    }
  };

  const persistAssessmentRecord = async (record: AssessmentRecord, isUpdate: boolean) => {
    if (firebaseUser) {
      await saveAssessmentToCloud(firebaseUser, record);
    } else if (customUser && sessionToken) {
      const endpoint = isUpdate
        ? `/api/auth/assessments/${encodeURIComponent(record.id)}`
        : '/api/auth/assessments';
      const method = isUpdate ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify(record),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Failed to save assessment to Student Account.');
      }
    }
  };

  const handleSubmitTest = async (proofSubmission: ProofTaskSubmission) => {
    if (!activeTest) return;
    setWorkflowError(null);
    setIsEvaluatingTest(true);

    try {
      if (retestContext) {
        const target = assessments.find((a) => a.id === retestContext.assessmentId);
        if (!target) {
          throw new Error('Original assessment could not be found for retest.');
        }

        const res = await fetch('/api/retest-evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assessment: target,
            weekLabel: retestContext.weekLabel,
            questions: activeTest.questions,
            userAnswers: testAnswers,
            proofTask: activeTest.proofTask,
            proofTaskSubmission: proofSubmission,
          }),
        });
        const data = (await res.json()) as {
          oaScore: number;
          currentMatchScore: number;
          summary: string;
          skills: AssessmentRecord['skills'];
          improvements: string[];
          weeklyPlan: WeeklyPlanItem[];
          proofTask: ProofTaskPrompt;
          retestEntry: RetestEntry;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || 'Retest evaluation failed.');
        }

        const updatedRecord: AssessmentRecord = {
          ...target,
          oaScore: data.oaScore,
          currentMatchScore: data.currentMatchScore,
          summary: data.summary,
          skills: data.skills,
          improvements: data.improvements,
          weeklyPlan: data.weeklyPlan,
          proofTask: data.proofTask,
          retestHistory: [...(target.retestHistory || []), data.retestEntry].slice(-25),
          updatedAtMs: Date.now(),
        };

        const nextList = assessments.map((a) =>
          a.id === updatedRecord.id ? updatedRecord : a
        );
        setAssessments(nextList);
        saveLocalAssessments(nextList);
        setActiveAssessmentId(updatedRecord.id);

        try {
          await persistAssessmentRecord(updatedRecord, true);
          setSyncNotice(null);
        } catch (syncErr) {
          setSyncNotice(
            syncErr instanceof Error
              ? syncErr.message
              : 'Retest saved locally; cloud sync pending.'
          );
        }

        setActiveTest(null);
        setRetestContext(null);
        setActivePage('roadmap');
        return;
      }

      // Initial evaluation flow
      const res = await fetch('/api/evaluate-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          jobDescription,
          jobTitle: activeTest.jobTitle,
          companyName: activeTest.companyName,
          timeCommitmentWeeks: activeTest.timeCommitmentWeeks,
          hoursPerDay: activeTest.hoursPerDay,
          extractedRequiredSkills: activeTest.extractedRequiredSkills,
          questions: activeTest.questions as OAQuestion[],
          userAnswers: testAnswers,
          proofTask: activeTest.proofTask,
          proofTaskSubmission: proofSubmission,
        }),
      });
      const data = (await res.json()) as {
        oaScore: number;
        baseMatchScore: number;
        currentMatchScore: number;
        summary: string;
        skills: AssessmentRecord['skills'];
        improvements: string[];
        weeklyPlan: WeeklyPlanItem[];
        roadmap: RoadmapItem[];
        proofTask?: ProofTaskPrompt;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate assessment.');
      }

      const now = Date.now();
      const ownerId = firebaseUser?.uid || customUser?.uid || 'local_guest';
      const newRecord: AssessmentRecord = {
        id: `assmt_${now}_${Math.random().toString(36).slice(2, 7)}`,
        ownerId,
        jobTitle: activeTest.jobTitle,
        companyName: activeTest.companyName,
        jobDescription,
        resumeSnapshot: resumeText,
        timeCommitmentWeeks: activeTest.timeCommitmentWeeks || timeCommitmentWeeks,
        hoursPerDay: activeTest.hoursPerDay || hoursPerDay,
        oaScore: data.oaScore,
        baseMatchScore: data.baseMatchScore,
        currentMatchScore: data.currentMatchScore,
        summary: data.summary,
        skills: data.skills,
        improvements: data.improvements,
        roadmap: data.roadmap,
        weeklyPlan: data.weeklyPlan,
        proofTask: data.proofTask,
        retestHistory: [],
        completedTaskIds: [],
        createdAtMs: now,
        updatedAtMs: now,
      };

      const nextList = [newRecord, ...assessments].slice(0, 25);
      setAssessments(nextList);
      saveLocalAssessments(nextList);
      setActiveAssessmentId(newRecord.id);

      try {
        await persistAssessmentRecord(newRecord, false);
        setSyncNotice(null);
      } catch (syncErr) {
        setSyncNotice(
          syncErr instanceof Error
            ? syncErr.message
            : 'Assessment saved locally; cloud sync pending.'
        );
      }

      setActiveTest(null);
      setActivePage('report');
    } catch (err) {
      setWorkflowError(
        err instanceof Error ? err.message : 'Could not complete grading.'
      );
    } finally {
      setIsEvaluatingTest(false);
    }
  };

  const handleToggleTask = async (taskId: string) => {
    if (!activeAssessment) return;
    const exists = activeAssessment.completedTaskIds.includes(taskId);
    const nextIds = exists
      ? activeAssessment.completedTaskIds.filter((id) => id !== taskId)
      : [...activeAssessment.completedTaskIds, taskId].slice(0, 60);

    const nextMatch = recalculateMatchScore(activeAssessment, nextIds);
    const updated: AssessmentRecord = {
      ...activeAssessment,
      completedTaskIds: nextIds,
      currentMatchScore: nextMatch,
      updatedAtMs: Date.now(),
    };

    const nextList = assessments.map((a) => (a.id === updated.id ? updated : a));
    setAssessments(nextList);
    saveLocalAssessments(nextList);

    try {
      if (firebaseUser) {
        await updateAssessmentProgressInCloud(
          firebaseUser.uid,
          updated.id,
          nextIds,
          nextMatch
        );
      } else if (customUser && sessionToken) {
        await fetch(`/api/auth/assessments/${encodeURIComponent(updated.id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            completedTaskIds: nextIds,
            currentMatchScore: nextMatch,
          }),
        });
      }
      setSyncNotice(null);
    } catch {
      setSyncNotice('Progress saved locally; remote sync could not complete.');
    }
  };

  const handleUpdatePace = async (weeks: number, nextHoursPerDay: number) => {
    if (!activeAssessment) return;
    const cleanW = Math.max(1, Math.min(52, Math.round(weeks)));
    const cleanH = Math.max(0.5, Math.min(16, Number(nextHoursPerDay)));
    const nextPlan = rescaleWeeklyPlan(activeAssessment.weeklyPlan, cleanW, cleanH);

    const updated: AssessmentRecord = {
      ...activeAssessment,
      timeCommitmentWeeks: cleanW,
      hoursPerDay: cleanH,
      weeklyPlan: nextPlan,
      updatedAtMs: Date.now(),
    };

    const nextList = assessments.map((a) => (a.id === updated.id ? updated : a));
    setAssessments(nextList);
    saveLocalAssessments(nextList);

    try {
      if (firebaseUser) {
        await updateAssessmentProgressInCloud(
          firebaseUser.uid,
          updated.id,
          updated.completedTaskIds,
          updated.currentMatchScore,
          {
            timeCommitmentWeeks: cleanW,
            hoursPerDay: cleanH,
            weeklyPlan: nextPlan,
          }
        );
      } else if (customUser && sessionToken) {
        await fetch(`/api/auth/assessments/${encodeURIComponent(updated.id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            timeCommitmentWeeks: cleanW,
            hoursPerDay: cleanH,
            weeklyPlan: nextPlan,
          }),
        });
      }
      setSyncNotice(null);
    } catch {
      setSyncNotice('Pace updated locally; remote database sync pending.');
    }
  };

  const handleDeleteAssessment = async (id: string) => {
    const nextList = assessments.filter((a) => a.id !== id);
    setAssessments(nextList);
    saveLocalAssessments(nextList);

    try {
      if (firebaseUser) {
        await deleteAssessmentFromCloud(firebaseUser.uid, id);
      } else if (customUser && sessionToken) {
        await fetch(`/api/auth/assessments/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
      }
    } catch {
      setSyncNotice('Deleted locally; remote cleanup failed.');
    }
  };

  const handleSelectPresetRole = (presetId: string) => {
    const preset = SAMPLE_JOBS.find((j) => j.id === presetId);
    if (preset) {
      setJobTitle(preset.title);
      setCompanyName(preset.company);
      setJobDescription(preset.description);
    }
    setActiveTest(null);
    setRetestContext(null);
    setActivePage('job');
  };

  const handleQuickTargetRole = (roleQuery: string) => {
    if (roleQuery) {
      setJobTitle(roleQuery);
      const matched = SAMPLE_JOBS.find((j) =>
        j.title.toLowerCase().includes(roleQuery.toLowerCase())
      );
      if (matched) {
        setCompanyName(matched.company);
        setJobDescription(matched.description);
      }
    }
    setActiveTest(null);
    setActivePage('job');
  };

  const isSignedIn = Boolean(firebaseUser || customUser);
  const signedInName =
    cloudProfileDetails?.displayName ||
    firebaseUser?.displayName ||
    customUser?.username ||
    'Student Pass';

  const syncModeLabel = firebaseUser
    ? 'Cloud Firestore Synced'
    : customUser
    ? 'Student Account DB Synced'
    : 'Local Browser Draft';

  const navItems: { id: ActivePage; label: string; icon?: React.ReactNode }[] = [
    { id: 'home', label: 'Overview' },
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-3.5 h-3.5" />,
    },
    { id: 'resume', label: 'Resume & Skills' },
    { id: 'job', label: 'Target Job' },
    {
      id: 'roadmap',
      label: 'GPS Roadmap',
      icon: <Compass className="w-3.5 h-3.5" />,
    },
  ];

  const navigateTo = (page: ActivePage) => {
    setActiveTest(null);
    setRetestContext(null);
    setWorkflowError(null);
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#121212] text-[#F5F3EE] relative overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none z-0">
        <PixelTrailOverlay globalWindow cellSize={32} opacity={0.18} />
      </div>

      {/* Three-zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#121212]/90 backdrop-blur-md border-b border-white/10 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-18 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Emblem + Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="group inline-flex items-center gap-2.5 text-left shrink-0 cursor-pointer"
          >
            <BrandLogo variant="dark" size="sm" />
            <span className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3EE] group-hover:text-[#FF5D22] transition-colors">
              SkillGrout
            </span>
          </button>

          {/* Zone 2: Max 5 Primary Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1.5"
          >
            {navItems.map((item) => {
              const isActive =
                activePage === item.id ||
                (activePage === 'report' && item.id === 'dashboard');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#FF5D22] text-[#121212] font-bold'
                      : 'text-[#C4BFB6] hover:text-[#F5F3EE] hover:bg-white/[0.06]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('courses')}
              title="Browse Free Courses"
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'courses'
                  ? 'bg-[#22D3EE] text-[#121212] border-[#22D3EE]'
                  : 'text-[#C4BFB6] hover:text-[#22D3EE] hover:border-[#22D3EE]/40'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Courses</span>
            </button>

            {assessments.length >= 2 && (
              <button
                type="button"
                onClick={() => navigateTo('compare')}
                title="Compare Target Roles"
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePage === 'compare'
                    ? 'bg-[#D4FF33] text-[#121212] border-[#D4FF33]'
                    : 'text-[#C4BFB6] hover:text-[#D4FF33] hover:border-[#D4FF33]/40'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Compare ({assessments.length})</span>
              </button>
            )}

            <DinoButton
              variant={isSignedIn ? 'lime' : 'orange'}
              size="sm"
              showDino={isSignedIn}
              leftIcon={!isSignedIn ? <LogIn className="w-3.5 h-3.5" /> : undefined}
              rightIcon={isSignedIn ? <UserCheck className="w-3.5 h-3.5" /> : undefined}
              onClick={() => navigateTo('auth')}
            >
              {!authReady && !customUser
                ? 'Loading...'
                : isSignedIn
                ? signedInName
                : 'Login / Sign Up'}
            </DinoButton>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="lg:hidden border-t border-white/10 px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#FF5D22] text-[#121212]'
                    : 'text-[#C4BFB6] bg-white/[0.04]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10">
        {syncNotice && (
          <div className="mb-6 bg-amber-500/10 border border-amber-500/35 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-amber-200 no-print">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{syncNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              className="text-xs font-bold underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTest ? (
          <MockTestStage
            testPayload={activeTest}
            answers={testAnswers}
            onSelectAnswer={(qId, idx) =>
              setTestAnswers((prev) => ({ ...prev, [qId]: idx }))
            }
            onSubmitTest={(submission) => void handleSubmitTest(submission)}
            onCancelTest={() => {
              setActiveTest(null);
              setRetestContext(null);
              setWorkflowError(null);
            }}
            isEvaluating={isEvaluatingTest}
            errorMessage={workflowError}
            isRetest={Boolean(retestContext)}
            retestLabel={retestContext?.weekLabel}
          />
        ) : (
          <>
            {activePage === 'home' && (
              <LandingOverviewPage
                onGoToResume={() => navigateTo('resume')}
                onGoToTargetJob={() => navigateTo('job')}
                onGoToCourses={() => navigateTo('courses')}
                onGoToCompare={() => navigateTo('compare')}
                onGoToAuth={() => navigateTo('auth')}
                onGoToRoadmap={() => navigateTo('roadmap')}
                onSelectPresetRole={handleSelectPresetRole}
                hasResume={resumeText.trim().length >= 15}
                savedCount={assessments.length}
                isSignedIn={isSignedIn}
              />
            )}

            {activePage === 'dashboard' && (
              <EmployabilityDashboard
                assessments={assessments}
                activeAssessment={activeAssessment}
                onSelectAssessment={(id) => setActiveAssessmentId(id)}
                onOpenRoadmap={() => navigateTo('roadmap')}
                onOpenReport={() => navigateTo('report')}
                onStartRetest={(label) => void handleStartRetest(label)}
                onStartNewAssessment={() => navigateTo('job')}
                onGoToResume={() => navigateTo('resume')}
                isGeneratingRetest={isGeneratingRetest}
                syncModeLabel={syncModeLabel}
              />
            )}

            {activePage === 'resume' && (
              <ResumeSkillsPage
                resumeText={resumeText}
                onResumeChange={handleResumeChange}
                onContinueToJob={() => navigateTo('job')}
              />
            )}

            {activePage === 'job' && (
              <TargetJobPage
                resumeText={resumeText}
                jobTitle={jobTitle}
                onJobTitleChange={setJobTitle}
                companyName={companyName}
                onCompanyNameChange={setCompanyName}
                jobDescription={jobDescription}
                onJobDescriptionChange={setJobDescription}
                timeCommitmentWeeks={timeCommitmentWeeks}
                onTimeCommitmentWeeksChange={setTimeCommitmentWeeks}
                hoursPerDay={hoursPerDay}
                onHoursPerDayChange={setHoursPerDay}
                onStartTest={() => void handleGenerateTest()}
                isGenerating={isGeneratingTest}
                errorMessage={workflowError}
                onGoToResume={() => navigateTo('resume')}
                savedAssessments={assessments}
                onOpenAssessment={(id) => {
                  setActiveAssessmentId(id);
                  navigateTo('dashboard');
                }}
              />
            )}

            {activePage === 'report' &&
              (activeAssessment ? (
                <SkillGapReport
                  assessment={activeAssessment}
                  onToggleTask={(taskId) => void handleToggleTask(taskId)}
                  onStartNewAssessment={() => navigateTo('job')}
                  onGoToCompare={() => navigateTo('compare')}
                  onGoToRoadmap={() => navigateTo('roadmap')}
                  onGoToDashboard={() => navigateTo('dashboard')}
                  onStartRetest={(label) => void handleStartRetest(label)}
                  isGeneratingRetest={isGeneratingRetest}
                  totalSavedCount={assessments.length}
                />
              ) : (
                <EmployabilityDashboard
                  assessments={assessments}
                  activeAssessment={null}
                  onSelectAssessment={(id) => setActiveAssessmentId(id)}
                  onOpenRoadmap={() => navigateTo('roadmap')}
                  onOpenReport={() => navigateTo('report')}
                  onStartRetest={(label) => void handleStartRetest(label)}
                  onStartNewAssessment={() => navigateTo('job')}
                  onGoToResume={() => navigateTo('resume')}
                  isGeneratingRetest={isGeneratingRetest}
                  syncModeLabel={syncModeLabel}
                />
              ))}

            {activePage === 'roadmap' && (
              <RoadmapGPSView
                assessments={assessments}
                activeAssessment={activeAssessment}
                onSelectAssessment={(id) => setActiveAssessmentId(id)}
                onToggleTask={(taskId) => void handleToggleTask(taskId)}
                onUpdatePace={handleUpdatePace}
                onStartRetest={(label) => void handleStartRetest(label)}
                onOpenDashboard={() => navigateTo('dashboard')}
                onOpenReport={() => navigateTo('report')}
                onStartNewAssessment={() => navigateTo('job')}
                isGeneratingRetest={isGeneratingRetest}
              />
            )}

            {activePage === 'compare' && (
              <CompareJobsView
                assessments={assessments}
                onOpenAssessment={(id) => {
                  setActiveAssessmentId(id);
                  navigateTo('dashboard');
                }}
                onDeleteAssessment={(id) => void handleDeleteAssessment(id)}
                onStartNewAssessment={() => navigateTo('job')}
              />
            )}

            {activePage === 'courses' && <CourseCatalogView />}

            {activePage === 'auth' && (
              <AuthPage
                firebaseUser={firebaseUser}
                customUser={customUser}
                initialProfileDetails={cloudProfileDetails}
                resumeText={resumeText}
                onGoogleSignIn={handleGoogleSignIn}
                onCustomRegister={handleCustomRegister}
                onCustomLogin={handleCustomLogin}
                onUpdateProfileDetails={handleUpdateProfileDetails}
                onSignOutAll={handleSignOutAll}
                onGoToTargetJob={() => navigateTo('job')}
                isAuthBusy={isAuthBusy}
                authError={authError}
              />
            )}
          </>
        )}
      </main>

      <Footer
        onNavigate={navigateTo}
        onQuickTargetRole={handleQuickTargetRole}
      />
    </div>
  );
}

export default App;
