import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FileText,
  Layers,
  ShieldCheck,
  Target,
  XCircle,
} from 'lucide-react';
import { MultilingualHero } from './MultilingualHero.tsx';
import { DinoButton } from './DinoButton.tsx';
import {
  ProblemMazeIllustration,
  RetroConsoleIllustration,
} from './PageIllustrations.tsx';

interface LandingOverviewPageProps {
  onGoToResume: () => void;
  onGoToTargetJob: () => void;
  onGoToCourses: () => void;
  onGoToCompare: () => void;
  onGoToAuth: () => void;
  onGoToRoadmap: () => void;
  onSelectPresetRole: (presetId: string) => void;
  hasResume: boolean;
  savedCount: number;
  isSignedIn: boolean;
}

const STEP_CARDS = [
  {
    num: '01',
    title: 'Resume & Time Budget',
    desc: 'Add your skills plus how many weeks and hours per day you can study.',
    hover: 'hover:border-[#22D3EE] hover:shadow-[6px_6px_0px_#22D3EE]',
    accent: 'text-[#22D3EE]',
    actionLabel: 'Open Resume & Skills',
    target: 'resume' as const,
    icon: FileText,
  },
  {
    num: '02',
    title: 'Quiz + Practical Proof Task',
    desc: 'Prove your skills through a short quiz and a timed hands-on coding/error-handling task.',
    hover: 'hover:border-[#FF5D22] hover:shadow-[6px_6px_0px_#FF5D22]',
    accent: 'text-[#FF5D22]',
    actionLabel: 'Paste Target Job',
    target: 'job' as const,
    icon: Target,
  },
  {
    num: '03',
    title: 'Ranked Reality Check',
    desc: 'See claimed vs. proved % vs. what the job needs, ranked by importance with exact failure reasons.',
    hover: 'hover:border-[#D4FF33] hover:shadow-[6px_6px_0px_#D4FF33]',
    accent: 'text-[#D4FF33]',
    actionLabel: 'Start Verification',
    target: 'job' as const,
    icon: ShieldCheck,
  },
  {
    num: '04',
    title: 'Career GPS & Retest',
    desc: 'Follow a week-by-week plan of what to learn, what to build, when to retest, and when to apply.',
    hover: 'hover:border-[#A855F7] hover:shadow-[6px_6px_0px_#A855F7]',
    accent: 'text-[#A855F7]',
    actionLabel: 'Explore GPS Roadmap',
    target: 'roadmap' as const,
    icon: Compass,
  },
];

