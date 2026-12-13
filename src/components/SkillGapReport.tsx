import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  Download,
  ExternalLink,
  Printer,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type {
  AssessmentRecord,
  CoursePlatform,
  EvaluatedSkill,
  SkillLevel,
} from '../types.ts';
import { DinoButton, TactileLinkButton } from './DinoButton.tsx';
import { VerdictTrophyIllustration } from './PageIllustrations.tsx';

interface SkillGapReportProps {
  assessment: AssessmentRecord;
  onToggleTask: (taskId: string) => void;
  onStartNewAssessment: () => void;
  onGoToCompare: () => void;
  onGoToRoadmap: () => void;
  onGoToDashboard: () => void;
  onStartRetest: (weekLabel?: string) => void;
  isGeneratingRetest: boolean;
  totalSavedCount: number;
}

const LEVEL_RANK: Record<SkillLevel, number> = {
  None: 0,
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

const IMPROVEMENT_HOVER_ACCENTS = [
  'hover:border-[#FF5D22] hover:bg-[#FF5D22]/10',
  'hover:border-[#22D3EE] hover:bg-[#22D3EE]/10',
  'hover:border-[#D4FF33] hover:bg-[#D4FF33]/10',
  'hover:border-[#A855F7] hover:bg-[#A855F7]/10',
];

function StatusCell({ status }: { status: EvaluatedSkill['status'] }) {
  if (status === 'Meets Requirement') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        Meets Requirement
      </span>
    );
  }
  if (status === 'Partial Gap') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 whitespace-nowrap">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        Partial Gap
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 whitespace-nowrap">
      <XCircle className="w-4 h-4 shrink-0" />
      Missing Skill
    </span>
  );
}

