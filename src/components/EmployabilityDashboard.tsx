import React from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  Database,
  FileSpreadsheet,
  RefreshCw,
  Target,
} from 'lucide-react';
import type { AssessmentRecord } from '../types.ts';
import { DinoButton } from './DinoButton.tsx';

interface EmployabilityDashboardProps {
  assessments: AssessmentRecord[];
  activeAssessment: AssessmentRecord | null;
  onSelectAssessment: (id: string) => void;
  onOpenRoadmap: () => void;
  onOpenReport: () => void;
  onStartRetest: (weekLabel?: string) => void;
  onStartNewAssessment: () => void;
  onGoToResume: () => void;
  isGeneratingRetest: boolean;
  syncModeLabel: string;
}

export function computeDashboardMetrics(assessment: AssessmentRecord) {
  const completedSet = new Set(assessment.completedTaskIds || []);
  const weeklyPlan = assessment.weeklyPlan || [];

  let totalTasks = 0;
  let doneTasks = 0;
  let totalHours = 0;
  let doneHours = 0;

  if (weeklyPlan.length > 0) {
    for (const week of weeklyPlan) {
      const weekTaskIds = [
        ...week.learnItems.map((l) => l.id),
        week.buildProject.id,
      ];
      const count = Math.max(1, weekTaskIds.length);
      const completedInWeek = weekTaskIds.filter((id) => completedSet.has(id)).length;
      totalTasks += count;
      doneTasks += completedInWeek;

      const wkHours = Math.max(1, week.allocatedHours || 8);
      totalHours += wkHours;
      doneHours += (completedInWeek / count) * wkHours;
    }
  } else {
    totalTasks = Math.max(1, assessment.roadmap.length);
    doneTasks = Math.min(totalTasks, completedSet.size);
    const weeks = assessment.timeCommitmentWeeks || 6;
    const hrsPerDay = assessment.hoursPerDay || 2;
    totalHours = Math.max(8, Math.round(weeks * 7 * hrsPerDay * 0.72));
    doneHours = Math.round((doneTasks / totalTasks) * totalHours);
  }

  const leftTasks = Math.max(0, totalTasks - doneTasks);
  const donePct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const leftPct = 100 - donePct;

  const remainingHours = Math.max(0, Math.round(totalHours - doneHours));
  const dailyHours = Math.max(0.5, assessment.hoursPerDay || 2);
  const plannedDaysTotal = Math.max(7, Math.round((assessment.timeCommitmentWeeks || 6) * 7));

  const remainingSkills = [...assessment.skills]
    .filter((s) => s.status !== 'Meets Requirement')
    .sort((a, b) => (a.importanceRank || 99) - (b.importanceRank || 99));

  const clearedSkills = assessment.skills.filter((s) => s.status === 'Meets Requirement');

  let daysLeft = 0;
  if (leftTasks > 0 || remainingSkills.length > 0) {
    const rawHoursDays = Math.ceil(remainingHours / dailyHours);
    const scheduleScaledDays = Math.ceil(plannedDaysTotal * (leftPct / 100));
    const skillFloor = remainingSkills.length * 4;
    daysLeft = Math.max(
      leftTasks > 0 ? 1 : skillFloor,
      Math.min(plannedDaysTotal, Math.round((rawHoursDays + scheduleScaledDays) / 2) || skillFloor)
    );
  }

  return {
    totalTasks,
    doneTasks,
    leftTasks,
    donePct,
    leftPct,
    totalHours: Math.round(totalHours),
    doneHours: Math.round(doneHours),
    remainingHours,
    daysLeft,
    dailyHours,
    totalWeeks: assessment.timeCommitmentWeeks || 6,
    remainingSkills,
    clearedSkills,
  };
}