export const LandingOverviewPage: React.FC<LandingOverviewPageProps> = ({
  onGoToResume,
  onGoToTargetJob,
  onGoToCourses,
  onGoToCompare,
  onGoToAuth,
  onGoToRoadmap,
  onSelectPresetRole,
  hasResume,
  savedCount,
  isSignedIn,
}) => {
  const handleStepClick = (target: 'resume' | 'job' | 'roadmap') => {
    if (target === 'resume') onGoToResume();
    else if (target === 'job') onGoToTargetJob();
    else onGoToRoadmap();
  };

  return (
    <div className="space-y-12">
      <MultilingualHero
        onFocusWorkspace={hasResume ? onGoToTargetJob : onGoToResume}
        onSelectPresetRole={onSelectPresetRole}
        onOpenCourses={onGoToCourses}
        primaryCtaLabel={hasResume ? 'Add Target Job' : 'Add Resume & Skills'}
      />

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-[#1A1A1A] border border-white/10 hover:border-[#FF5D22] hover:shadow-[6px_6px_0px_#FF5D22] transition-all duration-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-mono font-semibold text-[#FF5D22]">
                The Problem We Are Solving
              </span>
              <span className="text-base font-mono text-[#8C877E]">Guesswork Trap</span>
            </div>

            <ProblemMazeIllustration mode="problem" />

            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F3EE] text-balance">
              Resumes exaggerate. Generic roadmaps waste your valuable time.
            </h2>
            <p className="text-base text-[#C4BFB6] leading-relaxed">
              Students list Intermediate JavaScript or APIs after watching a single tutorial—only to fail when their code breaks on error responses. Static study plans waste weeks on HTML/CSS you already know while neglecting urgent must-have gaps.
            </p>

            <ul className="space-y-3 pt-1 text-[15px] text-[#E6E2DA]">
              <li className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <span>Keyword matching cannot tell if your code crashes on edge cases or API errors.</span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <span>Static plans never adapt when you learn faster or fall behind your schedule.</span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <span>Students never know clearly when they are ready to stop studying and start applying.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="bg-[#1A1A1A] border border-white/10 hover:border-[#D4FF33] hover:shadow-[6px_6px_0px_#D4FF33] transition-all duration-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-mono font-semibold text-[#D4FF33]">
                What Makes SkillGrout Unique
              </span>
              <span className="text-base font-mono text-[#22D3EE]">Career GPS &amp; Proof</span>
            </div>

            <ProblemMazeIllustration mode="solution" />

            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F3EE] text-balance">
              Job → Quiz → Proof Task → Ranked Gaps → Adaptive GPS Roadmap.
            </h2>
            <p className="text-base text-[#C4BFB6] leading-relaxed">
              Think of SkillGrout as a GPS for your career. Tell us the job you want and your daily study hours, prove your skills through a quiz and practical coding task, and follow a week-by-week plan that updates after every retest.
            </p>

            <ul className="space-y-3 pt-1 text-[15px] text-[#E6E2DA]">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#D4FF33] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#F5F3EE]">Ranked Reality Check:</strong> Compares what you claim vs. what you proved vs. what the job needs, showing exact failure reasons.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#22D3EE] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#F5F3EE]">Week-by-Week Career GPS:</strong> Minimal time on skills you already proved; maximum time on weak must-haves plus when to start applying.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#FF5D22] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#F5F3EE]">Retest &amp; Auto-Rebalance:</strong> Retest after key weeks; if your score rises from 20% to 55%, SkillGrout shifts remaining time to what is still weak.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F3EE]">
              How SkillGrout Works
            </h2>
            <p className="text-base text-[#A8A39B]">
              No guessing, no wasted weeks — just measurable progress toward your target job.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <DinoButton
              variant="orange"
              size="md"
              onClick={onGoToResume}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Step 1: Resume &amp; Skills
            </DinoButton>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEP_CARDS.map((step) => {
            const Icon = step.icon;
            return (
              <button
                key={step.num}
                type="button"
                onClick={() => handleStepClick(step.target)}
                className={`group text-left bg-[#1A1A1A] border-2 border-white/10 rounded-2xl p-6 flex flex-col justify-between gap-6 colorful-card-hover cursor-pointer ${step.hover}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`font-mono text-base font-bold ${step.accent}`}>
                      {step.num}.
                    </span>
                    <Icon className={`w-5 h-5 ${step.accent} transition-transform duration-150 group-hover:scale-110`} />
                  </div>
                  <h3 className="font-sans not-italic text-lg font-bold text-[#F5F3EE]">{step.title}</h3>
                  <p className="text-[15px] text-[#A8A39B] leading-relaxed">{step.desc}</p>
                </div>

                <div className={`inline-flex items-center gap-2 text-sm font-bold ${step.accent}`}>
                  <span>{step.actionLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-[#1A1A1A] border border-white/10 spectrum-border-hover rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-4 flex justify-center">
          <RetroConsoleIllustration className="w-56 sm:w-64" />
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="inline-flex items-center gap-2 text-base font-mono font-semibold text-[#22D3EE]">
            <Layers className="w-4 h-4" />
            <span>Built for Real Job Hunting</span>
          </div>

          <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#F5F3EE] text-balance">
            Track days left to your goal, follow your Career GPS, and retest anytime.
          </h2>
          <p className="text-base sm:text-[17px] text-[#C4BFB6] leading-relaxed max-w-2xl">
            Monitor work done vs. work left in your formal Employability Dashboard, adjust your study schedule automatically if you fall behind or speed up, and compare readiness across roles.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <DinoButton
              variant="lime"
              size="lg"
              onClick={onGoToTargetJob}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Paste Target Job
            </DinoButton>

            {!isSignedIn && (
              <DinoButton
                variant="violet"
                size="lg"
                onClick={onGoToAuth}
              >
                Create Student Account
              </DinoButton>
            )}

            {savedCount > 0 && (
              <DinoButton
                variant="cyan"
                size="lg"
                onClick={onGoToCompare}
              >
                Compare Jobs ({savedCount})
              </DinoButton>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
