import React from 'react';
import { RunningDinoSprite } from './DinoButton.tsx';

export const ResumeScannerIllustration: React.FC = () => (
  <div className="relative w-36 h-32 shrink-0 rounded-2xl bg-[#121212] border border-white/15 p-3 flex items-center justify-center overflow-hidden">
    <svg viewBox="0 0 110 96" className="w-full h-full" aria-hidden="true">
      <rect x="18" y="8" width="74" height="80" rx="6" fill="#1A1A20" stroke="#22D3EE" strokeWidth="2" />
      <rect x="28" y="20" width="28" height="6" rx="2" fill="#FF5D22" />
      <rect x="28" y="34" width="52" height="4" rx="1.5" fill="#F5F3EE" opacity="0.65" />
      <rect x="28" y="44" width="44" height="4" rx="1.5" fill="#F5F3EE" opacity="0.45" />
      <rect x="28" y="54" width="50" height="4" rx="1.5" fill="#D4FF33" opacity="0.7" />
      <rect x="28" y="64" width="36" height="4" rx="1.5" fill="#22D3EE" opacity="0.7" />
    </svg>
    <div className="animate-scan-beam absolute inset-x-4 top-2 h-0.5 bg-[#D4FF33] shadow-[0_0_10px_#D4FF33]" />
  </div>
);

export const TargetRadarIllustration: React.FC = () => (
  <div className="relative w-36 h-32 shrink-0 rounded-2xl bg-[#121212] border border-white/15 p-3 flex items-center justify-center">
    <svg viewBox="0 0 100 100" className="w-24 h-24" aria-hidden="true">
      <circle cx="50" cy="50" r="40" fill="none" stroke="#FF5D22" strokeOpacity="0.3" strokeWidth="2" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="#22D3EE" strokeOpacity="0.5" strokeWidth="2" />
      <circle cx="50" cy="50" r="14" fill="none" stroke="#D4FF33" strokeWidth="2" />
      <circle cx="50" cy="50" r="4" fill="#D4FF33" />
      <circle cx="72" cy="30" r="4" fill="#FF5D22" />
      <circle cx="30" cy="68" r="3.5" fill="#22D3EE" />
    </svg>
  </div>
);

export const RolePresetIcon: React.FC<{ presetId: string }> = ({ presetId }) => {
  const color =
    presetId.includes('frontend')
      ? '#22D3EE'
      : presetId.includes('data')
      ? '#D4FF33'
      : '#FF5D22';

  return (
    <div
      className="w-11 h-11 rounded-xl border border-white/15 bg-[#121212] flex items-center justify-center shrink-0"
      style={{ color }}
    >
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        {presetId.includes('frontend') ? (
          <>
            <rect x="3" y="4" width="18" height="14" rx="2" />
            <path d="M8 21h8M12 18v3" />
          </>
        ) : presetId.includes('data') ? (
          <>
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
          </>
        ) : (
          <>
            <rect x="4" y="4" width="16" height="6" rx="1.5" />
            <rect x="4" y="14" width="16" height="6" rx="1.5" />
          </>
        )}
      </svg>
    </div>
  );
};

export const ProblemMazeIllustration: React.FC<{ mode: 'problem' | 'solution' }> = ({ mode }) => (
  <div className="rounded-xl bg-[#121212] border border-white/10 p-4 flex items-center justify-between gap-4">
    {mode === 'problem' ? (
      <svg viewBox="0 0 260 56" className="w-full h-14" aria-hidden="true">
        <path
          d="M12 28 H65 V12 H115 V44 H165 V18 H210"
          fill="none"
          stroke="#FB7185"
          strokeWidth="3"
          strokeDasharray="6 4"
        />
        <circle cx="12" cy="28" r="5" fill="#F5F3EE" />
        <text x="218" y="33" fill="#FB7185" fontSize="14" fontWeight="bold">?</text>
      </svg>
    ) : (
      <svg viewBox="0 0 260 56" className="w-full h-14" aria-hidden="true">
        <path d="M12 28 H236" fill="none" stroke="#D4FF33" strokeWidth="3.5" />
        <circle cx="12" cy="28" r="5" fill="#22D3EE" />
        <circle cx="90" cy="28" r="5" fill="#FF5D22" />
        <circle cx="168" cy="28" r="5" fill="#A855F7" />
        <circle cx="240" cy="28" r="6" fill="#D4FF33" />
      </svg>
    )}
  </div>
);

export const RetroConsoleIllustration: React.FC<{ className?: string }> = ({ className = 'w-56' }) => (
  <div className={`animate-float-slow bg-[#121212] border-2 border-[#FF5D22] rounded-3xl p-4 shadow-[6px_6px_0px_#22D3EE] ${className}`}>
    <div className="bg-[#1A1A22] border border-white/15 rounded-xl p-4 flex flex-col items-center justify-center gap-3">
      <div className="animate-dino-jump">
        <RunningDinoSprite className="w-16 h-12 text-[#D4FF33]" dustColor="#FF5D22" />
      </div>
      <div className="w-full h-1 bg-[#FF5D22] rounded-full" />
      <div className="flex items-center justify-between w-full text-[11px] font-mono text-[#22D3EE]">
        <span>GPS ACTIVE</span>
        <span>LV. UP</span>
      </div>
    </div>
  </div>
);

export const DinoProgressTrack: React.FC<{ answered: number; total: number }> = ({
  answered,
  total,
}) => {
  const pct = total > 0 ? Math.min(100, Math.round((answered / total) * 100)) : 0;
  return (
    <div className="space-y-1.5">
      <div className="relative h-2.5 bg-[#121212] border border-white/15 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#FF5D22] via-[#D4FF33] to-[#22D3EE] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const VerdictTrophyIllustration: React.FC<{ score: number }> = ({ score }) => {
  const color = score >= 75 ? '#D4FF33' : score >= 50 ? '#22D3EE' : '#FF5D22';
  return (
    <div
      className="w-20 h-20 rounded-2xl bg-[#121212] border-2 flex flex-col items-center justify-center shrink-0"
      style={{ borderColor: color }}
    >
      <span className="font-mono text-2xl font-bold tabular-nums" style={{ color }}>
        {score}%
      </span>
      <span className="text-[10px] font-bold uppercase tracking-wider text-[#9C978E]">
        Match
      </span>
    </div>
  );
};
