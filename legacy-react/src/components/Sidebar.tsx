import React from "react";
import {
  Briefcase,
  Compass,
  FileText,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Mail,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  Building2,
  Activity,
  X,
  Globe,
  UserPlus,
  SlidersHorizontal,
} from "lucide-react";
import type { StudentProfile, UserRole } from "../types";

export type StudentTab =
  | "dashboard"
  | "internships"
  | "applications"
  | "recommendations"
  | "skill-gap"
  | "messages"
  | "profile";

export type RecruiterTab =
  | "dashboard"
  | "internships"
  | "applicants"
  | "pipeline"
  | "post-new"
  | "company-profile";

export type AdminTab = "overview" | "students" | "companies" | "internships" | "settings";

interface SidebarProps {
  role: UserRole;
  studentTab: StudentTab;
  recruiterTab: RecruiterTab;
  adminTab: AdminTab;
  unreadMessagesCount: number;
  adminAlertsCount?: number;
  students: StudentProfile[];
  activeStudent: StudentProfile;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onChangeRole: (role: UserRole) => void;
  onSelectStudentTab: (tab: StudentTab) => void;
  onSelectRecruiterTab: (tab: RecruiterTab) => void;
  onSelectAdminTab: (tab: AdminTab) => void;
  onSelectStudent: (studentId: string) => void;
  onOpenLanding: () => void;
  onOpenLogin: () => void;
  onOpenStudentRegister: () => void;
  onOpenCompanyRegister: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  role,
  studentTab,
  recruiterTab,
  adminTab,
  unreadMessagesCount,
  adminAlertsCount = 0,
  students,
  activeStudent,
  mobileOpen,
  onCloseMobile,
  onChangeRole,
  onSelectStudentTab,
  onSelectRecruiterTab,
  onSelectAdminTab,
  onSelectStudent,
  onOpenLanding,
  onOpenLogin,
  onOpenStudentRegister,
  onOpenCompanyRegister,
}) => {
  const studentMainMenu: Array<{
    id: StudentTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: "dashboard", label: "Dashboard", icon: <Home className="w-4 h-4" /> },
    { id: "internships", label: "Find Internships", icon: <Briefcase className="w-4 h-4" /> },
    { id: "applications", label: "My Applications", icon: <FileText className="w-4 h-4" /> },
    { id: "recommendations", label: "Recommendations", icon: <Sparkles className="w-4 h-4" /> },
    { id: "skill-gap", label: "Skill Gap & Path", icon: <Compass className="w-4 h-4" /> },
    {
      id: "messages",
      label: "Messages",
      icon: <Mail className="w-4 h-4" />,
      badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
    },
  ];

  const recruiterMainMenu: Array<{
    id: RecruiterTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "internships", label: "My Internships", icon: <Briefcase className="w-4 h-4" /> },
    { id: "applicants", label: "Applicants", icon: <Users className="w-4 h-4" /> },
    { id: "pipeline", label: "Hiring Pipeline", icon: <Activity className="w-4 h-4" /> },
    { id: "post-new", label: "Post Internship", icon: <PlusCircle className="w-4 h-4" /> },
  ];

  const adminMainMenu: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: "overview",
      label: "Overview & Logs",
      icon: <Activity className="w-4 h-4" />,
      badge: adminAlertsCount > 0 ? adminAlertsCount : undefined,
    },
    { id: "students", label: "Manage Students", icon: <Users className="w-4 h-4" /> },
    { id: "companies", label: "Manage Companies", icon: <Building2 className="w-4 h-4" /> },
    { id: "internships", label: "Manage Internships", icon: <ShieldCheck className="w-4 h-4" /> },
    {
      id: "settings",
      label: "Skills & Matching",
      icon: <SlidersHorizontal className="w-4 h-4" />,
    },
  ];

  const roles: Array<{ id: UserRole; label: string }> = [
    { id: "student", label: "Student" },
    { id: "recruiter", label: "Company" },
    { id: "admin", label: "Admin" },
  ];

  const body = (
    <div className="flex flex-col h-full w-64 bg-slate-900 border-r border-slate-800 text-slate-300 select-none">
      {/* Brand Logo */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (role === "student") onSelectStudentTab("dashboard");
            if (role === "recruiter") onSelectRecruiterTab("dashboard");
            if (role === "admin") onSelectAdminTab("overview");
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md"
        >
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </span>
          <span className="font-display font-bold text-lg tracking-tight text-slate-100">
            InternMatch <em className="not-italic text-indigo-400">AI</em>
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-100 rounded-md cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role Switcher */}
      <div className="px-4 pt-4 pb-2">
        <div
          className="grid grid-cols-3 gap-1 p-1 bg-slate-950/80 border border-slate-800 rounded-xl"
          role="tablist"
          aria-label="Role portal switcher"
        >
          {roles.map((r) => {
            const active = role === r.id;
            return (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onChangeRole(r.id);
                  onCloseMobile();
                }}
                className={`py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? "bg-slate-800 text-indigo-300 font-semibold shadow-xs"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Menu Sections */}
      <div className="flex-1 px-3 py-3 overflow-y-auto space-y-5">
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-500">
            MAIN MENU
          </p>
          <nav className="space-y-1" aria-label="Main menu">
            {role === "student" &&
              studentMainMenu.map((item) => {
                const active = studentTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectStudentTab(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-xl transition-colors cursor-pointer ${
                      active
                        ? "bg-indigo-500/15 text-indigo-300 font-semibold"
                        : "text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 font-medium"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className={active ? "text-indigo-400" : "text-slate-400"}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-xs font-mono tabular-nums font-semibold text-indigo-400">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

            {role === "recruiter" &&
              recruiterMainMenu.map((item) => {
                const active = recruiterTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectRecruiterTab(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl transition-colors cursor-pointer ${
                      active
                        ? "bg-indigo-500/15 text-indigo-300 font-semibold"
                        : "text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 font-medium"
                    }`}
                  >
                    <span className={active ? "text-indigo-400" : "text-slate-400"}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}

            {role === "admin" &&
              adminMainMenu.map((item) => {
                const active = adminTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectAdminTab(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-xl transition-colors cursor-pointer ${
                      active
                        ? "bg-indigo-500/15 text-indigo-300 font-semibold"
                        : "text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 font-medium"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className={active ? "text-indigo-400" : "text-slate-400"}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-xs font-mono tabular-nums font-semibold text-amber-400">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
          </nav>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-500">
            ACCOUNT
          </p>
          <div className="space-y-1">
            {role === "student" && (
              <button
                type="button"
                onClick={() => {
                  onSelectStudentTab("profile");
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl transition-colors cursor-pointer ${
                  studentTab === "profile"
                    ? "bg-indigo-500/15 text-indigo-300 font-semibold"
                    : "text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 font-medium"
                }`}
              >
                <User
                  className={`w-4 h-4 ${
                    studentTab === "profile" ? "text-indigo-400" : "text-slate-400"
                  }`}
                />
                <span>My Profile &amp; CV</span>
              </button>
            )}

            {role === "recruiter" && (
              <button
                type="button"
                onClick={() => {
                  onSelectRecruiterTab("company-profile");
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl transition-colors cursor-pointer ${
                  recruiterTab === "company-profile"
                    ? "bg-indigo-500/15 text-indigo-300 font-semibold"
                    : "text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 font-medium"
                }`}
              >
                <Building2
                  className={`w-4 h-4 ${
                    recruiterTab === "company-profile" ? "text-indigo-400" : "text-slate-400"
                  }`}
                />
                <span>Company Profile</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onOpenStudentRegister();
                onCloseMobile();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-slate-400" />
              <span>Register Student</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenCompanyRegister();
                onCloseMobile();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-slate-400" />
              <span>Register Company</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenLanding();
                onCloseMobile();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800/70 hover:text-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4 text-slate-400" />
              <span>Landing Page</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenLogin();
                onCloseMobile();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out / Login</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Active Student Switcher */}
      {role === "student" && (
        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <label
            htmlFor="sidebar-student-switch"
            className="block text-[11px] font-medium text-slate-400 mb-1.5"
          >
            Active student profile
          </label>
          <select
            id="sidebar-student-switch"
            value={activeStudent.id}
            onChange={(e) => onSelectStudent(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.department} · {s.cgpa.toFixed(2)})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block sticky top-0 h-screen shrink-0">{body}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{body}</div>
        </div>
      )}
    </>
  );
};
