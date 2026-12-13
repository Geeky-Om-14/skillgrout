import React, { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, Sparkles, Upload } from 'lucide-react';
import { SAMPLE_RESUME } from '../data/samplePresets.ts';
import { BLUEPRINT_LIMITS } from '../types.ts';
import { DinoButton } from './DinoButton.tsx';
import { ResumeScannerIllustration } from './PageIllustrations.tsx';

interface ResumeSkillsPageProps {
  resumeText: string;
  onResumeChange: (value: string) => void;
  onContinueToJob: () => void;
}

export const ResumeSkillsPage: React.FC<ResumeSkillsPageProps> = ({
  resumeText,
  onResumeChange,
  onContinueToJob,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadNotice(null);
    try {
      const text = await file.text();
      const cleaned = text.replace(/\u0000/g, '').trim();
      if (cleaned.length < 15) {
        setUploadNotice('Could not extract readable text from that file. Please paste your resume text below.');
        return;
      }
      onResumeChange(cleaned.slice(0, BLUEPRINT_LIMITS.RESUME_MAX));
      setUploadNotice(`Loaded "${file.name}" (${cleaned.length.toLocaleString()} chars).`);
    } catch {
      setUploadNotice('Unable to read file. Please paste your resume or skill list directly.');
    } finally {
      e.target.value = '';
    }
  };

  const hasEnough = resumeText.trim().length >= 15;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <section className="bg-[#16161A] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="text-base font-mono font-semibold text-[#22D3EE]">
            Step 01 · Candidate Profile
          </div>
          <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-[#F5F3EE]">
            Resume &amp; Claimed Skills
          </h1>
          <p className="text-base sm:text-[17px] text-[#C4BFB6] leading-relaxed">
            Paste your resume, project list, or self-assessed skills below. SkillGrout uses these claims as your baseline—then checks them against a real quiz and practical proof task.
          </p>
        </div>

        <ResumeScannerIllustration />
      </section>

      <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-base font-bold text-[#F5F3EE]">
            <FileText className="w-5 h-5 text-[#22D3EE]" />
            <span>Your Resume or Skill Inventory</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.json,.csv"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <DinoButton
              variant="outline"
              size="sm"
              showDino={false}
              leftIcon={<Upload className="w-4 h-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Upload .txt / .md
            </DinoButton>
            <DinoButton
              variant="lime"
              size="sm"
              showDino={false}
              leftIcon={<Sparkles className="w-4 h-4" />}
              onClick={() => {
                onResumeChange(SAMPLE_RESUME);
                setUploadNotice('Sample Frontend candidate resume loaded.');
              }}
            >
              Load Sample Resume
            </DinoButton>
          </div>
        </div>

        {uploadNotice && (
          <div className="bg-[#121212] border border-[#22D3EE]/35 rounded-xl px-4 py-2.5 text-sm text-[#22D3EE] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{uploadNotice}</span>
          </div>
        )}

        <textarea
          value={resumeText}
          onChange={(e) => onResumeChange(e.target.value.slice(0, BLUEPRINT_LIMITS.RESUME_MAX))}
          rows={14}
          placeholder="Paste your resume, coursework, GitHub projects, and claimed skill levels (e.g., HTML/CSS Advanced, JavaScript Intermediate, APIs Intermediate)..."
          className="w-full min-h-[280px] rounded-xl border border-white/15 bg-[#121212] px-4 py-4 text-[15px] text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#22D3EE] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/20 resize-y leading-relaxed"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/10">
          <span className="text-sm font-mono text-[#9C978E] tabular-nums">
            {resumeText.length.toLocaleString()} / {BLUEPRINT_LIMITS.RESUME_MAX.toLocaleString()} chars
            {hasEnough ? ' · Ready for Target Job' : ' · Enter at least 15 chars'}
          </span>

          <DinoButton
            variant="orange"
            size="lg"
            disabled={!hasEnough}
            onClick={onContinueToJob}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Continue to Step 02: Target Job
          </DinoButton>
        </div>
      </section>
    </div>
  );
};
