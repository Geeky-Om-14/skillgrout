import React, { useEffect, useState } from 'react';
import { ArrowDownRight, Play } from 'lucide-react';
import { PixelTrailOverlay } from './PixelTrailOverlay.tsx';
import { DinoButton } from './DinoButton.tsx';

interface MultilingualHeroProps {
  onFocusWorkspace: () => void;
  onSelectPresetRole: (presetId: string) => void;
  onOpenCourses: () => void;
  primaryCtaLabel?: string;
}

const GREETINGS = [
  { text: 'Hello! Ready to test?', lang: 'EN', accent: '#D4FF33' },
  { text: 'Namaste! Let’s verify skills.', lang: 'HI', accent: '#FF5D22' },
  { text: 'Hola! Prove your stack.', lang: 'ES', accent: '#22D3EE' },
  { text: 'Bonjour! Close the gap.', lang: 'FR', accent: '#FBBF24' },
  { text: 'Konnichiwa! Plot your GPS.', lang: 'JA', accent: '#C084FC' },
];

const SKILL_TILES = [
  { label: 'PY', name: 'Python', bg: '#E63946', text: '#FFF8F0', presetId: 'preset-backend-py' },
  { label: 'SQL', name: 'SQL Joins', bg: '#F4A261', text: '#121212', presetId: 'preset-data-analyst' },
  { label: 'API', name: 'APIs', bg: '#E9C46A', text: '#121212', presetId: 'preset-frontend-react' },
  { label: 'TS', name: 'TypeScript', bg: '#2A9D8F', text: '#FFF8F0', presetId: 'preset-frontend-react' },
  { label: 'JS', name: 'JavaScript', bg: '#38BDF8', text: '#121212', presetId: 'preset-frontend-react' },
  { label: 'DSA', name: 'Algorithms', bg: '#FF5D22', text: '#121212', presetId: 'preset-backend-py' },
  { label: 'GIT', name: 'Git Flow', bg: '#10B981', text: '#121212', presetId: 'preset-frontend-react' },
  { label: 'ML', name: 'Pandas/ML', bg: '#A855F7', text: '#FFF8F0', presetId: 'preset-data-analyst' },
  { label: 'ERR', name: 'Error QA', bg: '#D4FF33', text: '#121212', presetId: 'preset-frontend-react' },
];

