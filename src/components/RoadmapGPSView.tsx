import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Compass,
  ExternalLink,
  Flag,
  Hammer,
  Navigation,
  RefreshCw,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import type { AssessmentRecord, WeeklyPlanItem } from '../types.ts';
import { DinoButton, TactileLinkButton } from './DinoButton.tsx';
import { computeDashboardMetrics } from './EmployabilityDashboard.tsx';

interface RoadmapGPSViewProps {
  assessments: AssessmentRecord[];
  activeAssessment: AssessmentRecord | null;
  onSelectAssessment: (id: string) => void;
  onToggleTask: (taskId: string) => void;
  onUpdatePace: (weeks: number, hoursPerDay: number) => Promise<void>;
  onStartRetest: (weekLabel?: string) => void;
  onOpenDashboard: () => void;
  onOpenReport: () => void;
  onStartNewAssessment: () => void;
  isGeneratingRetest: boolean;
}

function buildFallbackWeeklyPlan(assessment: AssessmentRecord): WeeklyPlanItem[] {
  const weeks = assessment.timeCommitmentWeeks || 6;
  const hrsPerDay = assessment.hoursPerDay || 2;
  const weakSkills = assessment.skills.filter((s) => s.status !== 'Meets Requirement');
  const metSkills = assessment.skills.filter((s) => s.status === 'Meets Requirement');

  const phaseMap = new Map<string, typeof assessment.roadmap>();
  for (const item of assessment.roadmap) {
    const arr = phaseMap.get(item.phase) || [];
    arr.push(item);
    phaseMap.set(item.phase, arr);
  }

  const entries = Array.from(phaseMap.entries());
  if (entries.length === 0) {
    return [
      {
        id: 'wk-1',
        weekRange: `Weeks 1–${Math.max(1, weeks - 1)}`,
        startWeek: 1,
        endWeek: Math.max(1, weeks - 1),
        title: `Close Top Gaps for ${assessment.jobTitle}`,
        focusSkills: weakSkills.slice(0, 2).map((s) => s.name),
        allocatedHours: Math.round(Math.max(1, weeks - 1) * 7 * hrsPerDay),
        learnItems: [],
        buildProject: {
          id: 'proj-fallback-1',
          title: `Core ${assessment.jobTitle} Proof Project`,
          description: 'Build an end-to-end project covering your weak must-have skills with clean error handling.',
          deliverables: ['Handle API/input errors cleanly', 'Write modular testable code'],
        },
        checkpointAction: 'retest',
        checkpointLabel: 'Retest Weak Skills',
        statusNote:
          metSkills.length > 0
            ? `${metSkills.map((s) => s.name).join(', ')} already meet target and receive minimal review time.`
            : 'Focused on highest-priority job requirements.',
      },
    ];
  }

  const weeksPerPhase = Math.max(1, Math.floor(weeks / entries.length));
  return entries.map(([phaseName, items], idx) => {
    const startW = idx * weeksPerPhase + 1;
    const endW = idx === entries.length - 1 ? weeks : Math.min(weeks, (idx + 1) * weeksPerPhase);
    const isLast = idx === entries.length - 1;
    const isMid = !isLast && idx === Math.floor(entries.length / 2);

    const courses = items.filter((i) => i.type === 'course');
    const project = items.find((i) => i.type === 'project');

    return {
      id: `wk-${idx + 1}`,
      weekRange: startW === endW ? `Week ${startW}` : `Weeks ${startW}–${endW}`,
      startWeek: startW,
      endWeek: endW,
      title: phaseName,
      focusSkills: Array.from(new Set(items.map((i) => i.skillName))).slice(0, 3),
      allocatedHours: Math.max(4, Math.round((endW - startW + 1) * 7 * hrsPerDay)),
      learnItems: courses.map((c) => ({
        id: c.id,
        title: c.title,
        platform: c.platform,
        url: c.url,
        duration: c.duration,
        isFree: c.isFree,
      })),
      buildProject: {
        id: project?.id || `proj-wk-${idx + 1}`,
        title: project?.title || `${phaseName} Practical Build`,
        description: project?.reason || 'Apply the week’s topics in a working mini-project.',
        deliverables: ['Working implementation', 'Error & edge-case handling'],
      },
      checkpointAction: isLast ? 'apply' : isMid ? 'retest' : 'study',
      checkpointLabel: isLast
        ? 'Retest & Start Applying'
        : isMid
        ? 'Mid-Route Retest Checkpoint'
        : 'Complete Week Milestone',
      statusNote:
        metSkills.length > 0 && idx === 0
          ? `${metSkills.map((s) => s.name).join(', ')} already proved — minimal time allocated.`
          : 'Allocated proportionally to skill importance & gap size.',
    };
  });
}