export const SkillGapReport: React.FC<SkillGapReportProps> = ({
  assessment,
  onToggleTask,
  onStartNewAssessment,
  onGoToCompare,
  onGoToRoadmap,
  onGoToDashboard,
  onStartRetest,
  isGeneratingRetest,
  totalSavedCount,
}) => {
  const [platformFilter, setPlatformFilter] = useState<'All' | CoursePlatform | 'Project Milestone'>('All');
  const [freeOnly, setFreeOnly] = useState(false);

  const rankedSkills = useMemo(
    () =>
      [...assessment.skills].sort(
        (a, b) => (a.importanceRank || 99) - (b.importanceRank || 99)
      ),
    [assessment.skills]
  );

  const metCount = rankedSkills.filter((s) => s.status === 'Meets Requirement').length;
  const gapCount = rankedSkills.length - metCount;

  const phases = useMemo(() => {
    const filtered = assessment.roadmap.filter((item) => {
      if (freeOnly && !item.isFree) return false;
      if (platformFilter !== 'All' && item.platform !== platformFilter) return false;
      return true;
    });

    const grouped = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const list = grouped.get(item.phase) || [];
      list.push(item);
      grouped.set(item.phase, list);
    }
    return Array.from(grouped.entries());
  }, [assessment.roadmap, freeOnly, platformFilter]);

  const handleDownloadMarkdown = () => {
    const completedSet = new Set(assessment.completedTaskIds);
    const lines = [
      `# SkillGrout Reality Check & Job Readiness Report`,
      ``,
      `**Role:** ${assessment.jobTitle}`,
      `**Company:** ${assessment.companyName}`,
      `**Date:** ${new Date(assessment.updatedAtMs).toLocaleDateString()}`,
      `**Quiz + Proof Task Score:** ${assessment.oaScore}%`,
      `**Initial Match:** ${assessment.baseMatchScore}%`,
      `**Current Live Readiness Match:** ${assessment.currentMatchScore}%`,
      ``,
      `## Honest Verdict`,
      assessment.summary,
      ``,
      ...(assessment.proofTask
        ? [
            `## Practical Proof Task (${assessment.proofTask.title})`,
            `- Score: ${assessment.proofTask.score ?? 0}%`,
            `- Diagnosis: ${assessment.proofTask.feedback || 'N/A'}`,
            ``,
          ]
        : []),
      `## Ranked Reality Check`,
      `| Rank | Skill | Priority | Claimed | Proved | Job Needs | Why & Next Step |`,
      `| --- | --- | --- | --- | --- | --- | --- |`,
      ...rankedSkills.map(
        (s, idx) =>
          `| #${s.importanceRank ?? idx + 1} | ${s.name} | ${s.importance || 'Core'} | ${s.claimedLevel} | ${s.provedScore ?? s.verifiedLevel}% | ${s.requiredScore ?? 70}% | ${s.evidence} — ${s.improvementTip} |`
      ),
      ``,
      `## Priority Improvements`,
      ...assessment.improvements.map((imp, idx) => `${idx + 1}. ${imp}`),
      ``,
      `## Learning Roadmap Progress (${assessment.completedTaskIds.length}/${assessment.roadmap.length} completed)`,
      ...assessment.roadmap.map((r) => {
        const mark = completedSet.has(r.id) ? '[x]' : '[ ]';
        const link = r.url && r.url !== '#' ? ` — ${r.url}` : '';
        return `- ${mark} **${r.title}** (${r.platform} · ${r.level} · ${r.freeNote})${link}`;
      }),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = assessment.jobTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    a.download = `skillgrout-report-${slug || 'role'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const completedCount = assessment.completedTaskIds.length;
  const totalRoadmapCount = assessment.roadmap.length;
  const roadmapPct = totalRoadmapCount > 0 ? Math.round((completedCount / totalRoadmapCount) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Header Verdict */}
      <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6 print-surface">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 max-w-2xl">
            <VerdictTrophyIllustration score={assessment.currentMatchScore} />
            <div className="space-y-2">
              <div className="text-sm text-[#A8A39B] flex flex-wrap items-center gap-2">
                <span className="text-[#FF5D22] font-semibold">SkillGrout Ranked Reality Check</span>
                <span aria-hidden="true">·</span>
                <span>{assessment.companyName || 'Target Company'}</span>
                <span aria-hidden="true">·</span>
                <span>{new Date(assessment.updatedAtMs).toLocaleDateString()}</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F3EE] text-balance">
                {assessment.jobTitle}
              </h1>
              <p className="text-base sm:text-[17px] text-[#C4BFB6] leading-relaxed">
                {assessment.summary}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 no-print">
            <DinoButton
              variant="orange"
              size="sm"
              onClick={onGoToRoadmap}
              rightIcon={<Compass className="w-4 h-4" />}
            >
              Open Career GPS Roadmap
            </DinoButton>
            <DinoButton
              variant="lime"
              size="sm"
              showDino={false}
              onClick={onGoToDashboard}
            >
              Dashboard
            </DinoButton>
            <DinoButton
              variant="cyan"
              size="sm"
              showDino={false}
              loading={isGeneratingRetest}
              loadingText="Preparing Retest..."
              leftIcon={<RefreshCw className="w-4 h-4" />}
              onClick={() => onStartRetest('Report Retest')}
            >
              Take Retest
            </DinoButton>
            <DinoButton
              variant="outline"
              size="sm"
              showDino={false}
              leftIcon={<Download className="w-4 h-4" />}
              onClick={handleDownloadMarkdown}
            >
              Export .md
            </DinoButton>
            <DinoButton
              variant="violet"
              size="sm"
              showDino={false}
              leftIcon={<Printer className="w-4 h-4" />}
              onClick={() => window.print()}
            >
              Print
            </DinoButton>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t border-white/10">
          <div className="space-y-1">
            <span className="text-xs text-[#9C978E] block">Live Job Match</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-[#D4FF33]">
                {assessment.currentMatchScore}%
              </span>
              {assessment.currentMatchScore > assessment.baseMatchScore && (
                <span className="text-sm font-mono tabular-nums text-emerald-400 inline-flex items-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  +{assessment.currentMatchScore - assessment.baseMatchScore}%
                </span>
              )}
            </div>
            <span className="text-sm text-[#8C877E] block font-mono tabular-nums">
              Base match: {assessment.baseMatchScore}%
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-xs text-[#9C978E] block">Quiz + Proof Score</span>
            <span className="text-3xl font-bold font-mono tabular-nums text-[#FF5D22] block">
              {assessment.oaScore}%
            </span>
            <span className="text-xs text-[#8C877E] block">Combined diagnostic verdict</span>
          </div>

          <div className="space-y-1">
            <span className="text-xs text-[#9C978E] block">Skills Cleared</span>
            <span className="text-3xl font-bold font-mono tabular-nums text-[#22D3EE] block">
              {metCount}/{rankedSkills.length}
            </span>
            <span className="text-xs text-[#8C877E] block">
              {gapCount} {gapCount === 1 ? 'gap' : 'gaps'} prioritized
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-xs text-[#9C978E] block">Tasks Completed</span>
            <span className="text-3xl font-bold font-mono tabular-nums text-[#F5F3EE] block">
              {completedCount}/{totalRoadmapCount}
            </span>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mt-1">
              <div
                className="bg-[#D4FF33] h-full transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${roadmapPct / 100})` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Practical Proof Task Verdict */}
      {assessment.proofTask && (
        <section className="bg-[#1A1A1A] border border-[#22D3EE]/35 rounded-2xl p-6 space-y-3 print-surface">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-mono font-bold text-[#22D3EE]">
              <Code2 className="w-4 h-4" />
              <span>PRACTICAL PROOF TASK VERDICT: {assessment.proofTask.title}</span>
            </div>
            <div className="font-mono text-sm font-bold text-[#D4FF33] tabular-nums">
              Proof Score: {assessment.proofTask.score ?? 0}%
              {typeof assessment.proofTask.timeSpentSeconds === 'number' &&
                ` · ${Math.round(assessment.proofTask.timeSpentSeconds / 60)}m spent`}
            </div>
          </div>
          <p className="text-[15px] text-[#E6E2DA] leading-relaxed">
            <strong className="text-[#FF5D22]">Why:</strong>{' '}
            {assessment.proofTask.feedback || 'Practical task evaluated against job edge cases.'}
          </p>
        </section>
      )}

      {/* Ranked Reality Check Table */}
      <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl overflow-hidden print-surface">
        <div className="px-6 py-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-sans not-italic text-xl font-bold text-[#F5F3EE]">
              Ranked Reality Check
            </h2>
            <p className="text-[15px] text-[#A8A39B]">
              Ordered by gap urgency (#1 = highest priority Must-Have gap) showing what you claimed, what you proved, what the job needs, and why.
            </p>
          </div>
          {totalSavedCount >= 2 && (
            <DinoButton variant="outline" size="sm" showDino={false} onClick={onGoToCompare}>
              Compare {totalSavedCount} Roles
            </DinoButton>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-[#141414] text-sm font-semibold text-[#A8A39B]">
                <th className="py-3 px-5">Rank</th>
                <th className="py-3 px-4">Skill &amp; Priority</th>
                <th className="py-3 px-4">You Claim</th>
                <th className="py-3 px-4">You Proved</th>
                <th className="py-3 px-4">Job Needs</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6">Why &amp; Next Fix</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm">
              {rankedSkills.map((skill, idx) => {
                const overclaimed =
                  LEVEL_RANK[skill.claimedLevel] > LEVEL_RANK[skill.verifiedLevel] &&
                  skill.claimedLevel !== 'None';
                const proved = skill.provedScore;
                const needed = skill.requiredScore;
                return (
                  <tr
                    key={skill.name}
                    className="hover:bg-[#FF5D22]/[0.06] transition-colors align-top"
                  >
                    <td className="py-4 px-5 font-mono font-bold text-[#FF5D22] tabular-nums whitespace-nowrap">
                      #{skill.importanceRank ?? idx + 1}
                    </td>
                    <td className="py-4 px-4 font-medium text-[#F5F3EE] whitespace-nowrap">
                      <div>{skill.name}</div>
                      <div className="text-xs font-normal text-[#22D3EE]">
                        {skill.importance || skill.category}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-[#B6B1A9] whitespace-nowrap">
                      <span>{skill.claimedLevel}</span>
                      {overclaimed && (
                        <span className="block text-xs text-amber-400 mt-0.5">
                          Lower in proof
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap font-mono tabular-nums">
                      <span
                        className={`text-base font-bold ${
                          skill.status === 'Meets Requirement'
                            ? 'text-emerald-400'
                            : 'text-[#FF5D22]'
                        }`}
                      >
                        {typeof proved === 'number' ? `${proved}%` : skill.verifiedLevel}
                      </span>
                      <span className="block text-xs font-sans text-[#8C877E]">
                        {skill.verifiedLevel}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-mono tabular-nums font-semibold text-[#22D3EE] whitespace-nowrap">
                      {typeof needed === 'number' ? `${needed}%` : skill.requiredLevel}
                      <span className="block text-xs font-sans font-normal text-[#8C877E]">
                        {skill.requiredLevel}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <StatusCell status={skill.status} />
                    </td>
                    <td className="py-4 px-6 text-[#B6B1A9] max-w-md space-y-1">
                      <p className="text-xs text-[#9C978E]">{skill.evidence}</p>
                      <p className="text-sm text-[#F5F3EE] font-medium">{skill.improvementTip}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {assessment.improvements.length > 0 && (
        <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 space-y-4 print-surface">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-sans not-italic text-xl font-bold text-[#F5F3EE]">What to Fix First</h2>
              <p className="text-[15px] text-[#A8A39B]">Highest-leverage actions feeding into your Week-by-Week Career GPS.</p>
            </div>
            <DinoButton
              variant="outline"
              size="sm"
              showDino={false}
              onClick={onStartNewAssessment}
              rightIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Assess Another Job
            </DinoButton>
          </div>
          <ol className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {assessment.improvements.map((imp, idx) => (
              <li
                key={idx}
                className={`flex items-start gap-3 p-4 rounded-xl bg-[#141414] border border-white/10 text-[15px] text-[#E6E2DA] colorful-card-hover ${
                  IMPROVEMENT_HOVER_ACCENTS[idx % IMPROVEMENT_HOVER_ACCENTS.length]
                }`}
              >
                <span className="font-mono text-base font-bold text-[#FF5D22] tabular-nums mt-0.5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{imp}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Flat Learning Checklist */}
      <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 space-y-6 print-surface">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-sans not-italic text-xl font-bold text-[#F5F3EE]">Recommended Courses &amp; Milestones</h2>
            <p className="text-[15px] text-[#A8A39B]">
              Check off completed courses or view the week-by-week Career GPS schedule.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 no-print">
            <div className="flex items-center gap-1 p-1.5 bg-[#121212] border border-white/15 rounded-xl overflow-x-auto">
              {(['All', 'freeCodeCamp', 'NPTEL', 'YouTube', 'Coursera', 'Project Milestone'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setPlatformFilter(tab)}
                    className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      platformFilter === tab
                        ? 'bg-[#FF5D22] text-[#121212] font-bold'
                        : 'text-[#A8A39B] hover:text-[#F5F3EE]'
                    }`}
                  >
                    {tab === 'Project Milestone' ? 'Projects' : tab}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => setFreeOnly((prev) => !prev)}
              aria-pressed={freeOnly}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl border-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                freeOnly
                  ? 'bg-[#D4FF33] border-[#121212] text-[#121212] shadow-[3px_3px_0px_#FF5D22]'
                  : 'bg-[#121212] border-white/20 text-[#C4BFB6] hover:border-[#D4FF33] hover:text-[#D4FF33]'
              }`}
            >
              {freeOnly ? '100% Free Only' : 'Filter: 100% Free'}
            </button>
          </div>
        </div>

        {phases.length === 0 ? (
          <div className="py-10 text-center text-base text-[#9C978E]">
            No roadmap items match the selected filter.
          </div>
        ) : (
          <div className="space-y-8">
            {phases.map(([phaseName, items]) => (
              <div key={phaseName} className="space-y-3">
                <h3 className="font-sans not-italic text-base font-bold text-[#22D3EE]">{phaseName}</h3>
                <div className="divide-y divide-white/10 border border-white/10 rounded-xl overflow-hidden">
                  {items.map((item) => {
                    const isDone = assessment.completedTaskIds.includes(item.id);
                    const hasExternalUrl = item.url && item.url.startsWith('http');
                    return (
                      <div
                        key={item.id}
                        className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-150 ${
                          isDone
                            ? 'bg-[#121212]/70 hover:bg-[#161616]'
                            : 'bg-[#141414] hover:bg-[#1E1E1E]'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <button
                            type="button"
                            onClick={() => onToggleTask(item.id)}
                            aria-label={isDone ? `Mark ${item.title} incomplete` : `Mark ${item.title} completed`}
                            aria-pressed={isDone}
                            className={`w-7 h-7 mt-0.5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all duration-150 cursor-pointer ${
                              isDone
                                ? 'bg-[#D4FF33] border-[#D4FF33] text-[#121212]'
                                : 'bg-[#121212] border-white/25 hover:border-[#FF5D22] text-transparent'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                          </button>

                          <div className="space-y-1">
                            <div className="text-sm text-[#9C978E] flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[#F5F3EE]">{item.platform}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#22D3EE] font-medium">{item.skillName}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.level}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.duration}</span>
                              <span aria-hidden="true">·</span>
                              <span className={item.isFree ? 'text-[#D4FF33] font-semibold' : 'text-[#B6B1A9]'}>
                                {item.freeNote}
                              </span>
                            </div>

                            <h4
                              className={`font-sans not-italic text-[17px] font-bold ${
                                isDone ? 'line-through text-[#6E6A63]' : 'text-[#F5F3EE]'
                              }`}
                            >
                              {item.title}
                            </h4>
                            <p className="text-[15px] text-[#A8A39B]">{item.reason}</p>
                          </div>
                        </div>

                        {hasExternalUrl && (
                          <TactileLinkButton
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="cyan"
                            size="sm"
                            rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                            className="self-start sm:self-center no-print"
                          >
                            Open Course
                          </TactileLinkButton>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
