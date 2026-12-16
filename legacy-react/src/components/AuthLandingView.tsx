import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import type { CompanyProfile, LoginLockState, StudentProfile, UserRole } from "../types";

export type PublicScreen =
  | "landing"
  | "login"
  | "student-register"
  | "company-register"
  | "forgot-password";

interface AuthLandingViewProps {
  screen: PublicScreen;
  students: StudentProfile[];
  companies: CompanyProfile[];
  loginLocks: Record<string, LoginLockState>;
  onNavigateScreen: (screen: PublicScreen) => void;
  onEnterWorkspace: (role: UserRole, studentId?: string, companyId?: string) => void;
  onRegisterStudent: (student: Omit<StudentProfile, "id" | "joinedAt" | "verified">) => void;
  onRegisterCompany: (company: Omit<CompanyProfile, "id" | "verified" | "status">) => void;
  onRecordLoginAttempt: (email: string, success: boolean, role: UserRole) => void;
  onResetPassword: (email: string, newPassword: string) => boolean;
}

export const AuthLandingView: React.FC<AuthLandingViewProps> = ({
  screen,
  students,
  companies,
  loginLocks,
  onNavigateScreen,
  onEnterWorkspace,
  onRegisterStudent,
  onRegisterCompany,
  onRecordLoginAttempt,
  onResetPassword,
}) => {
  const [loginEmail, setLoginEmail] = useState("jannatul.emu@iubat.edu");
  const [loginPassword, setLoginPassword] = useState("demo12345");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Forgot password fields
  const [resetEmail, setResetEmail] = useState("");
  const [resetNewPw, setResetNewPw] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // Student registration fields
  const [stuName, setStuName] = useState("");
  const [stuUni, setStuUni] = useState("IUBAT");
  const [stuDept, setStuDept] = useState("CSE");
  const [stuCgpa, setStuCgpa] = useState("3.75");
  const [stuEmail, setStuEmail] = useState("");
  const [stuPw, setStuPw] = useState("");
  const [stuConfirm, setStuConfirm] = useState("");
  const [showStuPw, setShowStuPw] = useState(false);
  const [stuError, setStuError] = useState<string | null>(null);

  // Company registration fields
  const [compName, setCompName] = useState("");
  const [compIndustry, setCompIndustry] = useState("");
  const [compContact, setCompContact] = useState("");
  const [compEmail, setCompEmail] = useState("");
  const [compWebsite, setCompWebsite] = useState("");
  const [compPhone, setCompPhone] = useState("");
  const [compAddress, setCompAddress] = useState("");
  const [compRegNo, setCompRegNo] = useState("");
  const [compDesc, setCompDesc] = useState("");
  const [compPw, setCompPw] = useState("");
  const [compConfirm, setCompConfirm] = useState("");
  const [showCompPw, setShowCompPw] = useState(false);
  const [compError, setCompError] = useState<string | null>(null);

  const isEmailAlreadyRegistered = (email: string): boolean => {
    const target = email.trim().toLowerCase();
    return (
      students.some((s) => s.email.toLowerCase() === target) ||
      companies.some((c) => (c.email ?? "").toLowerCase() === target)
    );
  };

  if (screen === "landing") {
    return (
      <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
        <header className="bg-slate-900/95 backdrop-blur border-b border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
            <button
              type="button"
              onClick={() => onNavigateScreen("landing")}
              className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </span>
              <span className="font-display font-bold text-lg text-slate-100">
                InternMatch <em className="not-italic text-indigo-400">AI</em>
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
              <button
                type="button"
                onClick={() => onEnterWorkspace("student")}
                className="hover:text-white cursor-pointer whitespace-nowrap"
              >
                Student Portal
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace("recruiter")}
                className="hover:text-white cursor-pointer whitespace-nowrap"
              >
                Company Portal
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace("admin")}
                className="hover:text-white cursor-pointer whitespace-nowrap"
              >
                Admin Panel
              </button>
              <button
                type="button"
                onClick={() => onNavigateScreen("login")}
                className="hover:text-white cursor-pointer whitespace-nowrap"
              >
                Sign in
              </button>
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateScreen("company-register")}
                className="px-3.5 py-2 text-xs font-semibold text-indigo-300 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Register Company
              </button>
              <button
                type="button"
                onClick={() => onNavigateScreen("student-register")}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Get started
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-14 space-y-16">
          <section className="max-w-3xl space-y-6">
            <div className="text-xs font-semibold tracking-wider text-indigo-400">
              CAREER OPPORTUNITIES, MATCHED INTELLIGENTLY
            </div>
            <h1 className="text-4xl sm:text-5xl font-display font-bold text-slate-100 tracking-tight leading-tight text-balance">
              Your skills deserve <span className="text-indigo-400">the right opportunity.</span>
            </h1>
            <p className="text-base text-slate-400 leading-relaxed max-w-2xl">
              Discover internships that fit your skills, CGPA, interests, and career goals. Upload
              your resume for AI skill extraction, close skill gaps, and track every application.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onEnterWorkspace("student")}
                className="px-5 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                Launch Student Dashboard <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace("recruiter")}
                className="px-5 py-3 text-sm font-semibold text-slate-200 bg-slate-900 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                I&apos;m hiring (Company)
              </button>
              <button
                type="button"
                onClick={() => onNavigateScreen("student-register")}
                className="px-4 py-3 text-sm font-medium text-indigo-400 hover:underline cursor-pointer"
              >
                Create account
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs font-medium text-slate-400">
              <span>01. Build your profile</span>
              <span>02. Get matched</span>
              <span>03. Grow your career</span>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-2.5">
              <div className="text-xs font-mono font-semibold text-indigo-400">01. MATCH</div>
              <h2 className="text-lg font-display font-semibold text-slate-100">
                Relevant opportunities
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                See match scores with clear reasons, matched skills, and missing skills tailored to
                your profile.
              </p>
            </article>
            <article className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-2.5">
              <div className="text-xs font-mono font-semibold text-indigo-400">02. PREPARE</div>
              <h2 className="text-lg font-display font-semibold text-slate-100">
                Know your next skill
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Upload PDF or Word resumes for AI extraction, inspect skill gaps, and follow an
                ordered learning path.
              </p>
            </article>
            <article className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-2.5">
              <div className="text-xs font-mono font-semibold text-indigo-400">03. PROGRESS</div>
              <h2 className="text-lg font-display font-semibold text-slate-100">
                Track every application
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Follow live status updates from application through shortlisting, interviews, and
                recruiter messages.
              </p>
            </article>
          </section>
        </main>

        <footer className="border-t border-slate-800 bg-slate-900/60 py-5 text-center text-xs text-slate-400">
          © 2026 InternMatch AI · Connecting potential with opportunity
        </footer>
      </div>
    );
  }

  if (screen === "forgot-password") {
    const handleSendReset = (e: React.FormEvent) => {
      e.preventDefault();
      setResetError(null);
      if (!isEmailAlreadyRegistered(resetEmail)) {
        setResetError("No registered student or company account matches this email.");
        return;
      }
      setResetSent(true);
    };

    const handleConfirmReset = (e: React.FormEvent) => {
      e.preventDefault();
      setResetError(null);
      if (resetNewPw.length < 8) {
        setResetError("Password must be at least 8 characters long.");
        return;
      }
      const ok = onResetPassword(resetEmail, resetNewPw);
      if (!ok) {
        setResetError("Unable to update password for that email.");
        return;
      }
      setResetDone(true);
    };

    return (
      <div className="min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </span>
              <div>
                <h1 className="text-lg font-display font-bold text-slate-100">Reset Password</h1>
                <p className="text-xs text-slate-400">Recover account access via email link</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateScreen("login")}
              className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>

          {resetDone ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Your password has been updated and any login lockout has been cleared.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLoginEmail(resetEmail);
                  setLoginPassword(resetNewPw);
                  onNavigateScreen("login");
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Continue to Sign In
              </button>
            </div>
          ) : !resetSent ? (
            <form onSubmit={handleSendReset} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              {resetError && <p className="text-xs text-red-400 font-medium">{resetError}</p>}
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Send Reset Link
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmReset} className="space-y-4">
              <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-xs text-indigo-200">
                Verification reset link confirmed for <strong>{resetEmail}</strong>. Enter your new
                password below.
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  New Password (min 8 characters)
                </label>
                <input
                  type="password"
                  minLength={8}
                  required
                  value={resetNewPw}
                  onChange={(e) => setResetNewPw(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              {resetError && <p className="text-xs text-red-400 font-medium">{resetError}</p>}
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (screen === "login") {
    const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      setLoginError(null);
      const emailLower = loginEmail.trim().toLowerCase();
      if (!emailLower) {
        setLoginError("Please enter your email address.");
        return;
      }

      const lockInfo = loginLocks[emailLower];
      if (lockInfo?.lockedUntil && lockInfo.lockedUntil > Date.now()) {
        const minsLeft = Math.ceil((lockInfo.lockedUntil - Date.now()) / 60000);
        setLoginError(
          `Account locked after 5 failed attempts. Try again in ${minsLeft} minute${minsLeft === 1 ? "" : "s"} or reset your password.`
        );
        return;
      }

      if (loginPassword.length < 8) {
        onRecordLoginAttempt(emailLower, false, "student");
        setLoginError("Password must be at least 8 characters.");
        return;
      }

      const matchedStudent = students.find((s) => s.email.toLowerCase() === emailLower);
      if (matchedStudent) {
        const expectedPw = matchedStudent.password ?? "demo12345";
        if (loginPassword !== expectedPw) {
          const nextFailures = (lockInfo?.failedCount ?? 0) + 1;
          onRecordLoginAttempt(emailLower, false, "student");
          setLoginError(
            nextFailures >= 5
              ? "Too many failed attempts. Account locked for 15 minutes."
              : `Incorrect password (${nextFailures}/5 attempts before 15-minute lockout).`
          );
          return;
        }
        onRecordLoginAttempt(emailLower, true, "student");
        onEnterWorkspace("student", matchedStudent.id);
        return;
      }

      const matchedCompany = companies.find(
        (c) => (c.email ?? "").toLowerCase() === emailLower
      );
      if (matchedCompany) {
        const expectedPw = matchedCompany.password ?? "demo12345";
        if (loginPassword !== expectedPw) {
          const nextFailures = (lockInfo?.failedCount ?? 0) + 1;
          onRecordLoginAttempt(emailLower, false, "recruiter");
          setLoginError(
            nextFailures >= 5
              ? "Too many failed attempts. Account locked for 15 minutes."
              : `Incorrect password (${nextFailures}/5 attempts before 15-minute lockout).`
          );
          return;
        }
        onRecordLoginAttempt(emailLower, true, "recruiter");
        onEnterWorkspace("recruiter", undefined, matchedCompany.id);
        return;
      }

      if (emailLower.includes("admin")) {
        onRecordLoginAttempt(emailLower, true, "admin");
        onEnterWorkspace("admin");
        return;
      }
      if (emailLower.includes("company") || emailLower.includes("recruiter")) {
        onRecordLoginAttempt(emailLower, true, "recruiter");
        onEnterWorkspace("recruiter");
        return;
      }

      onRecordLoginAttempt(emailLower, false, "student");
      setLoginError("No account found with that email. Use a demo account or register below.");
    };

    return (
      <div className="min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-5xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-2xl">
          {/* Left Art Panel */}
          <aside className="lg:col-span-5 bg-gradient-to-br from-indigo-700 via-indigo-800 to-blue-900 text-white p-8 flex flex-col justify-between space-y-8 border-b lg:border-b-0 lg:border-r border-indigo-500/20">
            <button
              type="button"
              onClick={() => onNavigateScreen("landing")}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </span>
              <span>
                <b className="block font-display text-lg">
                  InternMatch <em className="not-italic text-indigo-200">AI</em>
                </b>
                <small className="text-xs text-indigo-100">
                  Find your fit. Build your future.
                </small>
              </span>
            </button>

            <div className="space-y-3">
              <h1 className="text-2xl font-display font-bold leading-snug">
                Smart Internship Matchmaking &amp; Career Recommendation System
              </h1>
              <p className="text-sm text-indigo-100 leading-relaxed">
                Discover internships that match your skills, get personalized recommendations, and
                kickstart your career.
              </p>
            </div>

            <div className="rounded-xl bg-slate-950/35 border border-white/15 p-4 space-y-2 text-xs text-indigo-100">
              <div className="font-semibold text-white">Quick Portal Access</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace("student")}
                  className="px-3 py-1.5 bg-white text-indigo-700 font-semibold rounded-lg cursor-pointer"
                >
                  Student Demo
                </button>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace("recruiter")}
                  className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white font-medium rounded-lg cursor-pointer"
                >
                  Company Demo
                </button>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace("admin")}
                  className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white font-medium rounded-lg cursor-pointer"
                >
                  Admin Demo
                </button>
              </div>
            </div>
          </aside>

          {/* Right Form Panel */}
          <section className="lg:col-span-7 p-8 sm:p-10 space-y-6">
            <div className="text-right text-xs text-slate-400">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => onNavigateScreen("student-register")}
                className="font-semibold text-indigo-400 hover:underline cursor-pointer"
              >
                Register →
              </button>
            </div>

            <div>
              <h2 className="text-2xl font-display font-bold text-slate-100">Welcome Back!</h2>
              <p className="text-sm text-slate-400 mt-1">Sign in to your account</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-slate-300 mb-1">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="login-pw" className="block text-xs font-medium text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(loginEmail);
                      setResetSent(false);
                      setResetDone(false);
                      setResetError(null);
                      onNavigateScreen("forgot-password");
                    }}
                    className="text-xs font-medium text-indigo-400 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-pw"
                    type={showLoginPw ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full pl-9 pr-10 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPw(!showLoginPw)}
                    aria-label="Show password"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Sign In <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>
                Demo credentials: <strong className="text-slate-100">jannatul.emu@iubat.edu</strong> /{" "}
                <strong className="text-slate-100">demo12345</strong> (5 wrong attempts trigger a
                15-minute lockout).
              </span>
            </div>

            <p className="text-xs text-center text-slate-400">
              New to InternMatch AI?{" "}
              <button
                type="button"
                onClick={() => onNavigateScreen("student-register")}
                className="text-indigo-400 font-semibold hover:underline cursor-pointer"
              >
                Create a student account
              </button>{" "}
              or{" "}
              <button
                type="button"
                onClick={() => onNavigateScreen("company-register")}
                className="text-indigo-400 font-semibold hover:underline cursor-pointer"
              >
                company account
              </button>
              .
            </p>
          </section>
        </div>
      </div>
    );
  }

  if (screen === "student-register") {
    const handleStudentSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      setStuError(null);
      if (isEmailAlreadyRegistered(stuEmail)) {
        setStuError("This email address is already registered.");
        return;
      }
      if (stuPw.length < 8) {
        setStuError("Password must be at least 8 characters long.");
        return;
      }
      if (stuPw !== stuConfirm) {
        setStuError("Passwords do not match.");
        return;
      }
      const parsedCgpa = Number(stuCgpa);
      if (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 4) {
        setStuError("CGPA must be a number between 0.00 and 4.00.");
        return;
      }
      const initials =
        stuName
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() ?? "")
          .join("") || "ST";

      onRegisterStudent({
        name: stuName.trim(),
        initials,
        email: stuEmail.trim(),
        password: stuPw,
        emailVerified: false,
        university: stuUni.trim(),
        department: stuDept.trim(),
        cgpa: Number(parsedCgpa.toFixed(2)),
        skills: ["Python", "HTML", "CSS"],
        skillLevels: {
          Python: "Intermediate",
          HTML: "Intermediate",
          CSS: "Beginner",
        },
        projects: [],
        certifications: [],
        experience: [],
        interests: ["Artificial Intelligence"],
        careerGoal: "Machine Learning Engineer",
        hiddenInternshipIds: [],
        emailNotificationsEnabled: true,
      });
    };

    return (
      <div className="min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-5xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-2xl">
          <aside className="lg:col-span-4 bg-gradient-to-br from-indigo-700 via-indigo-800 to-blue-900 text-white p-8 flex flex-col justify-between space-y-6 border-b lg:border-b-0 lg:border-r border-indigo-500/20">
            <button
              type="button"
              onClick={() => onNavigateScreen("landing")}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </span>
              <span>
                <b className="block font-display text-lg">InternMatch AI</b>
                <small className="text-xs text-indigo-100">
                  Find your fit. Build your future.
                </small>
              </span>
            </button>
            <div className="space-y-3">
              <h1 className="text-2xl font-display font-bold">Start Your Journey Today</h1>
              <p className="text-sm text-indigo-100 leading-relaxed">
                Create your student account and unlock personalized internship recommendations.
              </p>
            </div>
            <div className="text-xs text-indigo-200">© 2026 InternMatch AI</div>
          </aside>

          <section className="lg:col-span-8 p-7 sm:p-9 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-display font-bold text-slate-100">
                  Create Your Account
                </h2>
                <p className="text-xs text-slate-400">Join InternMatch AI as a Student</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateScreen("login")}
                className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
              >
                Sign In →
              </button>
            </div>

            <div className="inline-flex p-1 bg-slate-950/80 border border-slate-800 rounded-xl gap-1">
              <span className="px-3.5 py-1.5 text-xs font-semibold bg-slate-800 text-indigo-300 rounded-lg inline-flex items-center gap-1.5 shadow-xs">
                <GraduationCap className="w-3.5 h-3.5" /> Student
              </span>
              <button
                type="button"
                onClick={() => onNavigateScreen("company-register")}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" /> Company
              </button>
            </div>

            <form onSubmit={handleStudentSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Full Name *
                </label>
                <input
                  required
                  value={stuName}
                  onChange={(e) => setStuName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  University *
                </label>
                <input
                  required
                  value={stuUni}
                  onChange={(e) => setStuUni(e.target.value)}
                  placeholder="Enter your university"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Department *
                </label>
                <input
                  required
                  value={stuDept}
                  onChange={(e) => setStuDept(e.target.value)}
                  placeholder="Enter your department"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">CGPA *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="4"
                  required
                  value={stuCgpa}
                  onChange={(e) => setStuCgpa(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={stuEmail}
                  onChange={(e) => setStuEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showStuPw ? "text" : "password"}
                    minLength={8}
                    required
                    value={stuPw}
                    onChange={(e) => setStuPw(e.target.value)}
                    placeholder="Create a password (min 8 chars)"
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 pr-9 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStuPw(!showStuPw)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Confirm Password *
                </label>
                <input
                  type={showStuPw ? "text" : "password"}
                  minLength={8}
                  required
                  value={stuConfirm}
                  onChange={(e) => setStuConfirm(e.target.value)}
                  placeholder="Confirm password"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <label className="sm:col-span-2 flex items-start gap-2 text-xs text-slate-400">
                <input type="checkbox" required className="mt-0.5 accent-indigo-500" />
                <span>
                  I accept the data-use consent notice: my profile, academic CGPA, skills, and
                  uploaded resume will be used for internship matching and career recommendations.
                </span>
              </label>

              {stuError && (
                <p className="sm:col-span-2 text-xs text-red-400 font-medium">{stuError}</p>
              )}

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4" /> Register Student
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    );
  }

  // company-register
  const handleCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCompError(null);
    if (isEmailAlreadyRegistered(compEmail)) {
      setCompError("This work email is already registered.");
      return;
    }
    if (compPw.length < 8) {
      setCompError("Password must be at least 8 characters long.");
      return;
    }
    if (compPw !== compConfirm) {
      setCompError("Passwords do not match.");
      return;
    }
    const initials =
      compName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("") || "CO";

    onRegisterCompany({
      name: compName.trim(),
      initials,
      industry: compIndustry.trim(),
      location: compAddress.trim() || "Hybrid",
      website: compWebsite.trim() || "https://example.com",
      contactName: compContact.trim(),
      email: compEmail.trim(),
      password: compPw,
      phone: compPhone.trim(),
      address: compAddress.trim(),
      registrationNumber: compRegNo.trim(),
      description: compDesc.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-5xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-2xl">
        <aside className="lg:col-span-4 bg-gradient-to-br from-indigo-700 via-indigo-800 to-blue-900 text-white p-8 flex flex-col justify-between space-y-6 border-b lg:border-b-0 lg:border-r border-indigo-500/20">
          <button
            type="button"
            onClick={() => onNavigateScreen("landing")}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </span>
            <span>
              <b className="block font-display text-lg">InternMatch AI</b>
              <small className="text-xs text-indigo-100">Find your fit. Build your future.</small>
            </span>
          </button>
          <div className="space-y-3">
            <h1 className="text-2xl font-display font-bold">Find Your Next Great Talent</h1>
            <p className="text-sm text-indigo-100 leading-relaxed">
              Connect with skilled students, discover emerging talent, and build your future
              workforce.
            </p>
          </div>
          <div className="text-xs text-indigo-200">© 2026 InternMatch AI</div>
        </aside>

        <section className="lg:col-span-8 p-7 sm:p-9 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-display font-bold text-slate-100">
                Create Your Account
              </h2>
              <p className="text-xs text-slate-400">Join InternMatch AI as a Company</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateScreen("login")}
              className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
            >
              Sign In →
            </button>
          </div>

          <div className="inline-flex p-1 bg-slate-950/80 border border-slate-800 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => onNavigateScreen("student-register")}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" /> Student
            </button>
            <span className="px-3.5 py-1.5 text-xs font-semibold bg-slate-800 text-indigo-300 rounded-lg inline-flex items-center gap-1.5 shadow-xs">
              <Building2 className="w-3.5 h-3.5" /> Company
            </span>
          </div>

          <form onSubmit={handleCompanySubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Company Name *
              </label>
              <input
                required
                value={compName}
                onChange={(e) => setCompName(e.target.value)}
                placeholder="Enter company name"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Industry *</label>
              <input
                required
                value={compIndustry}
                onChange={(e) => setCompIndustry(e.target.value)}
                placeholder="e.g. Software, Finance"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Contact Person *
              </label>
              <input
                required
                value={compContact}
                onChange={(e) => setCompContact(e.target.value)}
                placeholder="Enter contact person's name"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Work Email *
              </label>
              <input
                type="email"
                required
                value={compEmail}
                onChange={(e) => setCompEmail(e.target.value)}
                placeholder="Enter company email"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Company Website
              </label>
              <input
                type="url"
                value={compWebsite}
                onChange={(e) => setCompWebsite(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={compPhone}
                onChange={(e) => setCompPhone(e.target.value)}
                placeholder="Enter phone number"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Registered Business Address *
              </label>
              <input
                required
                value={compAddress}
                onChange={(e) => setCompAddress(e.target.value)}
                placeholder="Full company address"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Business Registration Number
              </label>
              <input
                value={compRegNo}
                onChange={(e) => setCompRegNo(e.target.value)}
                placeholder="Trade license / registration ID"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                About the Company *
              </label>
              <textarea
                rows={2}
                required
                minLength={15}
                value={compDesc}
                onChange={(e) => setCompDesc(e.target.value)}
                placeholder="Describe your company, services and business activities"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="sm:col-span-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                Your registration will remain <strong>Pending</strong> until an administrator approves
                your company in the Admin Panel. Internship posting is disabled during review.
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Password *
              </label>
              <div className="relative">
                <input
                  type={showCompPw ? "text" : "password"}
                  minLength={8}
                  required
                  value={compPw}
                  onChange={(e) => setCompPw(e.target.value)}
                  placeholder="Create a password"
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 pr-9 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowCompPw(!showCompPw)}
                  aria-label="Show password"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {showCompPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Confirm Password *
              </label>
              <input
                type={showCompPw ? "text" : "password"}
                minLength={8}
                required
                value={compConfirm}
                onChange={(e) => setCompConfirm(e.target.value)}
                placeholder="Confirm password"
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <label className="sm:col-span-2 flex items-start gap-2 text-xs text-slate-400">
              <input type="checkbox" required className="mt-0.5 accent-indigo-500" />
              <span>
                I agree to the terms and conditions and confirm that I am authorized to register
                this company.
              </span>
            </label>

            {compError && (
              <p className="sm:col-span-2 text-xs text-red-400 font-medium">{compError}</p>
            )}

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Register Company <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