export const RoadmapGPSView: React.FC<RoadmapGPSViewProps> = ({
  assessments,
  activeAssessment,
  onSelectAssessment,
  onToggleTask,
  onUpdatePace,
  onStartRetest,
  onOpenDashboard,
  onOpenReport,
  onStartNewAssessment,
  isGeneratingRetest,
}) => {
  const [weeksDraft, setWeeksDraft] = useState<number>(6);
  const [hoursDraft, setHoursDraft] = useState<number>(2);
  const [isSavingPace, setIsSavingPace] = useState(false);
  const [paceMessage, setPaceMessage] = useState<string | null>(null);

  useEffect(() => {
    if (activeAssessment) {
      setWeeksDraft(activeAssessment.timeCommitmentWeeks || 6);
      setHoursDraft(activeAssessment.hoursPerDay || 2);
      setPaceMessage(null);
    }
  }, [activeAssessment?.id, activeAssessment?.timeCommitmentWeeks, activeAssessment?.hoursPerDay]);

  if (!activeAssessment) {
    return (
      <div className="max-w-3xl mx-auto bg-[#1A1A1A] border border-white/10 rounded-2xl p-10 sm:p-12 text-center space-y-6">
        <div className="inline-flex items-center gap-2 text-sm font-mono font-semibold text-[#FF5D22]">
          <Compass className="w-4 h-4" />
          <span>CAREER GPS ROADMAP</span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#F5F3EE]">
          Plot Your Career Route
        </h1>
        <p className="text-base text-[#C4BFB6] max-w-xl mx-auto leading-relaxed">
          Think of SkillGrout Roadmap as a GPS for your career. Paste the job you want, prove what you already know through a quiz and practical proof task, and get a week-by-week plan built around your daily schedule.
        </p>
        <DinoButton
          variant="orange"
          size="lg"
          onClick={onStartNewAssessment}
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          Paste Target Job &amp; Start
        </DinoButton>
      </div>
    );
  }

  const weeklyPlan =
    activeAssessment.weeklyPlan && activeAssessment.weeklyPlan.length > 0
      ? activeAssessment.weeklyPlan
      : buildFallbackWeeklyPlan(activeAssessment);

  const completedSet = new Set(activeAssessment.completedTaskIds || []);
  const metrics = computeDashboardMetrics(activeAssessment);
  const metSkills = activeAssessment.skills.filter((s) => s.status === 'Meets Requirement');

  const handleApplyPace = async (nextWeeks: number, nextHours: number, note: string) => {
    const cleanW = Math.max(1, Math.min(52, Math.round(nextWeeks)));
    const cleanH = Math.max(0.5, Math.min(16, Number(nextHours)));
    setWeeksDraft(cleanW);
    setHoursDraft(cleanH);
    setIsSavingPace(true);
    setPaceMessage(null);
    try {
      await onUpdatePace(cleanW, cleanH);
      setPaceMessage(note);
    } finally {
      setIsSavingPace(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Career GPS Top Overview */}
      <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-sm font-mono font-bold text-[#FF5D22]">
              <Navigation className="w-4 h-4" />
              <span>CAREER GPS ROUTE · NO GUESSWORK</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#F5F3EE]">
              {activeAssessment.jobTitle} Roadmap
            </h1>
            <p className="text-[15px] sm:text-base text-[#C4BFB6] leading-relaxed">
              Calibrated for{' '}
              <strong className="text-[#F5F3EE]">{activeAssessment.timeCommitmentWeeks || 6} weeks</strong> at{' '}
              <strong className="text-[#D4FF33]">{activeAssessment.hoursPerDay || 2} hrs/day</strong>. Focuses your study time on weak must-have skills while giving minimal time to skills you already proved.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {assessments.length > 1 && (
              <select
                aria-label="Switch roadmap role"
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
              variant="outline"
              size="sm"
              showDino={false}
              onClick={onOpenDashboard}
            >
              Employability Dashboard
            </DinoButton>
            <DinoButton
              variant="cyan"
              size="sm"
              loading={isGeneratingRetest}
              loadingText="Building Retest..."
              onClick={() => onStartRetest('Checkpoint Retest')}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Take Retest Now
            </DinoButton>
          </div>
        </div>

        {/* GPS Route Status Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-white/10">
          <div className="bg-[#121212] border border-white/10 rounded-xl p-4">
            <span className="text-xs text-[#9C978E] block">Current Readiness</span>
            <span className="font-mono text-2xl font-bold text-[#D4FF33] tabular-nums">
              {activeAssessment.currentMatchScore}%
            </span>
          </div>
          <div className="bg-[#121212] border border-white/10 rounded-xl p-4">
            <span className="text-xs text-[#9C978E] block">Work Completed</span>
            <span className="font-mono text-2xl font-bold text-[#22D3EE] tabular-nums">
              {metrics.donePct}% ({metrics.doneTasks}/{metrics.totalTasks})
            </span>
          </div>
          <div className="bg-[#121212] border border-white/10 rounded-xl p-4">
            <span className="text-xs text-[#9C978E] block">Estimated Time Left</span>
            <span className="font-mono text-2xl font-bold text-[#FF5D22] tabular-nums">
              {metrics.daysLeft} {metrics.daysLeft === 1 ? 'day' : 'days'}
            </span>
          </div>
          <div className="bg-[#121212] border border-white/10 rounded-xl p-4">
            <span className="text-xs text-[#9C978E] block">Minimal Time Needed</span>
            <span className="text-sm font-semibold text-emerald-400 mt-1 block truncate">
              {metSkills.length > 0
                ? metSkills.map((s) => s.name).join(', ')
                : 'None cleared yet'}
            </span>
          </div>
        </div>
      </section>

      {/* Auto-Adjust Pace Bar ("If you fall behind or learn faster than expected, the plan adjusts") */}
      <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-sm font-mono font-bold text-[#22D3EE]">
              <SlidersHorizontal className="w-4 h-4" />
              <span>ADAPTIVE PACE &amp; AUTO-RECALCULATE</span>
            </div>
            <p className="text-sm text-[#B6B1A9]">
              Fell behind or learning faster than expected? Adjust your timeline or daily hours and your Career GPS recalculates automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <DinoButton
              variant="outline"
              size="sm"
              showDino={false}
              disabled={isSavingPace}
              onClick={() =>
                void handleApplyPace(
                  weeksDraft + 1,
                  hoursDraft,
                  `Route extended to ${weeksDraft + 1} weeks to give you breathing room.`
                )
              }
            >
              Fell Behind (+1 week)
            </DinoButton>
            <DinoButton
              variant="lime"
              size="sm"
              showDino={false}
              disabled={isSavingPace}
              onClick={() =>
                void handleApplyPace(
                  Math.max(1, weeksDraft - 1),
                  Math.min(12, hoursDraft + 0.5),
                  `Route accelerated: ${Math.max(1, weeksDraft - 1)} weeks at ${Math.min(12, hoursDraft + 0.5)} hrs/day.`
                )
              }
            >
              Learning Faster (+0.5 hr/day)
            </DinoButton>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4 pt-3 border-t border-white/10">
          <div>
            <label htmlFor="gps-weeks" className="block text-xs font-semibold text-[#9C978E] mb-1">
              Total Weeks
            </label>
            <input
              id="gps-weeks"
              type="number"
              min={1}
              max={52}
              value={weeksDraft}
              onChange={(e) => setWeeksDraft(Number(e.target.value) || 1)}
              className="w-28 rounded-lg border border-white/20 bg-[#121212] px-3 py-2 text-sm font-mono font-bold text-[#F5F3EE] focus:border-[#FF5D22] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="gps-hours" className="block text-xs font-semibold text-[#9C978E] mb-1">
              Hours / Day
            </label>
            <input
              id="gps-hours"
              type="number"
              step={0.5}
              min={0.5}
              max={16}
              value={hoursDraft}
              onChange={(e) => setHoursDraft(Number(e.target.value) || 1)}
              className="w-28 rounded-lg border border-white/20 bg-[#121212] px-3 py-2 text-sm font-mono font-bold text-[#F5F3EE] focus:border-[#FF5D22] focus:outline-none"
            />
          </div>

          <DinoButton
            variant="orange"
            size="sm"
            showDino={false}
            loading={isSavingPace}
            loadingText="Updating Route..."
            onClick={() =>
              void handleApplyPace(
                weeksDraft,
                hoursDraft,
                `GPS route updated to ${weeksDraft} weeks at ${hoursDraft} hrs/day.`
              )
            }
          >
            Update Schedule
          </DinoButton>

          {paceMessage && (
            <span className="text-xs sm:text-sm font-semibold text-[#D4FF33]">
              {paceMessage}
            </span>
          )}
        </div>
      </section>

      {/* Week-by-Week Route */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F3EE]">
            Week-by-Week Route
          </h2>
          <button
            type="button"
            onClick={onOpenReport}
            className="text-sm font-semibold text-[#22D3EE] hover:underline self-start sm:self-auto cursor-pointer"
          >
            View Ranked Skill Gaps →
          </button>
        </div>

        <div className="space-y-5">
          {weeklyPlan.map((week, idx) => {
            const buildDone = completedSet.has(week.buildProject.id);
            const allWeekDone =
              buildDone && week.learnItems.every((l) => completedSet.has(l.id));
            const isApplyStage = week.checkpointAction === 'apply';
            const isRetestStage = week.checkpointAction === 'retest';

            return (
              <article
                key={week.id}
                className={`bg-[#1A1A1A] border-2 rounded-2xl p-6 space-y-5 transition-colors ${
                  isApplyStage
                    ? 'border-[#D4FF33]/70'
                    : isRetestStage
                    ? 'border-[#22D3EE]/60'
                    : allWeekDone
                    ? 'border-emerald-500/40'
                    : 'border-white/10'
                }`}
              >
                {/* Week Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-white/10">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-3 text-sm font-mono">
                      <span className="font-bold text-[#FF5D22] inline-flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        {week.weekRange}
                      </span>
                      <span aria-hidden="true" className="text-[#6E6A63]">·</span>
                      <span className="text-[#22D3EE] font-semibold inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {week.allocatedHours} hrs planned
                      </span>
                      {week.focusSkills.length > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[#6E6A63]">·</span>
                          <span className="text-[#D4FF33] font-semibold">
                            Focus: {week.focusSkills.join(', ')}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-sans not-italic text-xl font-bold text-[#F5F3EE]">
                      {idx + 1}. {week.title}
                    </h3>
                    <p className="text-sm text-[#9C978E]">{week.statusNote}</p>
                  </div>

                  {isApplyStage && (
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#D4FF33] text-[#121212] font-bold text-xs sm:text-sm shrink-0">
                      <Flag className="w-4 h-4" />
                      <span>Destination: Start Applying</span>
                    </div>
                  )}
                </div>

                {/* Two-Column Week Body: What to Learn + What to Build */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* What to Learn */}
                  <div className="lg:col-span-6 space-y-3">
                    <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#22D3EE]">
                      What to Learn
                    </div>

                    {week.learnItems.length === 0 ? (
                      <div className="bg-[#121212] border border-white/10 rounded-xl p-4 text-sm text-[#9C978E]">
                        Focused practical execution week — apply concepts directly in the project milestone.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {week.learnItems.map((item) => {
                          const isDone = completedSet.has(item.id);
                          const hasUrl = item.url && item.url.startsWith('http');
                          return (
                            <div
                              key={item.id}
                              className="bg-[#121212] border border-white/10 rounded-xl p-3.5 flex items-start justify-between gap-3"
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onToggleTask(item.id)}
                                  aria-label={isDone ? `Mark ${item.title} incomplete` : `Mark ${item.title} complete`}
                                  aria-pressed={isDone}
                                  className={`w-6 h-6 mt-0.5 rounded-md border-2 flex items-center justify-center shrink-0 cursor-pointer ${
                                    isDone
                                      ? 'bg-[#D4FF33] border-[#D4FF33] text-[#121212]'
                                      : 'bg-[#1A1A1A] border-white/25 hover:border-[#FF5D22] text-transparent'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <div className="min-w-0">
                                  <div
                                    className={`text-sm font-bold ${
                                      isDone ? 'line-through text-[#6E6A63]' : 'text-[#F5F3EE]'
                                    }`}
                                  >
                                    {item.title}
                                  </div>
                                  <div className="text-xs text-[#9C978E] mt-0.5">
                                    {item.platform} · {item.duration} ·{' '}
                                    <span className={item.isFree ? 'text-[#D4FF33]' : ''}>
                                      {item.isFree ? 'Free' : 'Paid / Audit'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {hasUrl && (
                                <TactileLinkButton
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  variant="cyan"
                                  size="sm"
                                  rightIcon={<ExternalLink className="w-3 h-3" />}
                                >
                                  Open
                                </TactileLinkButton>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* What to Build */}
                  <div className="lg:col-span-6 space-y-3">
                    <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#FF5D22]">
                      What to Build
                    </div>

                    <div className="bg-[#121212] border border-white/10 rounded-xl p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleTask(week.buildProject.id)}
                          aria-label={
                            buildDone
                              ? `Mark ${week.buildProject.title} incomplete`
                              : `Mark ${week.buildProject.title} complete`
                          }
                          aria-pressed={buildDone}
                          className={`w-6 h-6 mt-0.5 rounded-md border-2 flex items-center justify-center shrink-0 cursor-pointer ${
                            buildDone
                              ? 'bg-[#D4FF33] border-[#D4FF33] text-[#121212]'
                              : 'bg-[#1A1A1A] border-white/25 hover:border-[#FF5D22] text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Hammer className="w-4 h-4 text-[#FF5D22] shrink-0" />
                            <h4
                              className={`font-sans not-italic text-[15px] font-bold ${
                                buildDone ? 'line-through text-[#6E6A63]' : 'text-[#F5F3EE]'
                              }`}
                            >
                              {week.buildProject.title}
                            </h4>
                          </div>
                          <p className="text-sm text-[#B6B1A9]">{week.buildProject.description}</p>
                        </div>
                      </div>

                      {week.buildProject.deliverables.length > 0 && (
                        <ul className="pl-9 space-y-1 text-xs text-[#9C978E] list-disc">
                          {week.buildProject.deliverables.map((deliv, i) => (
                            <li key={i}>{deliv}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>

                {/* Week Checkpoint Bar */}
                {(isRetestStage || isApplyStage) && (
                  <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-sm">
                      <span className="font-bold text-[#22D3EE]">{week.checkpointLabel}:</span>{' '}
                      <span className="text-[#C4BFB6]">
                        {isApplyStage
                          ? 'Verify final readiness with a retest and begin sending applications for this role.'
                          : 'Take a fresh proof task & mini-quiz so SkillGrout updates your skill scores and rebalances remaining weeks.'}
                      </span>
                    </div>
                    <DinoButton
                      variant={isApplyStage ? 'lime' : 'cyan'}
                      size="sm"
                      loading={isGeneratingRetest}
                      loadingText="Preparing Retest..."
                      onClick={() => onStartRetest(week.weekRange)}
                      rightIcon={<RefreshCw className="w-3.5 h-3.5" />}
                    >
                      {isApplyStage ? 'Final Retest & Apply' : `Retest after ${week.weekRange}`}
                    </DinoButton>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Retest Calibration History */}
      {activeAssessment.retestHistory && activeAssessment.retestHistory.length > 0 && (
        <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-mono font-bold text-[#D4FF33]">
            <TrendingUp className="w-4 h-4" />
            <span>RETEST HISTORY &amp; ROADMAP RECALIBRATIONS</span>
          </div>

          <div className="space-y-4">
            {activeAssessment.retestHistory.map((entry) => (
              <div
                key={entry.id}
                className="bg-[#121212] border border-white/10 rounded-xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[#F5F3EE]">
                    {entry.weekLabel} ·{' '}
                    <span className="text-sm font-normal text-[#9C978E]">
                      {new Date(entry.takenAtMs).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="font-mono text-sm font-bold text-[#D4FF33] tabular-nums">
                    Readiness: {entry.overallScoreBefore}% → {entry.overallScoreAfter}%
                  </div>
                </div>
                <p className="text-sm text-[#C4BFB6]">{entry.adjustmentSummary}</p>

                {entry.skillDeltas.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                    {entry.skillDeltas.map((d) => {
                      const diff = d.afterScore - d.beforeScore;
                      return (
                        <div
                          key={d.skillName}
                          className="bg-[#18181B] border border-white/10 rounded-lg px-3 py-2 flex items-center justify-between text-xs"
                        >
                          <span className="font-semibold text-[#F5F3EE] truncate pr-2">
                            {d.skillName}
                          </span>
                          <span className="font-mono tabular-nums shrink-0">
                            <span className="text-[#9C978E]">{d.beforeScore}% → </span>
                            <span
                              className={
                                diff >= 0 ? 'text-[#D4FF33] font-bold' : 'text-rose-400 font-bold'
                              }
                            >
                              {d.afterScore}%
                            </span>
                            <span className="text-[#6E6A63]"> / {d.requiredScore}%</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
