import React from 'react';
import { Award, Plus, Trash2, ArrowRight } from 'lucide-react';
import type { AssessmentRecord } from '../types.ts';
import { DinoButton } from './DinoButton.tsx';
import { VerdictTrophyIllustration } from './PageIllustrations.tsx';

interface CompareJobsViewProps {
  assessments: AssessmentRecord[];
  onOpenAssessment: (id: string) => void;
  onDeleteAssessment: (id: string) => void;
  onStartNewAssessment: () => void;
}

export const CompareJobsView: React.FC<CompareJobsViewProps> = ({
  assessments,
  onOpenAssessment,
  onDeleteAssessment,
  onStartNewAssessment,
}) => {
  const sorted = [...assessments].sort((a, b) => b.currentMatchScore - a.currentMatchScore);
  const bestFit = sorted[0];

  if (assessments.length < 2) {
    return (
      <div className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-5 flex flex-col items-center">
        <VerdictTrophyIllustration score={assessments[0]?.currentMatchScore ?? 0} />
        <h1 className="text-4xl font-bold text-[#F5F3EE]">Compare Multiple Target Jobs</h1>
        <p className="text-base sm:text-[17px] text-[#C4BFB6] leading-relaxed">
          {assessments.length === 0
            ? 'You have not completed any SkillGrout assessments yet. Complete at least two target job assessments to compare match scores, missing skills, and best fit side by side.'
            : `You currently have 1 assessment saved (${assessments[0].jobTitle} · ${assessments[0].currentMatchScore}% match). Assess one more role to unlock side-by-side comparison.`}
        </p>
        <div className="pt-2">
          <DinoButton
            variant="orange"
            size="lg"
            onClick={onStartNewAssessment}
            rightIcon={<Plus className="w-4 h-4" />}
          >
            Assess {assessments.length === 1 ? 'Second Role' : 'First Role'}
          </DinoButton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F3EE]">
            Multi-Job Readiness Comparison
          </h1>
          <p className="text-base sm:text-[17px] text-[#C4BFB6]">
            Side-by-side comparison of your verified quiz &amp; proof performance, live readiness match, and remaining gaps across {assessments.length} roles.
          </p>
        </div>
        <DinoButton
          variant="orange"
          size="md"
          onClick={onStartNewAssessment}
          rightIcon={<Plus className="w-4 h-4" />}
        >
          Assess Another Role
        </DinoButton>
      </section>

      {bestFit && (
        <section className="bg-[#1A1A1A] border border-[#D4FF33]/40 spectrum-border-hover rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-5">
            <VerdictTrophyIllustration score={bestFit.currentMatchScore} />
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#D4FF33]">
                <Award className="w-4 h-4" />
                Highest Readiness Fit Right Now
              </div>
              <h2 className="font-sans not-italic text-2xl sm:text-3xl font-bold text-[#F5F3EE]">
                {bestFit.jobTitle} · {bestFit.companyName || 'Target Company'}
              </h2>
              <p className="text-[15px] text-[#C4BFB6]">
                You match <span className="font-mono font-bold text-[#D4FF33]">{bestFit.currentMatchScore}%</span> of this role with{' '}
                <span className="font-mono font-bold text-[#F5F3EE]">
                  {bestFit.skills.filter((s) => s.status === 'Meets Requirement').length}/{bestFit.skills.length}
                </span>{' '}
                required skills verified at target level.
              </p>
            </div>
          </div>
          <DinoButton
            variant="lime"
            size="lg"
            onClick={() => onOpenAssessment(bestFit.id)}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Open Full Roadmap
          </DinoButton>
        </section>
      )}

      <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-[#141414] text-sm font-semibold text-[#A8A39B]">
                <th className="py-4 px-6">Role &amp; Company</th>
                <th className="py-4 px-4">Live Match</th>
                <th className="py-4 px-4">Quiz + Proof</th>
                <th className="py-4 px-4">Skills Verified</th>
                <th className="py-4 px-4">Top Missing / Gap Skills</th>
                <th className="py-4 px-4">Tasks Done</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-[15px]">
              {sorted.map((item, idx) => {
                const metSkills = item.skills.filter((s) => s.status === 'Meets Requirement').length;
                const gapSkills = item.skills
                  .filter((s) => s.status !== 'Meets Requirement')
                  .map((s) => s.name);

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-[#22D3EE]/[0.06] transition-colors align-top"
                  >
                    <td className="py-4 px-6">
                      <div className="font-bold text-[#F5F3EE] flex items-center gap-2">
                        <span>{item.jobTitle}</span>
                        {idx === 0 && (
                          <span className="text-xs font-bold text-[#D4FF33]">
                            · Best Fit
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-[#8C877E] mt-0.5">
                        {item.companyName || 'Target Company'}
                      </div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="text-lg font-bold font-mono tabular-nums text-[#D4FF33]">
                        {item.currentMatchScore}%
                      </span>
                      <div className="w-24 bg-white/10 h-1.5 rounded-full overflow-hidden mt-1.5">
                        <div
                          className="bg-[#D4FF33] h-full origin-left"
                          style={{ transform: `scaleX(${item.currentMatchScore / 100})` }}
                        />
                      </div>
                    </td>

                    <td className="py-4 px-4 font-mono tabular-nums font-semibold text-[#FF5D22] whitespace-nowrap">
                      {item.oaScore}%
                    </td>

                    <td className="py-4 px-4 font-mono tabular-nums font-semibold text-[#22D3EE] whitespace-nowrap">
                      {metSkills}/{item.skills.length}
                    </td>

                    <td className="py-4 px-4 text-sm text-[#B6B1A9] max-w-xs">
                      {gapSkills.length > 0 ? gapSkills.join(' · ') : 'All required skills verified'}
                    </td>

                    <td className="py-4 px-4 font-mono tabular-nums font-semibold text-[#F5F3EE] whitespace-nowrap">
                      {item.completedTaskIds.length}/{item.roadmap.length}
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <DinoButton
                          variant="cyan"
                          size="sm"
                          showDino={false}
                          onClick={() => onOpenAssessment(item.id)}
                        >
                          View
                        </DinoButton>
                        <DinoButton
                          variant="danger"
                          size="sm"
                          showDino={false}
                          onClick={() => onDeleteAssessment(item.id)}
                          aria-label={`Delete ${item.jobTitle}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </DinoButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