export const EmployabilityDashboard: React.FC<EmployabilityDashboardProps> = ({
  assessments,
  activeAssessment,
  onSelectAssessment,
  onOpenRoadmap,
  onOpenReport,
  onStartRetest,
  onStartNewAssessment,
  onGoToResume,
  isGeneratingRetest,
  syncModeLabel,
}) => {
  if (!activeAssessment) {
    return (
      <div className="max-w-3xl mx-auto bg-[#1A1A1A] border border-white/10 rounded-2xl p-10 sm:p-12 text-center space-y-6">
        <div className="inline-flex items-center gap-2 text-sm font-mono font-semibold text-[#22D3EE]">
          <Target className="w-4 h-4" />
          <span>EMPLOYABILITY DASHBOARD</span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#F5F3EE]">
          No Target Role Tracked Yet
        </h1>
        <p className="text-base text-[#C4BFB6] max-w-xl mx-auto leading-relaxed">
          Paste your resume and target job description, complete the quiz and practical proof task, and SkillGrout will generate your formal readiness score, remaining skills, countdown, and Career GPS roadmap.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <DinoButton
            variant="cyan"
            size="md"
            onClick={onGoToResume}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Add Resume &amp; Skills
          </DinoButton>
          <DinoButton
            variant="orange"
            size="md"
            onClick={onStartNewAssessment}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Set Target Job &amp; Take Test
          </DinoButton>
        </div>
      </div>
    );
  }

  const metrics = computeDashboardMetrics(activeAssessment);
  const ringRadius = 74;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const doneDash = (metrics.donePct / 100) * ringCircumference;
  const leftDash = ringCircumference - doneDash;

  const lastRetest =
    activeAssessment.retestHistory && activeAssessment.retestHistory.length > 0
      ? activeAssessment.retestHistory[activeAssessment.retestHistory.length - 1]
      : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-mono text-[#9C978E]">
            <span className="text-[#FF5D22] font-bold">EMPLOYABILITY DASHBOARD</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#22D3EE]">
              <Database className="w-3.5 h-3.5" />
              {syncModeLabel}
            </span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#F5F3EE] truncate">
            {activeAssessment.jobTitle}
          </h1>
          <p className="text-sm sm:text-[15px] text-[#B6B1A9]">
            Target Organization:{' '}
            <strong className="text-[#F5F3EE]">
              {activeAssessment.companyName || 'Target Company'}
            </strong>{' '}
            · Verified Readiness:{' '}
            <span className="font-mono font-bold text-[#D4FF33] tabular-nums">
              {activeAssessment.currentMatchScore}%
            </span>{' '}
            · Proof &amp; Quiz Score:{' '}
            <span className="font-mono font-bold text-[#22D3EE] tabular-nums">
              {activeAssessment.oaScore}%
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {assessments.length > 1 && (
            <select
              aria-label="Switch tracked role"
              value={activeAssessment.id}
              onChange={(e) => onSelectAssessment(e.target.value)}
              className="rounded-xl border border-white/20 bg-[#121212] px-3.5 py-2.5 text-sm font-semibold text-[#F5F3EE] focus:border-[#22D3EE] focus:outline-none"
            >
              {assessments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.jobTitle} ({item.currentMatchScore}%)
                </option>
              ))}
            </select>
          )}

          <DinoButton
            variant="orange"
            size="md"
            onClick={onOpenRoadmap}
            rightIcon={<Compass className="w-4 h-4" />}
          >
            Open Career GPS Roadmap
          </DinoButton>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-sans not-italic text-lg font-bold text-[#F5F3EE]">
              Work Done vs. Work Left
            </h2>
            <span className="font-mono text-sm font-bold text-[#A8A39B] tabular-nums">
              {metrics.doneTasks}/{metrics.totalTasks} tasks
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-7 py-2">
            <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
              <svg
                viewBox="0 0 180 180"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label={`Work done ${metrics.donePct} percent, work left ${metrics.leftPct} percent`}
              >
                <circle
                  cx="90"
                  cy="90"
                  r={ringRadius}
                  fill="none"
                  stroke="#FF5D22"
                  strokeWidth="18"
                  strokeOpacity="0.92"
                />
                <circle
                  cx="90"
                  cy="90"
                  r={ringRadius}
                  fill="none"
                  stroke="#D4FF33"
                  strokeWidth="18"
                  strokeDasharray={`${doneDash} ${leftDash}`}
                  strokeLinecap="butt"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="font-mono text-3xl font-bold text-[#F5F3EE] tabular-nums leading-none">
                  {metrics.donePct}%
                </span>
                <span className="text-xs font-semibold text-[#9C978E] mt-1">
                  Work Done
                </span>
              </div>
            </div>

            <div className="space-y-4 w-full sm:w-auto">
              <div className="bg-[#121212] border border-white/10 rounded-xl p-3.5 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#9C978E]">
                  <span className="w-3 h-3 rounded-sm bg-[#D4FF33] shrink-0" />
                  <span>WORK DONE</span>
                </div>
                <div className="font-mono text-xl font-bold text-[#D4FF33] tabular-nums">
                  {metrics.donePct}% · {metrics.doneTasks} tasks
                </div>
                <div className="text-xs text-[#9C978E] font-mono tabular-nums">
                  ~{metrics.doneHours} hrs completed
                </div>
              </div>

              <div className="bg-[#121212] border border-white/10 rounded-xl p-3.5 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#9C978E]">
                  <span className="w-3 h-3 rounded-sm bg-[#FF5D22] shrink-0" />
                  <span>WORK LEFT</span>
                </div>
                <div className="font-mono text-xl font-bold text-[#FF5D22] tabular-nums">
                  {metrics.leftPct}% · {metrics.leftTasks} tasks
                </div>
                <div className="text-xs text-[#9C978E] font-mono tabular-nums">
                  ~{metrics.remainingHours} hrs remaining
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9C978E]">
            <span>
              Plan: <strong className="text-[#F5F3EE]">{metrics.totalWeeks} weeks</strong> at{' '}
              <strong className="text-[#F5F3EE]">{metrics.dailyHours} hrs/day</strong>
            </span>
            <button
              type="button"
              onClick={onOpenReport}
              className="text-[#22D3EE] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Reality Check Matrix
            </button>
          </div>
        </section>

        <div className="lg:col-span-7 flex flex-col gap-6">
          <section className="bg-[#1A1A1A] border-2 border-[#FF5D22]/60 rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-sm font-mono font-bold text-[#FF5D22]">
                <CalendarClock className="w-4 h-4" />
                <span>GOAL COUNTDOWN</span>
              </div>
              <span className="font-mono text-sm font-semibold text-[#22D3EE] tabular-nums">
                {metrics.dailyHours} hrs/day pace
              </span>
            </div>

            {metrics.daysLeft === 0 ? (
              <div className="space-y-1">
                <div className="font-display text-3xl sm:text-4xl font-bold text-[#D4FF33]">
                  0 days left — Ready to apply as a complete {activeAssessment.jobTitle}
                </div>
                <p className="text-sm sm:text-[15px] text-[#C4BFB6]">
                  All roadmap milestones and skill requirements are verified. Start submitting applications with confidence.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="font-display text-3xl sm:text-4xl font-bold text-[#F5F3EE]">
                  <span className="text-[#D4FF33] font-mono not-italic tabular-nums">
                    {metrics.daysLeft} {metrics.daysLeft === 1 ? 'day' : 'days'}
                  </span>{' '}
                  left to become a complete {activeAssessment.jobTitle}
                </div>
                <p className="text-sm sm:text-[15px] text-[#C4BFB6]">
                  Stay consistent at {metrics.dailyHours} hours/day to clear your remaining{' '}
                  <strong className="text-[#F5F3EE]">{metrics.remainingSkills.length}</strong>{' '}
                  skill {metrics.remainingSkills.length === 1 ? 'gap' : 'gaps'} and{' '}
                  <strong className="text-[#F5F3EE]">{metrics.leftTasks}</strong>{' '}
                  roadmap {metrics.leftTasks === 1 ? 'task' : 'tasks'}.
                </p>
              </div>
            )}

            {lastRetest && (
              <div className="bg-[#121212] border border-[#22D3EE]/30 rounded-xl px-4 py-3 text-sm text-[#C4BFB6]">
                <span className="font-semibold text-[#22D3EE]">Latest Retest ({lastRetest.weekLabel}):</span>{' '}
                {lastRetest.adjustmentSummary}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <DinoButton
                variant="orange"
                size="md"
                onClick={onOpenRoadmap}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                View Week-by-Week Roadmap
              </DinoButton>
              <DinoButton
                variant="cyan"
                size="md"
                showDino={false}
                loading={isGeneratingRetest}
                loadingText="Preparing Retest..."
                onClick={() => onStartRetest('Dashboard Retest')}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Take Retest &amp; Rebalance
              </DinoButton>
            </div>
          </section>

          <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 space-y-4 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-sans not-italic text-lg font-bold text-[#F5F3EE]">
                  Remaining Skills Left to Clear
                </h2>
                <p className="text-xs sm:text-sm text-[#9C978E]">
                  Ranked by job importance · {metrics.clearedSkills.length} of {activeAssessment.skills.length} skills already meet target
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-[#FF5D22] tabular-nums">
                {metrics.remainingSkills.length} left
              </span>
            </div>

            {metrics.remainingSkills.length === 0 ? (
              <div className="bg-[#121212] border border-emerald-500/30 rounded-xl p-5 flex items-center gap-3 text-sm text-emerald-300">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
                <span>
                  Every tracked skill currently meets or exceeds the job requirement threshold.
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {metrics.remainingSkills.map((skill, idx) => {
                  const proved = skill.provedScore ?? 40;
                  const needed = skill.requiredScore ?? 70;
                  const gapPts = Math.max(1, needed - proved);
                  return (
                    <div
                      key={skill.name}
                      className="bg-[#121212] border border-white/10 rounded-xl p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono font-bold text-[#FF5D22] tabular-nums">
                            #{skill.importanceRank ?? idx + 1}
                          </span>
                          <span className="font-bold text-[#F5F3EE] truncate">{skill.name}</span>
                          <span className="text-xs text-[#9C978E]">
                            ({skill.importance || 'Core Requirement'})
                          </span>
                        </div>
                        <div className="font-mono text-xs sm:text-sm tabular-nums shrink-0">
                          <span className="text-[#FF5D22] font-bold">{proved}% proved</span>
                          <span className="text-[#6E6A63] mx-1.5">/</span>
                          <span className="text-[#22D3EE] font-semibold">{needed}% needed</span>
                          <span className="text-amber-400 ml-2 font-bold">(-{gapPts}%)</span>
                        </div>
                      </div>

                      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="absolute inset-y-0 left-0 bg-[#FF5D22] rounded-full"
                          style={{ width: `${Math.min(100, proved)}%` }}
                        />
                        <div
                          className="absolute inset-y-0 w-0.5 bg-[#22D3EE]"
                          style={{ left: `${Math.min(99, needed)}%` }}
                          title={`Job requires ${needed}%`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
