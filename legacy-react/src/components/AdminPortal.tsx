import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import type {
  ActivityLog,
  Application,
  CareerGoalBlueprint,
  CompanyProfile,
  Internship,
  LearningResource,
  MatchingSettings,
  PendingSkillRequest,
  ReportItem,
  StudentProfile,
} from "../types";
import type { AdminTab } from "./Sidebar";

interface AdminPortalProps {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  students: StudentProfile[];
  companies: CompanyProfile[];
  internships: Internship[];
  applications: Application[];
  activities: ActivityLog[];
  searchQuery: string;
  matchingSettings: MatchingSettings;
  standardSkills: string[];
  skillSynonyms: Record<string, string>;
  pendingSkillRequests: PendingSkillRequest[];
  careerGoals: CareerGoalBlueprint[];
  learningResources: LearningResource[];
  reports: ReportItem[];
  onToggleStudentVerified: (studentId: string) => void;
  onUpdateStudent: (student: StudentProfile) => void;
  onDeleteStudent: (studentId: string) => void;
  onApproveCompany: (companyId: string) => void;
  onRejectCompany: (companyId: string, reason: string) => void;
  onToggleCompanyStatus: (companyId: string) => void;
  onUpdateCompany: (company: CompanyProfile) => void;
  onDeleteCompany: (companyId: string) => void;
  onToggleInternshipStatus: (internshipId: string) => void;
  onToggleHideInternship: (internshipId: string) => void;
  onUpdateInternship: (internship: Internship) => void;
  onDeleteInternship: (internshipId: string) => void;
  onUpdateMatchingSettings: (settings: MatchingSettings) => void;
  onAddStandardSkill: (skill: string) => void;
  onRemoveStandardSkill: (skill: string) => void;
  onApproveSkillRequest: (requestId: string) => void;
  onDismissSkillRequest: (requestId: string) => void;
  onAddSkillSynonym: (alias: string, canonical: string) => void;
  onRemoveSkillSynonym: (alias: string) => void;
  onSaveCareerGoal: (blueprint: CareerGoalBlueprint) => void;
  onDeleteCareerGoal: (goalName: string) => void;
  onAddLearningResource: (resource: Omit<LearningResource, "id">) => void;
  onDeleteLearningResource: (resourceId: string) => void;
  onResolveReport: (
    reportId: string,
    resolution: "Resolved" | "Dismissed",
    hideTargetInternship?: boolean
  ) => void;
  onResetDemo: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  activeTab,
  onChangeTab,
  students,
  companies,
  internships,
  applications,
  activities,
  searchQuery,
  matchingSettings,
  standardSkills,
  skillSynonyms,
  pendingSkillRequests,
  careerGoals,
  learningResources,
  reports,
  onToggleStudentVerified,
  onUpdateStudent,
  onDeleteStudent,
  onApproveCompany,
  onRejectCompany,
  onToggleCompanyStatus,
  onUpdateCompany,
  onDeleteCompany,
  onToggleInternshipStatus,
  onToggleHideInternship,
  onUpdateInternship,
  onDeleteInternship,
  onUpdateMatchingSettings,
  onAddStandardSkill,
  onRemoveStandardSkill,
  onApproveSkillRequest,
  onDismissSkillRequest,
  onAddSkillSynonym,
  onRemoveSkillSynonym,
  onSaveCareerGoal,
  onDeleteCareerGoal,
  onAddLearningResource,
  onDeleteLearningResource,
  onResolveReport,
  onResetDemo,
}) => {
  const [companyFilter, setCompanyFilter] = useState<
    "All" | "Pending" | "Active" | "Rejected" | "Suspended"
  >("All");
  const [inspectCompany, setInspectCompany] = useState<CompanyProfile | null>(null);
  const [inspectStudent, setInspectStudent] = useState<StudentProfile | null>(null);
  const [editStudent, setEditStudent] = useState<StudentProfile | null>(null);
  const [editCompany, setEditCompany] = useState<CompanyProfile | null>(null);
  const [editInternship, setEditInternship] = useState<Internship | null>(null);

  const [rejectTarget, setRejectTarget] = useState<CompanyProfile | null>(null);
  const [rejectReason, setRejectReason] = useState(
    "Incomplete business registration documentation or unverified corporate domain."
  );

  // Matching Settings form state
  const [skillWeight, setSkillWeight] = useState(String(matchingSettings.skillWeight));
  const [interestWeight, setInterestWeight] = useState(String(matchingSettings.interestWeight));
  const [cgpaWeight, setCgpaWeight] = useState(String(matchingSettings.cgpaWeight));
  const [minThreshold, setMinThreshold] = useState(String(matchingSettings.minMatchThreshold));
  const [weightsError, setWeightsError] = useState<string | null>(null);
  const [weightsSaved, setWeightsSaved] = useState(false);

  // Standard skills & synonyms state
  const [newStdSkill, setNewStdSkill] = useState("");
  const [synAlias, setSynAlias] = useState("");
  const [synCanonical, setSynCanonical] = useState(standardSkills[0] ?? "Python");

  // Career Goal & Learning Resource state
  const [goalTitle, setGoalTitle] = useState("");
  const [goalSkills, setGoalSkills] = useState("");
  const [goalKeywords, setGoalKeywords] = useState("");
  const [resSkill, setResSkill] = useState(standardSkills[0] ?? "Python");
  const [resTitle, setResTitle] = useState("");
  const [resProvider, setResProvider] = useState("");
  const [resUrl, setResUrl] = useState("https://");

  const q = searchQuery.trim().toLowerCase();

  const filteredStudents = useMemo(
    () =>
      students.filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q) ||
          s.skills.some((sk) => sk.toLowerCase().includes(q))
      ),
    [students, q]
  );

  const filteredCompanies = useMemo(
    () =>
      companies.filter((c) => {
        if (companyFilter !== "All" && c.status !== companyFilter) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q) ||
          (c.email ?? "").toLowerCase().includes(q)
        );
      }),
    [companies, companyFilter, q]
  );

  const filteredInternships = useMemo(
    () =>
      internships.filter(
        (i) =>
          !q ||
          i.title.toLowerCase().includes(q) ||
          i.companyName.toLowerCase().includes(q) ||
          i.domain.toLowerCase().includes(q)
      ),
    [internships, q]
  );

  const filteredActivities = useMemo(
    () =>
      activities.filter(
        (a) =>
          !q ||
          a.actor.toLowerCase().includes(q) ||
          a.action.toLowerCase().includes(q) ||
          a.target.toLowerCase().includes(q)
      ),
    [activities, q]
  );

  const pendingCompanies = companies.filter((c) => c.status === "Pending");
  const openInternshipsCount = internships.filter(
    (i) => i.status === "Open" && !i.hiddenByAdmin
  ).length;
  const openReports = reports.filter((r) => r.status === "Open");

  const selectedCount = applications.filter((a) => a.status === "Selected").length;
  const selectionRate =
    applications.length > 0 ? Math.round((selectedCount / applications.length) * 100) : 0;

  const subTabs: Array<{ id: AdminTab; label: string; count?: number }> = [
    { id: "overview", label: "Overview & Logs" },
    { id: "students", label: "Students", count: students.length },
    { id: "companies", label: "Companies", count: companies.length },
    { id: "internships", label: "Internships", count: internships.length },
    { id: "settings", label: "Skills & Matching" },
  ];

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    onRejectCompany(
      rejectTarget.id,
      rejectReason.trim() || "Rejected by administrator review."
    );
    setRejectTarget(null);
  };

  const handleSaveWeights = (e: React.FormEvent) => {
    e.preventDefault();
    const s = Number(skillWeight);
    const i = Number(interestWeight);
    const c = Number(cgpaWeight);
    const m = Number(minThreshold);

    if (
      !Number.isFinite(s) ||
      !Number.isFinite(i) ||
      !Number.isFinite(c) ||
      s < 0 ||
      i < 0 ||
      c < 0
    ) {
      setWeightsError("All weights must be non-negative numbers.");
      return;
    }
    if (Math.round(s + i + c) !== 100) {
      setWeightsError(`Skill + Interest + CGPA weights must equal 100% (currently ${s + i + c}%).`);
      return;
    }
    if (!Number.isFinite(m) || m < 0 || m > 100) {
      setWeightsError("Minimum match threshold must be between 0 and 100%.");
      return;
    }
    setWeightsError(null);
    onUpdateMatchingSettings({
      skillWeight: s,
      interestWeight: i,
      cgpaWeight: c,
      minMatchThreshold: m,
    });
    setWeightsSaved(true);
    setTimeout(() => setWeightsSaved(false), 3000);
  };

  return (
    <>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <section className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-blue-900 border border-indigo-500/20 text-white rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-display font-bold">Admin Control Panel</h2>
            <p className="text-sm text-indigo-100 mt-1">
              Approve companies, moderate reports, configure matching weights, and monitor system
              activity.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDemo}
            className="px-4 py-2.5 text-xs font-semibold bg-white text-indigo-700 hover:bg-indigo-50 rounded-xl inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        </section>

        {/* 4-Column Stat Cards (incl. Selection Rate) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onChangeTab("students")}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-violet-500/15 text-violet-300 border border-violet-500/20 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Registered Students</p>
              <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                {students.length}
              </h3>
              <small className="text-xs text-slate-500">
                {students.filter((s) => s.verified).length} verified
              </small>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("companies")}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-500/20 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Partner Companies</p>
              <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                {companies.length}
              </h3>
              <small
                className={`text-xs ${
                  pendingCompanies.length > 0 ? "text-amber-300 font-semibold" : "text-slate-500"
                }`}
              >
                {pendingCompanies.length} pending approval
              </small>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("internships")}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Open Internships</p>
              <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                {openInternshipsCount}
              </h3>
              <small className="text-xs text-slate-500">{internships.length} total posted</small>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("overview")}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/20 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Applications &amp; Selection</p>
              <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                {applications.length}{" "}
                <span className="text-sm font-semibold text-emerald-400">
                  ({selectionRate}% hired)
                </span>
              </h3>
              <small className="text-xs text-slate-500">
                {openReports.length} open report{openReports.length === 1 ? "" : "s"}
              </small>
            </div>
          </button>
        </section>

        {/* Sub-Navigation */}
        <div className="flex flex-wrap items-center gap-2">
          {subTabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
                }`}
              >
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={`font-mono tabular-nums ${
                      active ? "text-indigo-100" : "text-slate-500"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Pending Company Approvals Queue */}
              <section className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <h5 className="text-base font-display font-semibold text-slate-100">
                      Pending Company Approvals
                    </h5>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Companies must be approved before publishing internships
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeTab("companies")}
                    className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                  >
                    All companies
                  </button>
                </div>

                {pendingCompanies.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
                    <p className="text-sm font-medium text-slate-100">All caught up</p>
                    <p className="text-xs text-slate-400">
                      No pending company registrations waiting for review.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {pendingCompanies.map((c) => (
                      <div key={c.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-display font-semibold text-slate-100">
                              {c.name}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              {c.industry} · {c.location}
                            </div>
                            {c.registrationNumber && (
                              <div className="text-[11px] font-mono text-slate-500 mt-1">
                                Reg ID: {c.registrationNumber}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectCompany(c)}
                            className="text-xs font-medium text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" /> Details
                          </button>
                        </div>

                        {c.description && (
                          <p className="text-xs text-slate-400 leading-relaxed">{c.description}</p>
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onApproveCompany(c.id)}
                            className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve Company
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectTarget(c)}
                            className="py-2 px-3 text-xs font-semibold text-red-300 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* System Activity Log */}
              <section className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-indigo-400" />
                    <h5 className="text-base font-display font-semibold text-slate-100">
                      System Activity Log
                    </h5>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {filteredActivities.length} events
                  </span>
                </div>

                <div className="divide-y divide-slate-800 max-h-[380px] overflow-y-auto pr-1">
                  {filteredActivities.map((act) => (
                    <div
                      key={act.id}
                      className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-sm"
                    >
                      <div>
                        <span className="font-semibold text-slate-100">{act.actor}</span>{" "}
                        <span className="text-slate-400">{act.action.toLowerCase()}</span>{" "}
                        <span className="font-medium text-slate-200">{act.target}</span>
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {act.role} · {act.timestamp}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Reports Moderation Queue (Sec 11.5 & 13.3) */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Flag className="w-4 h-4 text-red-400" />
                  <div>
                    <h5 className="text-base font-display font-semibold text-slate-100">
                      Reported Listings &amp; Messages
                    </h5>
                    <p className="text-xs text-slate-400">
                      Review user reports and hide misleading or fake internships
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {openReports.length} open
                </span>
              </div>

              {reports.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No reports submitted.</p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            {rep.targetType}
                          </span>
                          <span className="text-sm font-semibold text-slate-100">
                            {rep.targetTitle}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              rep.status === "Open"
                                ? "bg-red-500/15 text-red-300 border border-red-500/30"
                                : rep.status === "Resolved"
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                : "bg-slate-800 text-slate-300 border border-slate-700"
                            }`}
                          >
                            {rep.status}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300">
                          <strong>{rep.reason}:</strong> {rep.details}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Reported by {rep.reportedBy} · {rep.createdAt}
                        </div>
                      </div>

                      {rep.status === "Open" && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {rep.targetType === "internship" && (
                            <button
                              type="button"
                              onClick={() => onResolveReport(rep.id, "Resolved", true)}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-xl cursor-pointer"
                            >
                              Hide Listing &amp; Resolve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onResolveReport(rep.id, "Resolved", false)}
                            className="px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 rounded-xl cursor-pointer"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => onResolveReport(rep.id, "Dismissed", false)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* STUDENTS TAB */}
        {activeTab === "students" && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h5 className="text-base font-display font-semibold text-slate-100">
                  Manage Students
                </h5>
                <p className="text-xs text-slate-400 mt-0.5">
                  View, edit, verify, or remove student accounts
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {filteredStudents.length} students
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 px-4">University / Dept</th>
                    <th className="py-2.5 px-4 text-right">CGPA</th>
                    <th className="py-2.5 px-4">Skills</th>
                    <th className="py-2.5 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-800/40">
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-slate-100">{s.name}</div>
                        <div className="text-xs text-slate-400">{s.email}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-400">
                        {s.university} · {s.department}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100">
                        {s.cgpa.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-400 max-w-xs truncate">
                        {s.skills.join(", ")}
                      </td>
                      <td className="py-3 pl-4 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => setInspectStudent(s)}
                          className="text-xs font-medium text-slate-400 hover:text-indigo-400 cursor-pointer"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditStudent(s)}
                          className="text-xs font-medium text-slate-400 hover:text-indigo-400 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleStudentVerified(s.id)}
                          className={`text-xs font-semibold cursor-pointer hover:underline ${
                            s.verified ? "text-emerald-400" : "text-amber-300"
                          }`}
                        >
                          {s.verified ? "Verified" : "Verify"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(s.id)}
                          className="text-xs font-medium text-red-400 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* COMPANIES TAB */}
        {activeTab === "companies" && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h5 className="text-base font-display font-semibold text-slate-100">
                  Manage Companies &amp; Approvals
                </h5>
                <p className="text-xs text-slate-400 mt-0.5">
                  Approve, reject with feedback, edit, suspend, or remove companies
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(["All", "Pending", "Active", "Rejected", "Suspended"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setCompanyFilter(status)}
                    className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                      companyFilter === status
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                    <th className="py-2.5 pr-4">Company</th>
                    <th className="py-2.5 px-4">Industry</th>
                    <th className="py-2.5 px-4">Location</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm">
                  {filteredCompanies.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/40">
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-slate-100">{c.name}</div>
                        <div className="text-xs text-slate-400">{c.email || c.website}</div>
                        {c.status === "Rejected" && c.rejectionReason && (
                          <div className="text-[11px] text-red-400 mt-0.5">
                            Reason: {c.rejectionReason}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-400">{c.industry}</td>
                      <td className="py-3 px-4 text-xs text-slate-400">{c.location}</td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg ${
                            c.status === "Active"
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                              : c.status === "Pending"
                              ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                              : "bg-red-500/15 text-red-300 border border-red-500/30"
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 pl-4 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => setInspectCompany(c)}
                          className="text-xs font-medium text-slate-400 hover:text-indigo-400 cursor-pointer"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditCompany(c)}
                          className="text-xs font-medium text-slate-400 hover:text-indigo-400 cursor-pointer"
                        >
                          Edit
                        </button>
                        {c.status === "Pending" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onApproveCompany(c.id)}
                              className="text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectTarget(c)}
                              className="text-xs font-semibold text-red-400 hover:underline cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleCompanyStatus(c.id)}
                            className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                          >
                            {c.status === "Active" ? "Suspend" : "Activate"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteCompany(c.id)}
                          className="text-xs font-medium text-red-400 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* INTERNSHIPS TAB */}
        {activeTab === "internships" && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h5 className="text-base font-display font-semibold text-slate-100">
                  Manage Internships
                </h5>
                <p className="text-xs text-slate-400 mt-0.5">
                  Edit, close, hide reported listings, or remove postings
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {filteredInternships.length} listings
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                    <th className="py-2.5 pr-4">Internship</th>
                    <th className="py-2.5 px-4">Company</th>
                    <th className="py-2.5 px-4 text-right">Applicants</th>
                    <th className="py-2.5 px-4">Visibility</th>
                    <th className="py-2.5 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm">
                  {filteredInternships.map((job) => {
                    const count = applications.filter((a) => a.internshipId === job.id).length;
                    return (
                      <tr key={job.id} className="hover:bg-slate-800/40">
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-slate-100">{job.title}</div>
                          <div className="text-xs text-slate-400">
                            {job.requiredSkills.join(" · ")}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-400">{job.companyName}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100">
                          {count}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold space-x-1.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-lg ${
                              job.status === "Open"
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                : "bg-slate-800 text-slate-300 border border-slate-700"
                            }`}
                          >
                            {job.status}
                          </span>
                          {job.hiddenByAdmin && (
                            <span className="inline-block px-2 py-0.5 rounded-lg bg-red-500/15 text-red-300 border border-red-500/30">
                              Hidden
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-4 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => setEditInternship(job)}
                            className="text-xs font-medium text-slate-400 hover:text-indigo-400 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleHideInternship(job.id)}
                            className="text-xs font-medium text-amber-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <EyeOff className="w-3 h-3" />
                            {job.hiddenByAdmin ? "Unhide" : "Hide"}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleInternshipStatus(job.id)}
                            className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                          >
                            {job.status === "Open" ? "Close" : "Reopen"}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteInternship(job.id)}
                            className="text-xs font-semibold text-red-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* SKILLS, GOALS & MATCHING SETTINGS TAB (Sec 13.4 - 13.5) */}
        {activeTab === "settings" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Matching Weights & Threshold */}
            <section className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
                <div>
                  <h5 className="text-base font-display font-semibold text-slate-100">
                    Matching Weights &amp; Threshold
                  </h5>
                  <p className="text-xs text-slate-400">
                    Formula weights must total 100%
                  </p>
                </div>
              </div>

              {weightsError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{weightsError}</span>
                </div>
              )}

              <form onSubmit={handleSaveWeights} className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Skill (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={skillWeight}
                      onChange={(e) => setSkillWeight(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Interest (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={interestWeight}
                      onChange={(e) => setInterestWeight(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      CGPA (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={cgpaWeight}
                      onChange={(e) => setCgpaWeight(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Minimum Recommendation Match Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  {weightsSaved ? (
                    <span className="text-xs font-medium text-emerald-400">
                      ✓ Matching settings updated
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400 font-mono tabular-nums">
                      Total:{" "}
                      {(Number(skillWeight) || 0) +
                        (Number(interestWeight) || 0) +
                        (Number(cgpaWeight) || 0)}
                      %
                    </span>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
                  >
                    Save Weights
                  </button>
                </div>
              </form>
            </section>

            {/* Standard Skill List, Requests & Synonyms */}
            <section className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div>
                <h5 className="text-base font-display font-semibold text-slate-100">
                  Standard Skill List &amp; Synonyms
                </h5>
                <p className="text-xs text-slate-400">
                  Approve student custom skill requests, maintain standard skills, and map aliases
                </p>
              </div>

              {pendingSkillRequests.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <div className="text-xs font-semibold text-amber-200">
                    Pending Student Skill Requests ({pendingSkillRequests.length})
                  </div>
                  <div className="divide-y divide-amber-500/20">
                    {pendingSkillRequests.map((req) => (
                      <div
                        key={req.id}
                        className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <strong className="text-slate-100">{req.skillName}</strong>{" "}
                          <span className="text-slate-300">
                            requested by {req.requestedByName} ({req.requestedAt})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onApproveSkillRequest(req.id)}
                            className="px-2.5 py-1 font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissSkillRequest(req.id)}
                            className="px-2.5 py-1 font-medium text-slate-300 hover:text-slate-100 cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {standardSkills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 rounded-lg"
                    >
                      {sk}
                      <button
                        type="button"
                        onClick={() => onRemoveStandardSkill(sk)}
                        className="text-slate-400 hover:text-red-400 cursor-pointer"
                        aria-label={`Remove ${sk}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={newStdSkill}
                    onChange={(e) => setNewStdSkill(e.target.value)}
                    placeholder="Add new standard skill (e.g. Kubernetes)"
                    className="flex-1 px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newStdSkill.trim()) {
                        onAddStandardSkill(newStdSkill.trim());
                        setNewStdSkill("");
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
                  >
                    Add Skill
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-2">
                <div className="text-xs font-semibold text-slate-200">Skill Synonyms</div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(skillSynonyms).map(([alias, canon]) => (
                    <span
                      key={alias}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 rounded-lg"
                    >
                      {alias} → {canon}
                      <button
                        type="button"
                        onClick={() => onRemoveSkillSynonym(alias)}
                        className="text-indigo-400 hover:text-red-400 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={synAlias}
                    onChange={(e) => setSynAlias(e.target.value)}
                    placeholder="Alias (e.g. k8s)"
                    className="px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <select
                    value={synCanonical}
                    onChange={(e) => setSynCanonical(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-slate-700 rounded-xl bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {standardSkills.map((sk) => (
                      <option key={sk} value={sk}>
                        {sk}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (synAlias.trim() && synCanonical) {
                        onAddSkillSynonym(synAlias.trim().toLowerCase(), synCanonical);
                        setSynAlias("");
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-950/60 border border-slate-700 rounded-xl hover:bg-slate-800 cursor-pointer"
                  >
                    Map Synonym
                  </button>
                </div>
              </div>
            </section>

            {/* Career Goals & Learning Resources */}
            <section className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div>
                <h5 className="text-base font-display font-semibold text-slate-100">
                  Career Goals &amp; Required Skills
                </h5>
                <p className="text-xs text-slate-400">
                  Curate career goal blueprints shown in the Skill Gap Analyzer
                </p>
              </div>

              <div className="divide-y divide-slate-800">
                {careerGoals.map((cg) => (
                  <div
                    key={cg.goal}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-100">{cg.goal}</div>
                      <div className="text-slate-400">{cg.requiredSkills.join(" → ")}</div>
                    </div>
                    {careerGoals.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteCareerGoal(cg.goal)}
                        className="text-red-400 hover:underline cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const reqs = goalSkills
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (!goalTitle.trim() || reqs.length === 0) return;
                  onSaveCareerGoal({
                    goal: goalTitle.trim(),
                    requiredSkills: reqs,
                    domainKeywords: goalKeywords
                      .split(",")
                      .map((s) => s.trim().toLowerCase())
                      .filter(Boolean),
                  });
                  setGoalTitle("");
                  setGoalSkills("");
                  setGoalKeywords("");
                }}
                className="space-y-2.5 border-t border-slate-800 pt-3"
              >
                <input
                  required
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Career goal title (e.g. Cloud DevOps Intern)"
                  className="w-full px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  required
                  value={goalSkills}
                  onChange={(e) => setGoalSkills(e.target.value)}
                  placeholder="Ordered skills (comma-separated: Python, Docker, Git, SQL)"
                  className="w-full px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Save Career Goal
                </button>
              </form>
            </section>

            {/* Learning Resources */}
            <section className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div>
                <h5 className="text-base font-display font-semibold text-slate-100">
                  Learning Resources
                </h5>
                <p className="text-xs text-slate-400">
                  Link curated tutorials to missing skills for student learning paths
                </p>
              </div>

              <div className="divide-y divide-slate-800 max-h-60 overflow-y-auto">
                {learningResources.map((res) => (
                  <div
                    key={res.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-100 truncate">
                        {res.skill}: {res.title}
                      </div>
                      <div className="text-slate-400 truncate">
                        {res.provider} · {res.url}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteLearningResource(res.id)}
                      className="text-red-400 hover:underline cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!resTitle.trim() || !resProvider.trim() || !resUrl.trim()) return;
                  onAddLearningResource({
                    skill: resSkill,
                    title: resTitle.trim(),
                    provider: resProvider.trim(),
                    url: resUrl.trim(),
                  });
                  setResTitle("");
                  setResProvider("");
                }}
                className="space-y-2.5 border-t border-slate-800 pt-3"
              >
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={resSkill}
                    onChange={(e) => setResSkill(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-slate-700 rounded-xl bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {standardSkills.map((sk) => (
                      <option key={sk} value={sk}>
                        {sk}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={resProvider}
                    onChange={(e) => setResProvider(e.target.value)}
                    placeholder="Provider (e.g. Coursera)"
                    className="px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <input
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="Course or resource title"
                  className="w-full px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  required
                  type="url"
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Learning Resource
                </button>
              </form>
            </section>
          </div>
        )}
      </div>

      {/* Reject Company Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRejectSubmit}
            className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-display font-semibold text-slate-100">
                  Reject {rejectTarget.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Provide a reason so the company knows what to update before re-review.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label
                htmlFor="reject-reason"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Rejection Reason *
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-xl cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Student Modal */}
      {editStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateStudent(editStudent);
              setEditStudent(null);
            }}
            className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-display font-semibold text-slate-100">
              Edit Student Account
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
                <input
                  required
                  value={editStudent.name}
                  onChange={(e) => setEditStudent({ ...editStudent, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Department
                  </label>
                  <input
                    required
                    value={editStudent.department}
                    onChange={(e) =>
                      setEditStudent({ ...editStudent, department: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">CGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4"
                    value={editStudent.cgpa}
                    onChange={(e) =>
                      setEditStudent({
                        ...editStudent,
                        cgpa: Math.min(4, Math.max(0, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditStudent(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Save Student
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Company Modal */}
      {editCompany && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateCompany(editCompany);
              setEditCompany(null);
            }}
            className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-display font-semibold text-slate-100">Edit Company</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Name</label>
                <input
                  required
                  value={editCompany.name}
                  onChange={(e) => setEditCompany({ ...editCompany, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Industry</label>
                <input
                  required
                  value={editCompany.industry}
                  onChange={(e) => setEditCompany({ ...editCompany, industry: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Location</label>
                <input
                  required
                  value={editCompany.location}
                  onChange={(e) => setEditCompany({ ...editCompany, location: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditCompany(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Save Company
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Internship Modal */}
      {editInternship && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateInternship(editInternship);
              setEditInternship(null);
            }}
            className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-display font-semibold text-slate-100">
              Edit Internship Listing
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Title</label>
                <input
                  required
                  value={editInternship.title}
                  onChange={(e) =>
                    setEditInternship({ ...editInternship, title: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Stipend</label>
                <input
                  required
                  value={editInternship.stipend}
                  onChange={(e) =>
                    setEditInternship({ ...editInternship, stipend: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editInternship.description}
                  onChange={(e) =>
                    setEditInternship({ ...editInternship, description: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditInternship(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Save Listing
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Company Modal */}
      {inspectCompany && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-display font-semibold text-slate-100">
                  {inspectCompany.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {inspectCompany.industry} · {inspectCompany.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectCompany(null)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-800 text-xs">
              <div className="py-2 flex justify-between gap-4">
                <span className="text-slate-400">Contact Person</span>
                <span className="font-medium text-slate-100">
                  {inspectCompany.contactName || "—"}
                </span>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <span className="text-slate-400">Email</span>
                <span className="font-medium text-slate-100">{inspectCompany.email || "—"}</span>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <span className="text-slate-400">Website</span>
                <span className="font-medium text-slate-100">{inspectCompany.website}</span>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <span className="text-slate-400">Registration ID</span>
                <span className="font-mono text-slate-100">
                  {inspectCompany.registrationNumber || "—"}
                </span>
              </div>
            </div>

            {inspectCompany.description && (
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 border border-slate-800 p-3 rounded-xl">
                {inspectCompany.description}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setInspectCompany(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Close
              </button>
              {inspectCompany.status === "Pending" && (
                <button
                  type="button"
                  onClick={() => {
                    onApproveCompany(inspectCompany.id);
                    setInspectCompany(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl cursor-pointer"
                >
                  Approve Company
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Inspect Student Modal */}
      {inspectStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-display font-semibold text-slate-100">
                  {inspectStudent.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {inspectStudent.university} · {inspectStudent.department} · CGPA{" "}
                  <span className="font-mono tabular-nums">{inspectStudent.cgpa.toFixed(2)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectStudent(null)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="text-slate-400 mb-1">Career Goal &amp; Interests</div>
                <div className="text-slate-100 font-medium">
                  {inspectStudent.careerGoal} · {inspectStudent.interests.join(", ")}
                </div>
              </div>
              <div>
                <div className="text-slate-400 mb-1">Verified Skills</div>
                <div className="text-slate-200">{inspectStudent.skills.join(" · ")}</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setInspectStudent(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleStudentVerified(inspectStudent.id);
                  setInspectStudent(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                {inspectStudent.verified ? "Revoke Verification" : "Verify Student"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
