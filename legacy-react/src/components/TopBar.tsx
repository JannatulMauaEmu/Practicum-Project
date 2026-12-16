import React, { useState } from "react";
import { Bell, Menu, Search } from "lucide-react";
import type { MessageItem, StudentProfile, UserRole } from "../types";
import type { AdminTab, RecruiterTab, StudentTab } from "./Sidebar";

interface TopBarProps {
  role: UserRole;
  activeStudent: StudentProfile;
  messages: MessageItem[];
  searchQuery: string;
  onChangeRole: (role: UserRole) => void;
  onChangeSearch: (value: string) => void;
  onOpenMobileNav: () => void;
  onSelectStudentTab: (tab: StudentTab) => void;
  onSelectRecruiterTab: (tab: RecruiterTab) => void;
  onSelectAdminTab: (tab: AdminTab) => void;
  onMarkMessageRead: (id: string) => void;
  onOpenCompanyRegister: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  role,
  activeStudent,
  messages,
  searchQuery,
  onChangeRole,
  onChangeSearch,
  onOpenMobileNav,
  onSelectStudentTab,
  onSelectRecruiterTab,
  onSelectAdminTab,
  onMarkMessageRead,
  onOpenCompanyRegister,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);

  const studentMessages = messages.filter((m) => m.studentId === activeStudent.id);
  const unreadCount = studentMessages.filter((m) => !m.read).length;

  const title =
    role === "student"
      ? "Student Dashboard"
      : role === "recruiter"
      ? "Company Dashboard"
      : "Admin Panel";

  const subtitle =
    role === "student"
      ? "Manage your internship journey"
      : role === "recruiter"
      ? "Manage your internships and discover talent"
      : "Approve companies, manage students & internships, monitor activity";

  const avatarInitials =
    role === "student" ? activeStudent.initials : role === "recruiter" ? "CO" : "AD";
  const accountName =
    role === "student"
      ? activeStudent.name
      : role === "recruiter"
      ? "Partner Recruiter"
      : "System Admin";
  const accountType =
    role === "student"
      ? "Student Account"
      : role === "recruiter"
      ? "Company Account"
      : "Administrator";

  const roleButtons: Array<{ id: UserRole; label: string }> = [
    { id: "student", label: "Student" },
    { id: "recruiter", label: "Company" },
    { id: "admin", label: "Admin" },
  ];

  return (
    <header className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur border-b border-slate-800">
      <div className="h-16 px-4 sm:px-7 flex items-center justify-between gap-3">
        {/* Left: Mobile Trigger + Title/Subtitle */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden p-2 -ml-2 text-slate-300 hover:text-white rounded-lg cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <h4 className="font-display font-semibold text-base text-slate-100 truncate">
              {title}
            </h4>
            <p className="text-xs text-slate-400 truncate hidden md:block">{subtitle}</p>
          </div>
        </div>

        {/* Right: Quick Role Switcher + Search + Notification Bell + User Chip */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <div
            className="hidden sm:inline-flex items-center p-1 bg-slate-950/80 border border-slate-800 rounded-xl gap-0.5"
            role="tablist"
            aria-label="Quick portal switch"
          >
            {roleButtons.map((r) => {
              const active = role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeRole(r.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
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

          <button
            type="button"
            onClick={onOpenCompanyRegister}
            className="hidden md:inline-flex px-3 py-1.5 text-xs font-semibold text-indigo-300 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            + Register Company
          </button>

          <div className="relative hidden lg:block w-48">
            <Search
              className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Search..."
              aria-label="Search roles, skills, or records"
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-xl border border-slate-700/80 bg-slate-950 hover:bg-slate-800 flex items-center justify-center text-slate-300 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {role === "student" && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-500 text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-4 space-y-3 z-40">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-semibold text-slate-100">Notifications</span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      if (role === "student") onSelectStudentTab("messages");
                      if (role === "recruiter") onSelectRecruiterTab("applicants");
                      if (role === "admin") onSelectAdminTab("overview");
                    }}
                    className="text-xs font-medium text-indigo-400 hover:underline cursor-pointer"
                  >
                    Open view
                  </button>
                </div>
                {studentMessages.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">No notifications yet.</p>
                ) : (
                  <div className="divide-y divide-slate-800 max-h-60 overflow-y-auto">
                    {studentMessages.slice(0, 4).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onMarkMessageRead(m.id);
                          setNotifOpen(false);
                          if (role === "student") onSelectStudentTab("messages");
                        }}
                        className="w-full py-2.5 text-left hover:bg-slate-800/70 rounded-lg px-2 -mx-2 cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {m.subject}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {m.companyName} · {m.sentAt}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (role === "student") onSelectStudentTab("profile");
              if (role === "recruiter") onSelectRecruiterTab("company-profile");
              if (role === "admin") onSelectAdminTab("overview");
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div
              className={`w-9 h-9 rounded-full font-display font-semibold text-xs text-white flex items-center justify-center shrink-0 ${
                role === "recruiter"
                  ? "bg-blue-600"
                  : role === "admin"
                  ? "bg-slate-700 border border-slate-600"
                  : "bg-indigo-600"
              }`}
            >
              {avatarInitials}
            </div>
            <div className="hidden md:block leading-tight">
              <strong className="block text-xs font-semibold text-slate-100">
                {accountName}
              </strong>
              <small className="block text-[11px] text-slate-400">{accountType}</small>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