export const MultilingualHero: React.FC<MultilingualHeroProps> = ({
  onFocusWorkspace,
  onSelectPresetRole,
  onOpenCourses,
  primaryCtaLabel = 'Start Assessment',
}) => {
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [activeMode, setActiveMode] = useState<'oa' | 'roadmap'>('oa');
  const [hoveredTile, setHoveredTile] = useState<string | null>(null);
  const [isAvatarHovered, setIsAvatarHovered] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setGreetingIndex((prev) => (prev + 1) % GREETINGS.length);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  const currentGreeting = GREETINGS[greetingIndex];

  return (
    <section className="relative bg-[#161616] border border-white/10 rounded-2xl p-6 sm:p-10 overflow-hidden">
      <PixelTrailOverlay
        cellSize={26}
        opacity={0.42}
        className="absolute inset-0 z-0"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div
          className="lg:col-span-4 flex flex-col items-center justify-center space-y-4"
          onMouseEnter={() => setIsAvatarHovered(true)}
          onMouseLeave={() => setIsAvatarHovered(false)}
        >
          <button
            type="button"
            onClick={() => setGreetingIndex((prev) => (prev + 1) % GREETINGS.length)}
            title="Click to switch greeting"
            className="group relative bg-[#121212] border-2 border-[#F5F3EE] px-4 py-2.5 rounded-lg transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
          >
            <div className="flex items-center gap-2.5 font-mono text-sm sm:text-base font-semibold">
              <span
                className="text-[11px] font-bold px-1.5 py-0.5 rounded-sm text-[#121212]"
                style={{ backgroundColor: currentGreeting.accent }}
              >
                {currentGreeting.lang}
              </span>
              <span style={{ color: currentGreeting.accent }}>{currentGreeting.text}</span>
            </div>
            <span
              aria-hidden="true"
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#121212] border-r-2 border-b-2 border-[#F5F3EE] rotate-45"
            />
          </button>

          <div
            className={`relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center rounded-xl bg-[#121212] border p-3 transition-all duration-200 ${
              isAvatarHovered
                ? 'border-[#D4FF33] -translate-y-1 shadow-[6px_6px_0px_#FF5D22]'
                : 'border-white/10'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className={`w-full h-full transition-transform duration-200 ${
                isAvatarHovered ? 'scale-105' : 'scale-100'
              }`}
              shapeRendering="crispEdges"
              role="img"
              aria-label="Pixel art student developer character"
            >
              {isAvatarHovered && (
                <g>
                  <rect x="2" y="3" width="1" height="1" fill="#D4FF33" />
                  <rect x="20" y="2" width="1" height="1" fill="#FF5D22" />
                  <rect x="1" y="13" width="1" height="1" fill="#22D3EE" />
                  <rect x="21" y="12" width="1" height="1" fill="#A855F7" />
                </g>
              )}
              <rect x="6" y="2" width="12" height="2" fill="#4A2538" />
              <rect x="5" y="4" width="14" height="3" fill="#4A2538" />
              <rect x="4" y="6" width="2" height="4" fill="#4A2538" />
              <rect x="18" y="6" width="2" height="4" fill="#4A2538" />
              <rect x="6" y="7" width="12" height="8" fill="#F2C29B" />
              <rect x="5" y="9" width="1" height="3" fill="#E3AD84" />
              <rect x="18" y="9" width="1" height="3" fill="#E3AD84" />
              <rect x="6" y="9" width="5" height="3" fill="#1F1F24" />
              <rect x="13" y="9" width="5" height="3" fill="#1F1F24" />
              <rect x="11" y="10" width="2" height="1" fill="#1F1F24" />
              <rect x="7" y="10" width="3" height="1" fill={isAvatarHovered ? '#D4FF33' : '#F5F3EE'} />
              <rect x="8" y="10" width="1" height="1" fill="#121212" />
              <rect x="14" y="10" width="3" height="1" fill={isAvatarHovered ? '#22D3EE' : '#F5F3EE'} />
              <rect x="15" y="10" width="1" height="1" fill="#121212" />
              <rect x="9" y="13" width="6" height="1" fill="#FFFFFF" />
              <rect x="10" y="14" width="4" height="1" fill="#C97A63" />
              <rect x="9" y="15" width="6" height="2" fill="#E3AD84" />
              <rect x="4" y="17" width="16" height="6" fill="#23232A" />
              <rect x="7" y="17" width="10" height="6" fill="#2E2E38" />
              <rect x="10" y="17" width="4" height="2" fill={isAvatarHovered ? '#22D3EE' : '#FF5D22'} />
              <rect x="15" y="19" width="2" height="2" fill={isAvatarHovered ? '#FF5D22' : '#D4FF33'} />
            </svg>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="flex items-center gap-2 text-base sm:text-lg font-mono tracking-[0.01em] text-[#A8A39B]">
            <span className="text-[#FF5D22] font-bold">SkillGrout</span>
            <span aria-hidden="true">·</span>
            <span>Career GPS &amp; Real Proof Tasks</span>
          </div>

          <h1 className="font-display italic text-5xl sm:text-6xl font-bold tracking-tight leading-[1.0] text-[#F5F3EE] text-balance">
            Turning Resumes into{' '}
            <span className="text-[#FF5D22]">Verified</span> Job Readiness
            <span className="text-[#D4FF33]">.</span>
            <svg viewBox="0 0 24 24" className="inline-block w-7 h-7 ml-2 -mt-2 align-middle" aria-hidden="true">
              <polygon
                points="12,1 14.8,7.4 21.5,5.5 17.6,11.2 23,15.5 16.2,16.5 16.8,23 12,18.2 7.2,23 7.8,16.5 1,15.5 6.4,11.2 2.5,5.5 9.2,7.4"
                fill="#FF5D22"
              />
            </svg>
          </h1>

          <p className="text-base sm:text-[17px] text-[#C4BFB6] leading-relaxed">
            {activeMode === 'oa'
              ? 'Paste the job you want, prove your skills through a short quiz and timed practical proof task, and see every gap ranked by importance.'
              : 'Get a week-by-week Career GPS roadmap built around your daily schedule that adjusts automatically after every retest.'}
          </p>

          <div className="space-y-2 pt-1 font-mono text-base sm:text-[17px]">
            <button
              type="button"
              onClick={() => setActiveMode('oa')}
              className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeMode === 'oa'
                  ? 'border-[#D4FF33]/50 bg-[#D4FF33]/10 text-[#D4FF33] font-bold'
                  : 'border-transparent text-[#8C877E] hover:text-[#F5F3EE]'
              }`}
            >
              <Play
                className={`w-4 h-4 fill-current transition-opacity ${
                  activeMode === 'oa' ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <span>Quiz + Practical Proof Task</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMode('roadmap')}
              className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeMode === 'roadmap'
                  ? 'border-[#22D3EE]/50 bg-[#22D3EE]/10 text-[#22D3EE] font-bold'
                  : 'border-transparent text-[#8C877E] hover:text-[#F5F3EE]'
              }`}
            >
              <Play
                className={`w-4 h-4 fill-current transition-opacity ${
                  activeMode === 'roadmap' ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <span>Adaptive Career GPS &amp; Retest</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <DinoButton
              variant="orange"
              size="lg"
              onClick={onFocusWorkspace}
              rightIcon={<ArrowDownRight className="w-4 h-4" />}
            >
              {primaryCtaLabel}
            </DinoButton>
            <DinoButton
              variant="dark"
              size="lg"
              showDino={false}
              onClick={onOpenCourses}
            >
              Browse Free Courses
            </DinoButton>
          </div>
        </div>

        <div className="lg:col-span-3 flex flex-col items-center lg:items-end space-y-3">
          <div className="p-3.5 bg-[#121212] border-2 border-white/15 rounded-2xl shadow-[6px_6px_0px_#FF5D22] hover:shadow-[8px_8px_0px_#D4FF33] transition-all duration-200">
            <div className="grid grid-cols-3 gap-2.5">
              {SKILL_TILES.map((tile) => (
                <button
                  key={tile.label}
                  type="button"
                  onMouseEnter={() => setHoveredTile(tile.name)}
                  onMouseLeave={() => setHoveredTile(null)}
                  onClick={() => onSelectPresetRole(tile.presetId)}
                  style={{ backgroundColor: tile.bg, color: tile.text }}
                  className="w-[68px] h-[68px] sm:w-[74px] sm:h-[74px] rounded-xl border-2 border-[#121212] font-mono font-bold text-xs flex flex-col items-center justify-center gap-0.5 shadow-[2px_2px_0px_rgba(255,255,255,0.2)] transition-all duration-150 hover:-translate-y-1 hover:scale-105 hover:ring-2 hover:ring-[#F5F3EE] cursor-pointer"
                >
                  <span className="text-[15px] font-extrabold tracking-tight">{tile.label}</span>
                  <span className="text-[11px] font-sans font-semibold opacity-90 truncate max-w-[62px]">
                    {tile.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <p className="text-sm sm:text-base font-mono text-[#A8A39B] text-center lg:text-right min-h-[22px]">
            {hoveredTile ? `Click to load ${hoveredTile} role` : 'Hover or click a skill tile'}
          </p>
        </div>
      </div>
    </section>
  );
};
