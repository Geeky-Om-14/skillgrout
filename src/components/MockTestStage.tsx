import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  ListChecks,
  Send,
  Timer,
} from 'lucide-react';
import type { GeneratedTestPayload } from '../types.ts';
import { DinoButton } from './DinoButton.tsx';
import { DinoProgressTrack } from './PageIllustrations.tsx';

export interface ProofTaskSubmission {
  submittedCode: string;
  timeSpentSeconds: number;
  timedOut: boolean;
}

interface MockTestStageProps {
  testPayload: GeneratedTestPayload;
  answers: Record<string, number>;
  onSelectAnswer: (questionId: string, optionIndex: number) => void;
  onSubmitTest: (proofSubmission: ProofTaskSubmission) => void;
  onCancelTest: () => void;
  isEvaluating: boolean;
  errorMessage: string | null;
  isRetest?: boolean;
  retestLabel?: string;
}

const OPTION_HOVER_COLORS = [
  'hover:border-[#FF5D22] hover:bg-[#FF5D22]/10',
  'hover:border-[#22D3EE] hover:bg-[#22D3EE]/10',
  'hover:border-[#D4FF33] hover:bg-[#D4FF33]/10',
  'hover:border-[#A855F7] hover:bg-[#A855F7]/10',
];

export const MockTestStage: React.FC<MockTestStageProps> = ({
  testPayload,
  answers,
  onSelectAnswer,
  onSubmitTest,
  onCancelTest,
  isEvaluating,
  errorMessage,
  isRetest = false,
  retestLabel,
}) => {
  const [stage, setStage] = useState<'quiz' | 'proof'>('quiz');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [quizSeconds, setQuizSeconds] = useState(0);
  const [proofSecondsSpent, setProofSecondsSpent] = useState(0);
  const [proofCode, setProofCode] = useState(testPayload.proofTask?.starterCode || '');

  useEffect(() => {
    setProofCode(testPayload.proofTask?.starterCode || '');
    setCurrentIdx(0);
    setStage('quiz');
    setQuizSeconds(0);
    setProofSecondsSpent(0);
  }, [testPayload.proofTask?.id]);

  const timeLimitSeconds = Math.max(
    60,
    (testPayload.proofTask?.timeLimitMinutes || 15) * 60
  );

  useEffect(() => {
    const interval = setInterval(() => {
      if (stage === 'quiz') {
        setQuizSeconds((prev) => prev + 1);
      } else {
        setProofSecondsSpent((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [stage]);

  const questions = testPayload.questions;
  const activeQ = questions[currentIdx];
  const answeredCount = questions.filter((q) => typeof answers[q.id] === 'number').length;

  const proofRemainingSeconds = Math.max(0, timeLimitSeconds - proofSecondsSpent);
  const proofTimedOut = proofSecondsSpent >= timeLimitSeconds;

  const formatTimer = (secsTotal: number) => {
    const m = String(Math.floor(secsTotal / 60)).padStart(2, '0');
    const s = String(secsTotal % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleFinalSubmit = () => {
    onSubmitTest({
      submittedCode: proofCode,
      timeSpentSeconds: proofSecondsSpent,
      timedOut: proofTimedOut,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Status */}
      <div className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm text-[#A8A39B] flex flex-wrap items-center gap-2">
              <span className="text-[#FF5D22] font-semibold">
                {isRetest
                  ? `SkillGrout Retest (${retestLabel || 'Checkpoint'})`
                  : 'SkillGrout Verification: Quiz + Practical Proof Task'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{testPayload.companyName}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#F5F3EE]">
              {testPayload.jobTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <div>
              <span className="text-xs text-[#9C978E] block">
                {stage === 'quiz' ? 'Quiz Elapsed' : 'Proof Timer Left'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-lg font-bold font-mono tabular-nums ${
                  stage === 'proof' && proofRemainingSeconds <= 120
                    ? 'text-rose-400'
                    : 'text-[#22D3EE]'
                }`}
              >
                <Clock className="w-4 h-4" />
                {stage === 'quiz'
                  ? formatTimer(quizSeconds)
                  : formatTimer(proofRemainingSeconds)}
              </span>
            </div>

            <div>
              <span className="text-xs text-[#9C978E] block">Quiz Progress</span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#D4FF33]">
                {answeredCount}/{questions.length}
              </span>
            </div>

            <DinoButton
              variant="outline"
              size="sm"
              showDino={false}
              onClick={onCancelTest}
              disabled={isEvaluating}
            >
              Cancel
            </DinoButton>
          </div>
        </div>

        {/* 2-Stage Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setStage('quiz')}
            className={`p-3.5 rounded-xl border-2 text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
              stage === 'quiz'
                ? 'border-[#D4FF33] bg-[#D4FF33]/10 text-[#F5F3EE]'
                : 'border-white/10 bg-[#121212] text-[#A8A39B] hover:border-white/25'
            }`}
          >
            <div className="flex items-center gap-3">
              <ListChecks className="w-5 h-5 text-[#D4FF33] shrink-0" />
              <div>
                <div className="text-sm font-bold">Part 1: Diagnostic Quiz</div>
                <div className="text-xs text-[#9C978E]">
                  {answeredCount}/{questions.length} questions answered
                </div>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-[#D4FF33]">
              {stage === 'quiz' ? 'ACTIVE' : 'OPEN'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStage('proof')}
            className={`p-3.5 rounded-xl border-2 text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
              stage === 'proof'
                ? 'border-[#FF5D22] bg-[#FF5D22]/15 text-[#F5F3EE]'
                : 'border-white/10 bg-[#121212] text-[#A8A39B] hover:border-[#FF5D22]/50'
            }`}
          >
            <div className="flex items-center gap-3">
              <Code2 className="w-5 h-5 text-[#FF5D22] shrink-0" />
              <div>
                <div className="text-sm font-bold">Part 2: Timed Practical Proof Task</div>
                <div className="text-xs text-[#9C978E]">
                  {testPayload.proofTask.timeLimitMinutes} min time limit ·{' '}
                  {testPayload.proofTask.skillNames.join(', ')}
                </div>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-[#FF5D22]">
              {stage === 'proof' ? 'ACTIVE' : 'OPEN'}
            </span>
          </button>
        </div>

        <DinoProgressTrack
          answered={answeredCount + (proofCode.trim() !== testPayload.proofTask.starterCode.trim() ? 1 : 0)}
          total={questions.length + 1}
        />
      </div>

      {errorMessage && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-5 py-4 flex items-start gap-3 text-[15px] text-rose-200">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />
          <div>
            <p className="font-semibold">Could not submit assessment</p>
            <p className="text-rose-300 mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {stage === 'quiz' && activeQ && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div className="text-sm text-[#A8A39B] flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#F5F3EE] font-mono tabular-nums">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#22D3EE] font-semibold">{activeQ.skillName}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#FF5D22] font-semibold">{activeQ.difficulty}</span>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-sans not-italic text-lg sm:text-xl font-semibold text-[#F5F3EE] leading-relaxed whitespace-pre-line">
                {activeQ.prompt}
              </h2>

              {activeQ.codeSnippet && (
                <pre className="bg-[#101010] border border-white/10 text-[#D4FF33] rounded-xl p-4 text-sm font-code overflow-x-auto leading-relaxed">
                  <code>{activeQ.codeSnippet}</code>
                </pre>
              )}
            </div>

            <div className="space-y-3 pt-2" role="radiogroup" aria-label={`Question ${currentIdx + 1} options`}>
              {activeQ.options.map((opt, idx) => {
                const selected = answers[activeQ.id] === idx;
                const letter = ['A', 'B', 'C', 'D'][idx] || String(idx + 1);
                return (
                  <button
                    key={`${activeQ.id}-${idx}`}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSelectAnswer(activeQ.id, idx)}
                    className={`w-full text-left px-4 py-4 rounded-xl border-2 transition-all duration-150 flex items-start gap-3.5 min-h-[52px] cursor-pointer ${
                      selected
                        ? 'bg-[#FF5D22]/15 border-[#FF5D22] text-[#F5F3EE] shadow-[4px_4px_0px_#FF5D22]'
                        : `bg-[#141414] border-white/15 text-[#E6E2DA] hover:-translate-y-0.5 ${
                            OPTION_HOVER_COLORS[idx % OPTION_HOVER_COLORS.length]
                          }`
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-md text-sm font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        selected ? 'bg-[#FF5D22] text-[#121212]' : 'bg-[#262626] text-[#B6B1A9]'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="text-[15px] leading-relaxed">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/10">
              <DinoButton
                variant="outline"
                size="md"
                showDino={false}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
              >
                Previous
              </DinoButton>

              {currentIdx < questions.length - 1 ? (
                <DinoButton
                  variant="lime"
                  size="md"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                >
                  Next Question
                </DinoButton>
              ) : (
                <DinoButton
                  variant="orange"
                  size="md"
                  onClick={() => setStage('proof')}
                  rightIcon={<Code2 className="w-4 h-4" />}
                >
                  Continue to Timed Proof Task
                </DinoButton>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4 bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="font-sans not-italic text-base font-bold text-[#F5F3EE]">Question Navigator</h3>
              <p className="text-sm text-[#9C978E] mt-0.5">
                Answer the quiz, then complete Part 2: Practical Proof Task.
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {questions.map((q, idx) => {
                const isAnswered = typeof answers[q.id] === 'number';
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-11 rounded-lg text-sm font-mono font-bold tabular-nums border-2 transition-all duration-150 flex items-center justify-center cursor-pointer ${
                      isCurrent
                        ? 'border-[#FF5D22] bg-[#FF5D22] text-[#121212] scale-105 shadow-[2px_2px_0px_#D4FF33]'
                        : isAnswered
                        ? 'border-[#10B981]/60 bg-[#10B981]/15 text-[#34D399] hover:border-[#D4FF33]'
                        : 'border-white/15 bg-[#141414] text-[#9C978E] hover:border-[#22D3EE] hover:text-[#22D3EE]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3">
              {answeredCount === questions.length ? (
                <div className="flex items-center gap-2 text-sm text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>All quiz questions answered. Proceed to Proof Task.</span>
                </div>
              ) : (
                <p className="text-sm text-[#8C877E]">
                  {questions.length - answeredCount} quiz questions remaining.
                </p>
              )}

              <DinoButton
                variant="cyan"
                size="md"
                fullWidth
                onClick={() => setStage('proof')}
                rightIcon={<Code2 className="w-4 h-4" />}
              >
                Open Practical Proof Task
              </DinoButton>
            </div>
          </aside>
        </div>
      )}

      {stage === 'proof' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div className="inline-flex items-center gap-2 text-sm font-mono font-bold text-[#FF5D22]">
                <Timer className="w-4 h-4" />
                <span>TIME LIMIT: {testPayload.proofTask.timeLimitMinutes} MINS</span>
              </div>
              <span className="text-xs font-mono text-[#22D3EE] uppercase">
                {testPayload.proofTask.language}
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="font-sans not-italic text-xl font-bold text-[#F5F3EE]">
                {testPayload.proofTask.title}
              </h2>
              <p className="text-sm text-[#22D3EE] font-semibold">
                Tests: {testPayload.proofTask.skillNames.join(' · ')}
              </p>
              <p className="text-[15px] text-[#C4BFB6] leading-relaxed whitespace-pre-line">
                {testPayload.proofTask.scenario}
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#D4FF33]">
                Acceptance Criteria (Checked on Evaluation)
              </div>
              <ul className="space-y-2 text-sm text-[#E6E2DA]">
                {testPayload.proofTask.requirements.map((req, idx) => (
                  <li
                    key={idx}
                    className="bg-[#121212] border border-white/10 rounded-lg px-3.5 py-2.5 flex items-start gap-2.5"
                  >
                    <span className="font-mono font-bold text-[#FF5D22]">
                      {idx + 1}.
                    </span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            {proofTimedOut && (
              <div className="bg-amber-500/10 border border-amber-500/35 rounded-xl px-4 py-3 text-xs text-amber-200">
                Time limit reached — submit your current implementation now so SkillGrout can score what you proved and highlight what broke.
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="proof-code-editor" className="text-sm font-bold text-[#F5F3EE]">
                Your Practical Solution Workspace
              </label>
              <button
                type="button"
                onClick={() => setProofCode(testPayload.proofTask.starterCode)}
                className="text-xs text-[#9C978E] hover:text-[#F5F3EE] underline cursor-pointer"
              >
                Reset starter code
              </button>
            </div>

            <textarea
              id="proof-code-editor"
              value={proofCode}
              onChange={(e) => setProofCode(e.target.value.slice(0, 8000))}
              rows={16}
              spellCheck={false}
              className="w-full min-h-[340px] rounded-xl border border-white/15 bg-[#0E0E11] px-4 py-4 text-sm font-code text-[#D4FF33] placeholder:text-[#6E6A63] focus:border-[#FF5D22] focus:outline-none resize-y leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
              <DinoButton
                variant="outline"
                size="md"
                showDino={false}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
                onClick={() => setStage('quiz')}
                disabled={isEvaluating}
              >
                Back to Quiz
              </DinoButton>

              <DinoButton
                variant="orange"
                size="lg"
                onClick={handleFinalSubmit}
                disabled={isEvaluating}
                loading={isEvaluating}
                loadingText={
                  isRetest
                    ? 'Grading Retest & Rebalancing GPS...'
                    : 'Grading Proof Task & Building GPS...'
                }
                rightIcon={<Send className="w-4 h-4" />}
              >
                {isRetest ? 'Submit Retest & Rebalance Roadmap' : 'Submit Quiz & Proof Task'}
              </DinoButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
