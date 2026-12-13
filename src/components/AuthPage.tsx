import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  LogIn,
  LogOut,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { DinoButton, RunningDinoSprite } from './DinoButton.tsx';
import type { CustomAccountUser } from '../types.ts';

interface AuthPageProps {
  firebaseUser: User | null;
  customUser: CustomAccountUser | null;
  initialProfileDetails?: {
    displayName: string;
    age?: number;
    qualification?: string;
    experience?: string;
    studentStatus?: string;
  } | null;
  resumeText: string;
  onGoogleSignIn: () => Promise<void>;
  onCustomRegister: (payload: {
    username: string;
    email: string;
    password: string;
    age: number;
    qualification: string;
    experience: string;
    studentStatus: string;
    resumeText: string;
  }) => Promise<void>;
  onCustomLogin: (payload: { identifier: string; password: string }) => Promise<void>;
  onUpdateProfileDetails: (details: {
    displayName: string;
    age: number;
    qualification: string;
    experience: string;
    studentStatus: string;
  }) => Promise<void>;
  onSignOutAll: () => Promise<void>;
  onGoToTargetJob: () => void;
  isAuthBusy: boolean;
  authError: string | null;
}

const QUALIFICATION_OPTIONS = [
  'B.Tech / B.E.',
  'BCA / MCA',
  'B.Sc / M.Sc (CS / IT)',
  'B.Com / BBA / MBA',
  'Diploma in Engineering',
  'High School / Pre-University',
  'Self-Taught / Bootcamp',
];

const EXPERIENCE_OPTIONS = [
  'Fresher (No Experience)',
  '0–1 Year / Internships',
  '1–3 Years',
  '3+ Years',
];

const STATUS_OPTIONS = [
  'Student (1st–3rd Year)',
  'Final Year Student',
  'Recent Graduate',
  'Working Professional',
];

