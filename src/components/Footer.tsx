import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';

export type FooterPageTarget =
  | 'home'
  | 'dashboard'
  | 'resume'
  | 'job'
  | 'report'
  | 'roadmap'
  | 'compare'
  | 'courses'
  | 'auth';

interface FooterProps {
  onNavigate: (page: FooterPageTarget) => void;
  onQuickTargetRole: (roleQuery: string) => void;
}

const TEAM_MEMBERS = [
  'Omraj Patil',
  'Abhishek Deshmukh',
  'Om Jorwar',
  'Amar Galande',
  'Kedhar Bodhe',
];

export const Footer: React.FC<FooterProps> = ({ onNavigate, onQuickTargetRole }) => {
  const [roleDraft, setRoleDraft] = useState('');

  const handleQuickJump = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickTargetRole(roleDraft.trim());
    setRoleDraft('');
  };

  return (
    <footer className="relative z-20 bg-[#FF5D22] text-[#121212] border-t-2 border-[#121212] no-print">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 pt-12 sm:pt-16 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 sm:pb-16">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-8 text-[15px] font-medium">
            <div className="space-y-2.5">
              <div className="text-sm font-mono font-bold uppercase tracking-[0.08em] text-[#121212]/70">
                Pages
              </div>
              <ul className="space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Overview
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Dashboard
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('resume')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Resume &amp; Skills
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('job')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Target Job
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('roadmap')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    GPS Roadmap
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('compare')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Compare Jobs
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-sm font-mono font-bold uppercase tracking-[0.08em] text-[#121212]/70">
                Features
              </div>
              <ul className="space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('job')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Quiz &amp; Proof Task
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('report')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Reality Check
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('roadmap')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Career GPS
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('courses')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Free Courses
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('auth')}
                    className="hover:underline underline-offset-4 font-semibold cursor-pointer text-left"
                  >
                    Student Pass
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-sm font-mono font-bold uppercase tracking-[0.08em] text-[#121212]/70">
                Learning
              </div>
              <ul className="space-y-2">
                <li>
                  <a
                    href="https://www.freecodecamp.org/learn"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline underline-offset-4 font-semibold"
                  >
                    freeCodeCamp
                  </a>
                </li>
                <li>
                  <a
                    href="https://nptel.ac.in/courses"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline underline-offset-4 font-semibold"
                  >
                    NPTEL
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.coursera.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline underline-offset-4 font-semibold"
                  >
                    Coursera
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.youtube.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline underline-offset-4 font-semibold"
                  >
                    YouTube
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-sm font-mono font-bold uppercase tracking-[0.08em] text-[#121212]/70">
                Team Kodexs
              </div>
              <ul className="space-y-2 font-semibold">
                {TEAM_MEMBERS.map((member) => (
                  <li key={member}>{member}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-sans not-italic text-2xl sm:text-3xl font-extrabold tracking-tight text-[#121212]">
              Made by TEAM KODEXS
            </h2>
            <p className="text-[15px] sm:text-base font-medium text-[#121212]/85 leading-relaxed max-w-md">
              Built by Omraj Patil, Abhishek Deshmukh, Om Jorwar, Amar Galande, and Kedhar Bodhe — SkillGrout turns your target job into a verified, week-by-week career route.
            </p>

            <form onSubmit={handleQuickJump} className="pt-1 max-w-md">
              <div className="flex items-center bg-[#F5F3EE] text-[#121212] rounded-full border-2 border-[#121212] pl-5 pr-2 py-1.5 shadow-[4px_4px_0px_#121212] focus-within:shadow-[6px_6px_0px_#121212] transition-shadow">
                <input
                  type="text"
                  value={roleDraft}
                  onChange={(e) => setRoleDraft(e.target.value)}
                  placeholder="Enter target role (e.g. Frontend Developer)..."
                  aria-label="Quick start target role"
                  className="flex-1 bg-transparent text-sm sm:text-[15px] font-medium text-[#121212] placeholder:text-[#55524C] focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  aria-label="Start target role check"
                  className="w-10 h-10 rounded-full bg-[#121212] text-[#F5F3EE] hover:bg-[#D4FF33] hover:text-[#121212] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="pt-2 pb-6 flex items-center gap-4 sm:gap-6">
          <BrandLogo variant="orange" size="lg" className="hidden sm:inline-flex" />
          <div className="font-kodexs-wordmark uppercase text-[#121212] text-[clamp(2.6rem,9.2vw,8.25rem)] w-full select-none">
            TEAM KODEXS
          </div>
        </div>

        <div className="border-t-2 border-[#121212]/25 pt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-sm sm:text-[15px] font-bold text-[#121212]">
          <p>
            Made by TEAM KODEXS - Omraj Patil, Abhishek Deshmukh, Om Jorwar, Amar Galande, Kedhar Bodhe
          </p>
          <p className="font-mono text-sm sm:text-base tracking-wide shrink-0">
            SKILLGROUT ©2026. ALL RIGHTS RESERVED.
          </p>
        </div>
      </div>
    </footer>
  );
};
