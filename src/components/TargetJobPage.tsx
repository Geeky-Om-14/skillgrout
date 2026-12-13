import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileEdit,
  Radar,
  Sparkles,
} from 'lucide-react';
import { SAMPLE_JOBS } from '../data/samplePresets.ts';
import { BLUEPRINT_LIMITS, type AssessmentRecord } from '../types.ts';
import { DinoButton } from './DinoButton.tsx';
import {
  RolePresetIcon,
  TargetRadarIllustration,
} from './PageIllustrations.tsx';

interface TargetJobPageProps {
  resumeText: string;
  jobTitle: string;
  onJobTitleChange: (value: string) => void;
  companyName: string;
  onCompanyNameChange: (value: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (value: string) => void;
  timeCommitmentWeeks: number;
  onTimeCommitmentWeeksChange: (weeks: number) => void;
  hoursPerDay: number;
  onHoursPerDayChange: (hours: number) => void;
  onStartTest: () => void;
  isGenerating: boolean;
  errorMessage: string | null;
  onGoToResume: () => void;
  savedAssessments: AssessmentRecord[];
  onOpenAssessment: (id: string) => void;
}

const PRESET_CARD_STYLES = [
  {
    border: 'hover:border-[#22D3EE] hover:shadow-[5px_5px_0px_#22D3EE]',
    tagColor: 'text-[#22D3EE]',
    tag: 'JS · APIs · HTML/CSS',
  },
  {
    border: 'hover:border-[#FF5D22] hover:shadow-[5px_5px_0px_#FF5D22]',
    tagColor: 'text-[#FF5D22]',
    tag: 'SQL · Python · FastAPI',
  },
  {
    border: 'hover:border-[#D4FF33] hover:shadow-[5px_5px_0px_#D4FF33]',
    tagColor: 'text-[#D4FF33]',
    tag: 'SQL · Pandas · A/B Testing',
  },
];

const CARD_HOVER_ACCENTS = [
  'hover:border-[#FF5D22] hover:shadow-[5px_5px_0px_#FF5D22]',
  'hover:border-[#D4FF33] hover:shadow-[5px_5px_0px_#D4FF33]',
  'hover:border-[#22D3EE] hover:shadow-[5px_5px_0px_#22D3EE]',
];

const JD_DETECTION_TOPICS = [
  { label: 'JavaScript / Async', keys: ['javascript', 'async', 'es6', 'closure'] },
  { label: 'API & Error Handling', keys: ['api', 'rest', 'fetch', 'error', 'http'] },
  { label: 'HTML / CSS', keys: ['html', 'css', 'flexbox', 'grid', 'responsive'] },
  { label: 'SQL & Joins', keys: ['sql', 'join', 'cte', 'window function', 'postgres'] },
  { label: 'Python / FastAPI', keys: ['python', 'pandas', 'fastapi', 'flask'] },
  { label: 'React / TypeScript', keys: ['react', 'typescript', 'hooks'] },
  { label: 'Algorithms / DSA', keys: ['algorithm', 'data structure', 'complexity', 'dsa'] },
  { label: 'Git & Testing', keys: ['git', 'test', 'debug', 'docker'] },
];

export const TargetJobPage: React.FC<TargetJobPageProps> = ({
  resumeText,
  jobTitle,
  onJobTitleChange,
  companyName,
  onCompanyNameChange,
  jobDescription,
  onJobDescriptionChange,
  timeCommitmentWeeks,
  onTimeCommitmentWeeksChange,
  hoursPerDay,
  onHoursPerDayChange,
  onStartTest,
  isGenerating,
  errorMessage,
  onGoToResume,
  savedAssessments,
  onOpenAssessment,
}) => {
  const hasResume = resumeText.trim().length >= 15;
  const hasJob = jobDescription.trim().length >= 20;
  const canStartTest = hasResume && hasJob && !isGenerating;

  const detectedJdTopics = useMemo(() => {
    const lower = jobDescription.toLowerCase();
    return JD_DETECTION_TOPICS.filter((topic) =>
      topic.keys.some((k) => lower.includes(k))
    );
  }, [jobDescription]);

  const applySampleJob = (presetId: string) => {
    const preset = SAMPLE_JOBS.find((j) => j.id === presetId);
    if (!preset) return;
    onJobTitleChange(preset.title);
    onCompanyNameChange(preset.company);
    onJobDescriptionChange(preset.description);
  };

  const totalStudyHours = Math.round(timeCommitmentWeeks * 7 * hoursPerDay);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <section className="bg-[#16161A] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="text-base font-mono font-semibold text-[#FF5D22]">
            Step 02 · Target Job &amp; Time Budget
          </div>
          <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-[#F5F3EE]">
            Target Job Description
          </h1>
          <p className="text-base sm:text-[17px] text-[#C4BFB6] leading-relaxed">
            Paste the job you want and set how many weeks and daily hours you have. SkillGrout tests your real skills with a short quiz plus a timed practical proof task, ranks your gaps, and plots your Career GPS.
          </p>
        </div>

        <TargetRadarIllustration />
      </section>

      <section className="bg-[#1A1A1A] border border-white/10 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-[15px]">
          {hasResume ? (
            <>
              <CheckCircle2 className="w-5 h-5 text-[#D4FF33] shrink-0" />
              <span className="text-[#E6E2DA]">
                Resume &amp; Skills loaded (
                <span className="font-mono font-semibold text-[#D4FF33]">
                  {resumeText.trim().length.toLocaleString()} chars
                </span>
                )
              </span>
            </>
          ) : (
            <>
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="text-amber-200">
                No resume or skills added yet. Add your resume before starting verification.
              </span>
            </>
          )}
        </div>
        <DinoButton
          variant="outline"
          size="sm"
          showDino={false}
          leftIcon={<FileEdit className="w-4 h-4" />}
          onClick={onGoToResume}
        >
          {hasResume ? 'Edit Resume & Skills' : 'Add Resume & Skills'}
        </DinoButton>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-base font-mono font-semibold text-[#A8A39B]">
            QUICK-LOAD A TARGET ROLE PRESET
          </span>
          <span className="text-sm text-[#8C877E]">Click any role card to fill inputs</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SAMPLE_JOBS.map((preset, idx) => {
            const style = PRESET_CARD_STYLES[idx % PRESET_CARD_STYLES.length];
            const isSelected = jobTitle === preset.title && companyName === preset.company;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applySampleJob(preset.id)}
                className={`text-left bg-[#1A1A1A] border-2 rounded-2xl p-4 flex items-start gap-3.5 colorful-card-hover cursor-pointer ${
                  isSelected
                    ? 'border-[#D4FF33] shadow-[5px_5px_0px_#D4FF33]'
                    : `border-white/15 ${style.border}`
                }`}
              >
                <RolePresetIcon presetId={preset.id} />
                <div className="min-w-0 space-y-1">
                  <div className={`text-sm font-mono font-semibold ${style.tagColor}`}>
                    {style.tag}
                  </div>
                  <h2 className="font-sans not-italic text-[15px] font-bold text-[#F5F3EE] truncate">
                    {preset.title}
                  </h2>
                  <p className="text-sm text-[#9C978E] truncate">{preset.company}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-[#1A1A1A] border border-white/10 hover:border-[#FF5D22]/80 transition-colors duration-200 rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="target-job-title" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                Role Title (optional)
              </label>
              <input
                id="target-job-title"
                type="text"
                value={jobTitle}
                onChange={(e) => onJobTitleChange(e.target.value.slice(0, BLUEPRINT_LIMITS.JOB_TITLE_MAX))}
                placeholder="e.g. Frontend Developer"
                className="w-full rounded-lg border border-white/15 bg-[#121212] px-4 py-3 text-[15px] text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#FF5D22] focus:outline-none focus:ring-2 focus:ring-[#FF5D22]/20 transition-colors"
              />
            </div>
            <div>
              <label htmlFor="target-company-name" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                Company (optional)
              </label>
              <input
                id="target-company-name"
                type="text"
                value={companyName}
                onChange={(e) => onCompanyNameChange(e.target.value.slice(0, BLUEPRINT_LIMITS.COMPANY_NAME_MAX))}
                placeholder="e.g. PixelForge Labs"
                className="w-full rounded-lg border border-white/15 bg-[#121212] px-4 py-3 text-[15px] text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#FF5D22] focus:outline-none focus:ring-2 focus:ring-[#FF5D22]/20 transition-colors"
              />
            </div>
          </div>

          {/* Career GPS Time Budget */}
          <div className="bg-[#121212] border border-white/15 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-[#D4FF33]">
                Your Career GPS Time Budget
              </div>
              <span className="font-mono text-xs text-[#22D3EE] tabular-nums">
                ~{totalStudyHours} total study hrs across {timeCommitmentWeeks} wks
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="gps-input-weeks" className="flex items-center gap-1.5 text-xs font-semibold text-[#C4BFB6] mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#FF5D22]" />
                  Target Timeline (Weeks)
                </label>
                <input
                  id="gps-input-weeks"
                  type="number"
                  min={1}
                  max={52}
                  value={timeCommitmentWeeks}
                  onChange={(e) =>
                    onTimeCommitmentWeeksChange(Math.max(1, Math.min(52, Number(e.target.value) || 6)))
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#1A1A1A] px-3.5 py-2.5 text-sm font-mono font-bold text-[#F5F3EE] focus:border-[#FF5D22] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="gps-input-hours" className="flex items-center gap-1.5 text-xs font-semibold text-[#C4BFB6] mb-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#22D3EE]" />
                  Available Hours Per Day
                </label>
                <input
                  id="gps-input-hours"
                  type="number"
                  step={0.5}
                  min={0.5}
                  max={16}
                  value={hoursPerDay}
                  onChange={(e) =>
                    onHoursPerDayChange(Math.max(0.5, Math.min(16, Number(e.target.value) || 2)))
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#1A1A1A] px-3.5 py-2.5 text-sm font-mono font-bold text-[#F5F3EE] focus:border-[#22D3EE] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="target-job-desc" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
              Job Description &amp; Required Skills
            </label>
            <textarea
              id="target-job-desc"
              value={jobDescription}
              onChange={(e) => onJobDescriptionChange(e.target.value.slice(0, BLUEPRINT_LIMITS.JD_MAX))}
              placeholder="Paste the job responsibilities, must-have vs basic skills, and technical expectations..."
              rows={10}
              className="w-full min-h-[220px] rounded-xl border border-white/15 bg-[#121212] px-4 py-4 text-[15px] text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#FF5D22] focus:outline-none focus:ring-2 focus:ring-[#FF5D22]/20 resize-y transition-colors leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between text-sm text-[#9C978E] pt-2 border-t border-white/10">
            <span>Extracts Must-Have vs Basic requirements + builds Quiz &amp; Proof Task</span>
            <span className="text-base font-mono tabular-nums">
              {jobDescription.length.toLocaleString()} / {BLUEPRINT_LIMITS.JD_MAX.toLocaleString()} chars
            </span>
          </div>
        </section>

        <aside className="lg:col-span-4 bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 space-y-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-base font-mono font-semibold text-[#FF5D22]">
              <Radar className="w-4 h-4" />
              <span>DIAGNOSTIC PREVIEW</span>
            </div>
            <h2 className="font-display text-3xl font-bold text-[#F5F3EE]">
              Topics Detected
            </h2>
            <p className="text-sm text-[#A8A39B]">
              Live keywords extracted from your pasted job description.
            </p>
          </div>

          {detectedJdTopics.length > 0 ? (
            <div className="space-y-2.5">
              {detectedJdTopics.map((topic, idx) => {
                const colors = ['#FF5D22', '#22D3EE', '#D4FF33', '#A855F7', '#FBBF24'];
                const accent = colors[idx % colors.length];
                return (
                  <div
                    key={topic.label}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#121212] border border-white/10 text-sm"
                  >
                    <span className="text-[#F5F3EE] font-semibold">{topic.label}</span>
                    <span className="font-mono font-bold text-sm" style={{ color: accent }}>
                      Verified
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-[#121212] border border-white/10 p-4 text-sm text-[#9C978E] leading-relaxed">
              Paste a job description or pick one of the 3 role presets above to preview which skill modules will be tested.
            </div>
          )}

          <div className="pt-3 border-t border-white/10 space-y-2 text-sm text-[#A8A39B]">
            <div className="flex justify-between items-center">
              <span>Stage 1</span>
              <span className="font-mono text-[15px] font-semibold text-[#F5F3EE]">8 Quiz Questions</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Stage 2</span>
              <span className="font-mono text-[15px] font-semibold text-[#22D3EE]">Timed Proof Task</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Output</span>
              <span className="font-mono text-[15px] font-semibold text-[#D4FF33]">Ranked Gaps + GPS</span>
            </div>
          </div>
        </aside>
      </div>

      {errorMessage && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-5 py-4 flex items-start gap-3 text-[15px] text-rose-200">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />
          <div>
            <p className="font-semibold">Unable to generate assessment</p>
            <p className="text-rose-300 mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      <section className="bg-[#1A1A1A] border border-white/10 spectrum-border-hover rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-base font-mono font-semibold text-[#D4FF33]">
            <Sparkles className="w-4 h-4" />
            <span>READY FOR REALITY CHECK</span>
          </div>
          <h2 className="font-sans not-italic text-lg font-bold text-[#F5F3EE]">Prove your skills &amp; plot your Career GPS</h2>
          <p className="text-[15px] text-[#A8A39B]">
            {!hasResume
              ? 'Add your resume or skills on Step 01 first to calibrate your diagnostic.'
              : `Launch an 8-question quiz + timed proof task and get a ${timeCommitmentWeeks}-week (${hoursPerDay} hrs/day) roadmap.`}
          </p>
        </div>

        <DinoButton
          variant="orange"
          size="lg"
          onClick={onStartTest}
          disabled={!canStartTest}
          loading={isGenerating}
          loadingText="Building Quiz & Proof Task..."
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          Start Quiz &amp; Proof Task
        </DinoButton>
      </section>

      {savedAssessments.length > 0 && (
        <section className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl font-bold text-[#F5F3EE]">Previously Assessed Roles</h2>
            <span className="text-base text-[#9C978E] font-mono tabular-nums">
              {savedAssessments.length} {savedAssessments.length === 1 ? 'role' : 'roles'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {savedAssessments.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenAssessment(item.id)}
                className={`text-left bg-[#1A1A1A] border-2 border-white/10 rounded-xl p-5 colorful-card-hover flex flex-col justify-between gap-3 cursor-pointer ${
                  CARD_HOVER_ACCENTS[idx % CARD_HOVER_ACCENTS.length]
                }`}
              >
                <div>
                  <div className="text-sm text-[#9C978E]">
                    {item.companyName || 'Target Company'} · <span className="text-[#22D3EE] font-semibold">Score {item.oaScore}%</span>
                  </div>
                  <h3 className="font-sans not-italic text-base font-bold text-[#F5F3EE] mt-1 line-clamp-1">
                    {item.jobTitle}
                  </h3>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-sm">
                  <span className="text-base font-mono font-bold text-[#D4FF33]">{item.currentMatchScore}% Match</span>
                  <span className="text-[#9C978E] font-medium">Open Dashboard</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
