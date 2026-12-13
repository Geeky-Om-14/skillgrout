import React, { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Search } from 'lucide-react';
import { CURATED_COURSES } from '../data/courseCatalog.ts';
import type { CoursePlatform } from '../types.ts';
import { TactileLinkButton } from './DinoButton.tsx';

export const CourseCatalogView: React.FC = () => {
  const [platform, setPlatform] = useState<'All' | CoursePlatform>('All');
  const [freeOnly, setFreeOnly] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CURATED_COURSES.filter((c) => {
      if (platform !== 'All' && c.platform !== platform) return false;
      if (freeOnly && !c.isFree) return false;
      if (q) {
        const hay = `${c.title} ${c.description} ${c.skills.join(' ')} ${c.provider}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [platform, freeOnly, query]);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <section className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-2 text-sm font-mono font-bold text-[#22D3EE]">
          <BookOpen className="w-4 h-4" />
          <span>CURATED LEARNING LIBRARY</span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#F5F3EE]">
          Verified Free &amp; Audit-Friendly Courses
        </h1>
        <p className="text-base text-[#C4BFB6] max-w-3xl">
          Every SkillGrout GPS roadmap pulls directly from high-signal resources across freeCodeCamp, NPTEL, YouTube, and Coursera so you never waste time hunting tutorials.
        </p>
      </section>

      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', 'freeCodeCamp', 'NPTEL', 'YouTube', 'Coursera'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setPlatform(tab)}
              className={`px-3.5 py-2 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                platform === tab
                  ? 'bg-[#FF5D22] text-[#121212] border-[#FF5D22]'
                  : 'bg-[#1A1A1A] text-[#A8A39B] border-white/10 hover:text-[#F5F3EE]'
              }`}
            >
              {tab}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setFreeOnly((prev) => !prev)}
            aria-pressed={freeOnly}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
              freeOnly
                ? 'bg-[#D4FF33] text-[#121212] border-[#D4FF33]'
                : 'bg-[#1A1A1A] text-[#C4BFB6] border-white/15 hover:border-[#D4FF33]'
            }`}
          >
            {freeOnly ? '100% Free Only' : 'Filter: Free Only'}
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#8C877E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search JavaScript, SQL, APIs..."
            className="w-full rounded-xl border border-white/15 bg-[#1A1A1A] pl-10 pr-4 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#22D3EE] focus:outline-none"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((course) => (
          <article
            key={course.id}
            className="bg-[#1A1A1A] border border-white/10 spectrum-border-hover rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-[#22D3EE]">{course.platform}</span>
                <span className={course.isFree ? 'text-[#D4FF33] font-bold' : 'text-[#A8A39B]'}>
                  {course.freeOptionNote}
                </span>
              </div>
              <h2 className="font-sans not-italic text-lg font-bold text-[#F5F3EE]">
                {course.title}
              </h2>
              <p className="text-sm text-[#B6B1A9] leading-relaxed">{course.description}</p>
              <div className="text-xs text-[#9C978E]">
                Skills: <span className="text-[#E6E2DA]">{course.skills.join(' · ')}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
              <span className="text-xs font-mono text-[#9C978E]">
                {course.level} · {course.duration}
              </span>
              <TactileLinkButton
                href={course.url}
                target="_blank"
                rel="noopener noreferrer"
                variant="cyan"
                size="sm"
                rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
              >
                Open
              </TactileLinkButton>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