export const AuthPage: React.FC<AuthPageProps> = ({
  firebaseUser,
  customUser,
  initialProfileDetails,
  resumeText,
  onGoogleSignIn,
  onCustomRegister,
  onCustomLogin,
  onUpdateProfileDetails,
  onSignOutAll,
  onGoToTargetJob,
  isAuthBusy,
  authError,
}) => {
  const [tab, setTab] = useState<'register' | 'login'>('register');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState('20');
  const [qualification, setQualification] = useState(QUALIFICATION_OPTIONS[0]);
  const [experience, setExperience] = useState(EXPERIENCE_OPTIONS[0]);
  const [studentStatus, setStudentStatus] = useState(STATUS_OPTIONS[1]);

  const isSignedIn = Boolean(firebaseUser || customUser);

  useEffect(() => {
    if (customUser) {
      setUsername(customUser.username);
      setEmail(customUser.email);
      setAge(String(customUser.age || 20));
      setQualification(customUser.qualification || QUALIFICATION_OPTIONS[0]);
      setExperience(customUser.experience || EXPERIENCE_OPTIONS[0]);
      setStudentStatus(customUser.studentStatus || STATUS_OPTIONS[1]);
    } else if (firebaseUser) {
      setUsername(
        initialProfileDetails?.displayName ||
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          ''
      );
      setEmail(firebaseUser.email || '');
      if (initialProfileDetails?.age) setAge(String(initialProfileDetails.age));
      if (initialProfileDetails?.qualification) {
        setQualification(initialProfileDetails.qualification);
      }
      if (initialProfileDetails?.experience) {
        setExperience(initialProfileDetails.experience);
      }
      if (initialProfileDetails?.studentStatus) {
        setStudentStatus(initialProfileDetails.studentStatus);
      }
    }
  }, [customUser, firebaseUser, initialProfileDetails]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSaveSuccess(null);

    const parsedAge = Number(age);
    if (username.trim().length < 2) {
      setLocalError('Please enter a username with at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 13 || parsedAge > 100) {
      setLocalError('Please enter an age between 13 and 100.');
      return;
    }

    try {
      await onCustomRegister({
        username: username.trim(),
        email: email.trim(),
        password,
        age: parsedAge,
        qualification,
        experience,
        studentStatus,
        resumeText,
      });
      setSaveSuccess('Account created! Your SkillGrout student pass is now active.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to create account.');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSaveSuccess(null);

    if (!loginIdentifier.trim() || !loginPassword) {
      setLocalError('Please enter your username/email and password.');
      return;
    }

    try {
      await onCustomLogin({
        identifier: loginIdentifier.trim(),
        password: loginPassword,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Invalid login credentials.');
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSaveSuccess(null);

    const parsedAge = Number(age);
    if (username.trim().length < 2) {
      setLocalError('Display name / username must be at least 2 characters.');
      return;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 13 || parsedAge > 100) {
      setLocalError('Please enter a valid age between 13 and 100.');
      return;
    }

    try {
      await onUpdateProfileDetails({
        displayName: username.trim(),
        age: parsedAge,
        qualification,
        experience,
        studentStatus,
      });
      setSaveSuccess('Student profile details saved.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not update profile.');
    }
  };

  const displayError = localError || authError;
  const previewName = isSignedIn
    ? username || customUser?.username || firebaseUser?.displayName || 'Candidate'
    : tab === 'register'
    ? username || 'Future Engineer'
    : loginIdentifier || 'Returning Student';

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="text-base font-mono font-semibold text-[#D4FF33]">
            Candidate Pass · Account &amp; Profile
          </div>
          <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-[#F5F3EE]">
            {isSignedIn ? 'Your Student Pass & Profile' : 'Login or Create Student Account'}
          </h1>
          <p className="text-base sm:text-[17px] text-[#C4BFB6]">
            {isSignedIn
              ? 'Keep your academic qualification, experience level, Career GPS roadmaps, and retest history synced in one place.'
              : 'Create your student profile with your age, qualification, and experience level so SkillGrout saves your scores, GPS roadmaps, and retests.'}
          </p>
        </div>

        {isSignedIn && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <DinoButton variant="lime" size="md" onClick={onGoToTargetJob} rightIcon={<ArrowRight className="w-4 h-4" />}>
              Go to Target Job
            </DinoButton>
            <DinoButton
              variant="danger"
              size="md"
              showDino={false}
              leftIcon={<LogOut className="w-4 h-4" />}
              onClick={() => void onSignOutAll()}
              disabled={isAuthBusy}
            >
              Sign Out
            </DinoButton>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 bg-[#1A1A1A] border border-white/10 spectrum-border-hover rounded-2xl p-6 sm:p-8 space-y-6">
          {!isSignedIn && (
            <>
              <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#121212] border border-white/15 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setLocalError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 py-3 px-4 text-sm sm:text-[15px] font-bold rounded-lg transition-all duration-150 cursor-pointer ${
                    tab === 'register'
                      ? 'bg-[#FF5D22] text-[#121212] shadow-[3px_3px_0px_#D4FF33]'
                      : 'text-[#A8A39B] hover:text-[#F5F3EE]'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setLocalError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 py-3 px-4 text-sm sm:text-[15px] font-bold rounded-lg transition-all duration-150 cursor-pointer ${
                    tab === 'login'
                      ? 'bg-[#22D3EE] text-[#121212] shadow-[3px_3px_0px_#D4FF33]'
                      : 'text-[#A8A39B] hover:text-[#F5F3EE]'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  Login
                </button>
              </div>

              <div className="space-y-3">
                <DinoButton
                  variant="outline"
                  size="lg"
                  fullWidth
                  showDino={false}
                  onClick={() => void onGoogleSignIn()}
                  disabled={isAuthBusy}
                  leftIcon={
                    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.4c-.2 1.2-1.5 3.6-5.4 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
                      />
                    </svg>
                  }
                >
                  Continue with Google Cloud Sync
                </DinoButton>
                <div className="flex items-center gap-3 text-sm text-[#8C877E]">
                  <span className="h-px flex-1 bg-white/10" />
                  <span>or use your SkillGrout student account</span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>
              </div>
            </>
          )}

          {displayError && (
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          {saveSuccess && (
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#D4FF33] bg-[#D4FF33]/10 border border-[#D4FF33]/40 rounded-xl px-4 py-3">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{saveSuccess}</span>
            </div>
          )}

          {(isSignedIn || tab === 'register') && (
            <form
              onSubmit={isSignedIn ? handleProfileSave : handleRegisterSubmit}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="auth-username" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                    Username / Full Name
                  </label>
                  <input
                    id="auth-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. Riya Sharma"
                    className="w-full rounded-lg border border-white/15 bg-[#121212] px-4 py-3 text-[15px] text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#D4FF33] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="auth-age" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                    Age
                  </label>
                  <input
                    id="auth-age"
                    type="number"
                    min={13}
                    max={100}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="20"
                    className="w-full rounded-lg border border-white/15 bg-[#121212] px-4 py-3 text-[15px] font-mono text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#D4FF33] focus:outline-none"
                  />
                </div>
              </div>

              {!isSignedIn && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="auth-email" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@college.edu"
                      className="w-full rounded-lg border border-white/15 bg-[#121212] px-4 py-3 text-[15px] text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#22D3EE] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="auth-password" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                      Password (min 6 chars)
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a secure password"
                        className="w-full rounded-lg border border-white/15 bg-[#121212] pl-4 pr-10 py-3 text-[15px] text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#22D3EE] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C877E] hover:text-[#F5F3EE] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-qualification" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                  Highest Qualification / Degree
                </label>
                <select
                  id="auth-qualification"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#121212] px-4 py-3 text-[15px] text-[#F5F3EE] focus:border-[#FF5D22] focus:outline-none"
                >
                  {QUALIFICATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="auth-experience" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                    Experience Level
                  </label>
                  <select
                    id="auth-experience"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#121212] px-4 py-3 text-[15px] text-[#F5F3EE] focus:border-[#FF5D22] focus:outline-none"
                  >
                    {EXPERIENCE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="auth-status" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                    Student / Career Status
                  </label>
                  <select
                    id="auth-status"
                    value={studentStatus}
                    onChange={(e) => setStudentStatus(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#121212] px-4 py-3 text-[15px] text-[#F5F3EE] focus:border-[#A855F7] focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <DinoButton
                  type="submit"
                  variant={isSignedIn ? 'lime' : 'orange'}
                  size="lg"
                  fullWidth
                  loading={isAuthBusy}
                  loadingText={isSignedIn ? 'Saving Profile...' : 'Creating Student Account...'}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {isSignedIn ? 'Save Profile Details' : 'Create Student Account'}
                </DinoButton>
              </div>
            </form>
          )}

          {!isSignedIn && tab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-identifier" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                  Username or Email
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="Enter your email or username"
                  className="w-full rounded-lg border border-white/15 bg-[#121212] px-4 py-3 text-[15px] text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#22D3EE] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-semibold text-[#C4BFB6] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-white/15 bg-[#121212] pl-4 pr-10 py-3 text-[15px] text-[#F5F3EE] placeholder:text-[#6E6A63] focus:border-[#22D3EE] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C877E] hover:text-[#F5F3EE] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <DinoButton
                  type="submit"
                  variant="cyan"
                  size="lg"
                  fullWidth
                  loading={isAuthBusy}
                  loadingText="Logging In..."
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Login to SkillGrout
                </DinoButton>
              </div>
            </form>
          )}
        </section>

        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-[#1A1A1A] border-2 border-white/15 rounded-2xl p-6 shadow-[6px_6px_0px_#22D3EE] hover:shadow-[8px_8px_0px_#D4FF33] transition-all duration-200 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-base font-mono font-semibold text-[#D4FF33]">
                <GraduationCap className="w-4 h-4" />
                <span>SKILLGROUT STUDENT PASS</span>
              </div>
              <span className="font-mono text-sm font-bold text-[#9C978E]">
                {isSignedIn ? 'VERIFIED' : 'PREVIEW'}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl bg-[#121212] border-2 border-[#FF5D22] flex items-center justify-center shrink-0">
                <RunningDinoSprite
                  className="w-14 h-12 text-[#D4FF33]"
                  dustColor="#FF5D22"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="font-display text-3xl font-bold text-[#F5F3EE] truncate">
                  {previewName}
                </h2>
                <p className="text-sm text-[#22D3EE] truncate">
                  {email || (firebaseUser?.email ?? 'student@skillgrout.app')}
                </p>
                <p className="text-base font-mono text-[#A8A39B]">
                  Age {age || '20'} · {studentStatus}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 text-sm">
              <div className="bg-[#121212] border border-white/10 rounded-lg p-3.5">
                <span className="text-[#8C877E] text-xs block">Qualification</span>
                <span className="text-[#F5F3EE] font-semibold mt-0.5 block truncate">
                  {qualification}
                </span>
              </div>
              <div className="bg-[#121212] border border-white/10 rounded-lg p-3.5">
                <span className="text-[#8C877E] text-xs block">Experience</span>
                <span className="text-[#FF5D22] font-semibold mt-0.5 block truncate">
                  {experience}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-4">
              <svg viewBox="0 0 180 24" className="h-5 flex-1" aria-hidden="true">
                {[0, 6, 10, 18, 22, 29, 36, 40, 48, 56, 62, 70, 75, 84, 92, 96, 104, 112, 118, 126, 134, 142, 150, 158, 168].map(
                  (x, i) => (
                    <rect
                      key={x}
                      x={x}
                      y="2"
                      width={i % 3 === 0 ? 4 : 2}
                      height="20"
                      fill={i % 5 === 0 ? '#FF5D22' : i % 4 === 0 ? '#D4FF33' : '#F5F3EE'}
                      opacity="0.8"
                    />
                  )
                )}
              </svg>
              <span className="font-mono text-sm text-[#8C877E] shrink-0">
                GPS-2026
              </span>
            </div>
          </div>

          <div className="bg-[#16161A] border border-white/10 rounded-2xl p-5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#22D3EE] shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm text-[#C4BFB6] leading-relaxed">
              <span className="font-semibold text-[#F5F3EE] block">
                Why create a student account?
              </span>
              <span>
                Your resume snapshot, proof task verdicts, Career GPS week plans, and retest progress stay synced across sessions.
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
