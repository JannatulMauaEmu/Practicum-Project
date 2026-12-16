import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Edit3,
  FileText,
  Mail,
  Plus,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import type {
  Application,
  ApplicationStatus,
  CompanyProfile,
  Internship,
  InterviewDetails,
  MatchingSettings,
  SkillLevel,
  StudentProfile,
} from "../types";
import type { RecruiterTab } from "./Sidebar";
import { computeMatch } from "../utils/matchingEngine";

interface RecruiterPortalProps {
  activeTab: RecruiterTab;
  onChangeTab: (tab: RecruiterTab) => void;
  companies: CompanyProfile[];
  selectedCompanyId: string;
  onSelectCompany: (companyId: string) => void;
  internships: Internship[];
  students: StudentProfile[];
  applications: Application[];
  searchQuery: string;
  matchingSettings: MatchingSettings;
  standardSkills: string[];
  skillSynonyms: Record<string, string>;
  onUpdateApplicationStatus: (
    applicationId: string,
    status: ApplicationStatus,
    interview?: InterviewDetails
  ) => void;
  onRejectApplicant: (applicationId: string, feedback?: string) => void;
  onCreateInternship: (internship: Omit<Internship, "id" | "postedAt" | "status">) => void;
  onEditInternship: (updated: Internship) => void;
  onToggleInternshipStatus: (internshipId: string) => void;
  onDeleteCompanyInternship: (internshipId: string) => void;
  onUpdateCompany: (updated: CompanyProfile) => void;
  onSendRecruiterMessage: (
    studentId: string,
    companyId: string,
    subject: string,
    body: string
  ) => void;
  onOpenCompanyRegister: () => void;
}

const NEXT_STAGE_MAP: Partial<Record<ApplicationStatus, ApplicationStatus>> = {
  Applied: "Under review",
  "Under review": "Shortlisted",
  Shortlisted: "Interview scheduled",
  "Interview scheduled": "Selected",
};

const AVATAR_TONES = [
  "bg-indigo-600 text-white",
  "bg-violet-600 text-white",
  "bg-blue-600 text-white",
  "bg-emerald-600 text-white",
];

function isEffectivelyClosed(job: Internship, appCount: number): boolean {
  if (job.status === "Closed") return true;
  const today = new Date().toISOString().slice(0, 10);
  if (job.deadline && job.deadline < today) return true;
  if (job.maxApplicants && appCount >= job.maxApplicants) return true;
  return false;
}

export const RecruiterPortal: React.FC<RecruiterPortalProps> = ({
  activeTab,
  onChangeTab,
  companies,
  selectedCompanyId,
  onSelectCompany,
  internships,
  students,
  applications,
  searchQuery,
  matchingSettings,
  standardSkills,
  skillSynonyms,
  onUpdateApplicationStatus,
  onRejectApplicant,
  onCreateInternship,
  onEditInternship,
  onToggleInternshipStatus,
  onDeleteCompanyInternship,
  onUpdateCompany,
  onSendRecruiterMessage,
  onOpenCompanyRegister,
}) => {
  const activeCompany =
    companies.find((c) => c.id === selectedCompanyId) ?? companies[0];

  const [selectedInternshipId, setSelectedInternshipId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [analyticsJobId, setAnalyticsJobId] = useState<string>("all");

  const [inspectAppId, setInspectAppId] = useState<string | null>(null);
  const [scheduleAppId, setScheduleAppId] = useState<string | null>(null);
  const [rejectAppId, setRejectAppId] = useState<string | null>(null);
  const [rejectFeedback, setRejectFeedback] = useState("");
  const [messageTarget, setMessageTarget] = useState<{
    studentId: string;
    studentName: string;
    companyId: string;
    jobTitle: string;
  } | null>(null);
  const [msgSubject, setMsgSubject] = useState("");
  const [msgBody, setMsgBody] = useState("");
  const [editingJob, setEditingJob] = useState<Internship | null>(null);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  const [intDate, setIntDate] = useState("2026-12-22");
  const [intTime, setIntTime] = useState("11:00 AM");
  const [intMode, setIntMode] = useState<"Video Call" | "On-site">("Video Call");
  const [intLink, setIntLink] = useState("https://meet.example.com/intern-interview");
  const [intNotes, setIntNotes] = useState(
    "Please be ready to walk through one recent project and your core skills."
  );

  // Post internship state
  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState("Artificial Intelligence");
  const [duration, setDuration] = useState("3 months");
  const [location, setLocation] = useState<"On-site" | "Remote" | "Hybrid">("Hybrid");
  const [stipend, setStipend] = useState("$350 / month");
  const [deadline, setDeadline] = useState("2027-02-15");
  const [maxApplicants, setMaxApplicants] = useState("30");
  const [minCgpa, setMinCgpa] = useState("3.0");
  const [minSkillLevel, setMinSkillLevel] = useState<SkillLevel>("Beginner");

  const [skillInput, setSkillInput] = useState("");
  const [requiredSkills, setRequiredSkills] = useState<string[]>(["Python", "SQL"]);
  const [prefInput, setPrefInput] = useState("");
  const [preferredSkills, setPreferredSkills] = useState<string[]>([]);
  const [mustInput, setMustInput] = useState("");
  const [mustHaveSkills, setMustHaveSkills] = useState<string[]>([]);
  const [description, setDescription] = useState("");

  // Company profile edit state
  const [compName, setCompName] = useState(activeCompany?.name ?? "");
  const [compIndustry, setCompIndustry] = useState(activeCompany?.industry ?? "");
  const [compContact, setCompContact] = useState(activeCompany?.contactName ?? "");
  const [compEmail, setCompEmail] = useState(activeCompany?.email ?? "");
  const [compWebsite, setCompWebsite] = useState(activeCompany?.website ?? "");
  const [compLocation, setCompLocation] = useState(activeCompany?.location ?? "");
  const [compPhone, setCompPhone] = useState(activeCompany?.phone ?? "");
  const [compDesc, setCompDesc] = useState(activeCompany?.description ?? "");
  const [compSaved, setCompSaved] = useState(false);

  useEffect(() => {
    if (!activeCompany) return;
    setCompName(activeCompany.name);
    setCompIndustry(activeCompany.industry);
    setCompContact(activeCompany.contactName ?? "");
    setCompEmail(activeCompany.email ?? "");
    setCompWebsite(activeCompany.website);
    setCompLocation(activeCompany.location);
    setCompPhone(activeCompany.phone ?? "");
    setCompDesc(activeCompany.description ?? "");
    setSelectedInternshipId("all");
    setAnalyticsJobId("all");
  }, [activeCompany]);

  const companyInternships = useMemo(
    () =>
      activeCompany
        ? internships.filter((i) => i.companyId === activeCompany.id)
        : internships,
    [internships, activeCompany]
  );

  const companyInternshipIds = useMemo(
    () => new Set(companyInternships.map((i) => i.id)),
    [companyInternships]
  );

  const companyApplications = useMemo(
    () => applications.filter((a) => companyInternshipIds.has(a.internshipId)),
    [applications, companyInternshipIds]
  );

  const rankedApplicants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return companyApplications
      .map((app) => {
        const student = students.find((s) => s.id === app.studentId);
        const internship = companyInternships.find((i) => i.id === app.internshipId);
        if (!student || !internship) return null;
        const match = computeMatch(
          student,
          internship,
          [app],
          matchingSettings,
          internships,
          [],
          skillSynonyms
        );
        return { app, student, internship, match };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .filter(({ app, student, internship }) => {
        if (selectedInternshipId !== "all" && internship.id !== selectedInternshipId) {
          return false;
        }
        if (statusFilter !== "All" && app.status !== statusFilter) {
          return false;
        }
        if (!q) return true;
        return (
          student.name.toLowerCase().includes(q) ||
          internship.title.toLowerCase().includes(q) ||
          student.skills.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.match.matchScore - a.match.matchScore);
  }, [
    companyApplications,
    students,
    companyInternships,
    internships,
    selectedInternshipId,
    statusFilter,
    searchQuery,
    matchingSettings,
    skillSynonyms,
  ]);

  const pipelineCounts = useMemo(() => {
    const relevant =
      selectedInternshipId === "all"
        ? companyApplications
        : companyApplications.filter((a) => a.internshipId === selectedInternshipId);
    return {
      Applied: relevant.filter((a) => a.status === "Applied").length,
      "Under review": relevant.filter((a) => a.status === "Under review").length,
      Shortlisted: relevant.filter((a) => a.status === "Shortlisted").length,
      "Interview scheduled": relevant.filter((a) => a.status === "Interview scheduled").length,
      Selected: relevant.filter((a) => a.status === "Selected").length,
      Rejected: relevant.filter((a) => a.status === "Rejected").length,
    };
  }, [companyApplications, selectedInternshipId]);

  // Hiring Analytics for Dashboard (Sec 12.1 - 12.2)
  const analyticsData = useMemo(() => {
    const relevantApps =
      analyticsJobId === "all"
        ? companyApplications
        : companyApplications.filter((a) => a.internshipId === analyticsJobId);

    const funnel = [
      { stage: "Applied", count: relevantApps.filter((a) => a.status === "Applied").length },
      {
        stage: "Under review",
        count: relevantApps.filter((a) => a.status === "Under review").length,
      },
      {
        stage: "Shortlisted",
        count: relevantApps.filter((a) => a.status === "Shortlisted").length,
      },
      {
        stage: "Interview",
        count: relevantApps.filter((a) => a.status === "Interview scheduled").length,
      },
      { stage: "Selected", count: relevantApps.filter((a) => a.status === "Selected").length },
    ];

    let scoreSum = 0;
    let scoreCount = 0;
    const missingMap = new Map<string, number>();

    for (const app of relevantApps) {
      const stu = students.find((s) => s.id === app.studentId);
      const job = companyInternships.find((i) => i.id === app.internshipId);
      if (!stu || !job) continue;
      const m = computeMatch(
        stu,
        job,
        [app],
        matchingSettings,
        internships,
        [],
        skillSynonyms
      );
      scoreSum += m.matchScore;
      scoreCount += 1;
      for (const sk of m.missingSkills) {
        missingMap.set(sk, (missingMap.get(sk) ?? 0) + 1);
      }
    }

    const avgMatch = scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 0;
    const commonMissingSkills = Array.from(missingMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([skill, count]) => ({ skill, count }));

    return {
      totalApplicants: relevantApps.length,
      funnel,
      avgMatch,
      commonMissingSkills,
    };
  }, [
    analyticsJobId,
    companyApplications,
    students,
    companyInternships,
    internships,
    matchingSettings,
    skillSynonyms,
  ]);

  const activeInternshipsCount = companyInternships.filter((i) => {
    const count = applications.filter((a) => a.internshipId === i.id).length;
    return !isEffectivelyClosed(i, count);
  }).length;
  const shortlistedTotal = companyApplications.filter((a) => a.status === "Shortlisted").length;
  const interviewsTotal = companyApplications.filter(
    (a) => a.status === "Interview scheduled"
  ).length;

  const companyProfileCompletion = useMemo(() => {
    if (!activeCompany) return 0;
    const fields = [
      activeCompany.name,
      activeCompany.industry,
      activeCompany.location,
      activeCompany.website,
      activeCompany.contactName,
      activeCompany.email,
      activeCompany.description,
    ];
    const filled = fields.filter((v) => Boolean(v && v.trim())).length;
    return Math.round((filled / fields.length) * 100);
  }, [activeCompany]);

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleAppId) return;
    onUpdateApplicationStatus(scheduleAppId, "Interview scheduled", {
      date: intDate,
      time: intTime,
      mode: intMode,
      meetingLinkOrLocation: intLink.trim(),
      notes: intNotes.trim(),
    });
    setScheduleAppId(null);
  };

  const handlePublishInternship = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || activeCompany.status !== "Active" || !title.trim() || requiredSkills.length === 0) {
      return;
    }

    onCreateInternship({
      companyId: activeCompany.id,
      companyName: activeCompany.name,
      companyInitials: activeCompany.initials,
      title: title.trim(),
      domain,
      duration: duration.trim() || "3 months",
      location,
      stipend: stipend.trim() || "Paid",
      minCgpa: Math.min(4, Math.max(0, Number(minCgpa) || 0)),
      minSkillLevel,
      requiredSkills,
      preferredSkills,
      mustHaveSkills,
      maxApplicants: Math.max(1, Number(maxApplicants) || 30),
      deadline: deadline || undefined,
      description:
        description.trim() ||
        `Join ${activeCompany.name} as a ${title.trim()} and work on production projects with mentor guidance.`,
    });

    setTitle("");
    setDescription("");
    setPreferredSkills([]);
    setMustHaveSkills([]);
    // Req 4.6: Redirect Company to its Dashboard to see the new listing
    onChangeTab("dashboard");
  };

  const handleSaveCompanyProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany) return;
    const initials =
      compName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("") || activeCompany.initials;
    onUpdateCompany({
      ...activeCompany,
      name: compName.trim() || activeCompany.name,
      initials,
      industry: compIndustry.trim() || activeCompany.industry,
      contactName: compContact.trim(),
      email: compEmail.trim(),
      website: compWebsite.trim() || activeCompany.website,
      location: compLocation.trim() || activeCompany.location,
      phone: compPhone.trim(),
      description: compDesc.trim(),
    });
    setCompSaved(true);
    setTimeout(() => setCompSaved(false), 2500);
  };

  const inspectedItem = rankedApplicants.find((r) => r.app.id === inspectAppId) ?? null;

  const modals = (
    <>
      {inspectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-display font-semibold text-slate-100">
                  {inspectedItem.student.name}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {inspectedItem.student.university} · {inspectedItem.student.department} · CGPA{" "}
                  <span className="font-mono tabular-nums text-slate-200">
                    {inspectedItem.student.cgpa.toFixed(2)}
                  </span>
                </p>
              </div>
              <span className="text-sm font-mono font-semibold text-indigo-400 tabular-nums">
                {inspectedItem.match.matchScore}% match
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="text-slate-400 mb-1">Matched vs missing skills</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {inspectedItem.match.matchedSkills.map((s) => (
                    <span key={s} className="text-emerald-400 font-medium">
                      ✓ {s} ({inspectedItem.student.skillLevels?.[s] ?? "Intermediate"})
                    </span>
                  ))}
                  {inspectedItem.match.missingSkills.map((s) => (
                    <span key={s} className="text-amber-300 font-medium">
                      + {s} (missing)
                    </span>
                  ))}
                </div>
              </div>

              {inspectedItem.student.projects.length > 0 && (
                <div>
                  <div className="text-slate-400 mb-1">Projects</div>
                  <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                    {inspectedItem.student.projects.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}

              {inspectedItem.student.certifications.length > 0 && (
                <div>
                  <div className="text-slate-400 mb-1">Certifications</div>
                  <div className="text-slate-300">
                    {inspectedItem.student.certifications.join(" · ")}
                  </div>
                </div>
              )}

              {inspectedItem.app.coverNote && (
                <div>
                  <div className="text-slate-400 mb-1">Cover Note</div>
                  <p className="text-slate-300 leading-relaxed">
                    {inspectedItem.app.coverNote}
                  </p>
                </div>
              )}

              {inspectedItem.student.resumeFileName && (
                <div className="text-slate-300 bg-slate-950/70 border border-slate-800 p-2.5 rounded-xl flex items-center justify-between">
                  <span>
                    Resume on file:{" "}
                    <span className="font-medium text-slate-100">
                      {inspectedItem.student.resumeFileName}
                    </span>
                  </span>
                  {inspectedItem.student.cvScore && (
                    <span className="font-mono tabular-nums font-semibold text-indigo-400">
                      CV {inspectedItem.student.cvScore}/100
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  const item = inspectedItem;
                  setInspectAppId(null);
                  setMessageTarget({
                    studentId: item.student.id,
                    studentName: item.student.name,
                    companyId: item.internship.companyId,
                    jobTitle: item.internship.title,
                  });
                  setMsgSubject(`Regarding ${item.internship.title}`);
                }}
                className="text-xs font-semibold text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" /> Message applicant
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInspectAppId(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 rounded-xl hover:bg-slate-800 cursor-pointer"
                >
                  Close
                </button>
                {inspectedItem.app.status !== "Selected" &&
                  inspectedItem.app.status !== "Rejected" &&
                  inspectedItem.app.status !== "Withdrawn" && (
                    <button
                      type="button"
                      onClick={() => {
                        const id = inspectedItem.app.id;
                        setInspectAppId(null);
                        setRejectAppId(id);
                      }}
                      className="px-3 py-2 text-xs font-semibold text-red-300 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 rounded-xl cursor-pointer"
                    >
                      Reject
                    </button>
                  )}
                {NEXT_STAGE_MAP[inspectedItem.app.status] && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = NEXT_STAGE_MAP[inspectedItem.app.status] as ApplicationStatus;
                      setInspectAppId(null);
                      if (next === "Interview scheduled") {
                        setScheduleAppId(inspectedItem.app.id);
                      } else {
                        onUpdateApplicationStatus(inspectedItem.app.id, next);
                      }
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
                  >
                    Move to {NEXT_STAGE_MAP[inspectedItem.app.status]}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {scheduleAppId && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="interview-modal-title"
        >
          <form
            onSubmit={handleScheduleSubmit}
            className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div>
              <h2
                id="interview-modal-title"
                className="text-lg font-display font-semibold text-slate-100"
              >
                Schedule Interview
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Sending this invite updates the applicant&apos;s tracker and inbox.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="int-date" className="block text-xs font-medium text-slate-300 mb-1">
                  Date
                </label>
                <input
                  id="int-date"
                  type="date"
                  required
                  value={intDate}
                  onChange={(e) => setIntDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label htmlFor="int-time" className="block text-xs font-medium text-slate-300 mb-1">
                  Time
                </label>
                <input
                  id="int-time"
                  type="text"
                  required
                  value={intTime}
                  onChange={(e) => setIntTime(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="int-mode" className="block text-xs font-medium text-slate-300 mb-1">
                Mode
              </label>
              <select
                id="int-mode"
                value={intMode}
                onChange={(e) => setIntMode(e.target.value as "Video Call" | "On-site")}
                className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Video Call">Online (Video Call)</option>
                <option value="On-site">On-site</option>
              </select>
            </div>

            <div>
              <label htmlFor="int-link" className="block text-xs font-medium text-slate-300 mb-1">
                Meeting Link or Office Location
              </label>
              <input
                id="int-link"
                type="text"
                required
                value={intLink}
                onChange={(e) => setIntLink(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="int-notes" className="block text-xs font-medium text-slate-300 mb-1">
                Notes for Candidate
              </label>
              <textarea
                id="int-notes"
                rows={2}
                value={intNotes}
                onChange={(e) => setIntNotes(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScheduleAppId(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 rounded-xl hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Confirm &amp; Send Invite
              </button>
            </div>
          </form>
        </div>
      )}

      {rejectAppId && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onRejectApplicant(rejectAppId, rejectFeedback.trim() || undefined);
              setRejectAppId(null);
              setRejectFeedback("");
            }}
            className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-display font-semibold text-slate-100">
                Reject Applicant
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Add optional constructive feedback so the student can view it in their tracker.
              </p>
            </div>

            <div>
              <label
                htmlFor="reject-feedback"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Feedback (optional)
              </label>
              <textarea
                id="reject-feedback"
                rows={3}
                value={rejectFeedback}
                onChange={(e) => setRejectFeedback(e.target.value)}
                placeholder="e.g. Strong Python foundation; consider adding a TensorFlow project before next cycle."
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectAppId(null)}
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

      {messageTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!msgSubject.trim() || !msgBody.trim()) return;
              onSendRecruiterMessage(
                messageTarget.studentId,
                messageTarget.companyId,
                msgSubject.trim(),
                msgBody.trim()
              );
              setMessageTarget(null);
              setMsgSubject("");
              setMsgBody("");
            }}
            className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-display font-semibold text-slate-100">
                Message {messageTarget.studentName}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Regarding application for {messageTarget.jobTitle}
              </p>
            </div>
            <div>
              <label htmlFor="rec-msg-subj" className="block text-xs font-medium text-slate-300 mb-1">
                Subject
              </label>
              <input
                id="rec-msg-subj"
                required
                value={msgSubject}
                onChange={(e) => setMsgSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="rec-msg-body" className="block text-xs font-medium text-slate-300 mb-1">
                Message
              </label>
              <textarea
                id="rec-msg-body"
                rows={4}
                required
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Write a message to this applicant..."
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMessageTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Send Message
              </button>
            </div>
          </form>
        </div>
      )}

      {editingJob && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onEditInternship(editingJob);
              setEditingJob(null);
            }}
            className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-display font-semibold text-slate-100">
                Edit Internship
              </h2>
              <button
                type="button"
                onClick={() => setEditingJob(null)}
                className="text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Title</label>
                <input
                  required
                  value={editingJob.title}
                  onChange={(e) => setEditingJob({ ...editingJob, title: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Location</label>
                <select
                  value={editingJob.location}
                  onChange={(e) => setEditingJob({ ...editingJob, location: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="On-site">On-site</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Duration</label>
                <input
                  value={editingJob.duration}
                  onChange={(e) => setEditingJob({ ...editingJob, duration: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Stipend</label>
                <input
                  value={editingJob.stipend}
                  onChange={(e) => setEditingJob({ ...editingJob, stipend: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Deadline</label>
                <input
                  type="date"
                  value={editingJob.deadline ?? ""}
                  onChange={(e) => setEditingJob({ ...editingJob, deadline: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Max Applicants
                </label>
                <input
                  type="number"
                  min={1}
                  value={editingJob.maxApplicants ?? 30}
                  onChange={(e) =>
                    setEditingJob({
                      ...editingJob,
                      maxApplicants: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Required Skills (comma-separated)
              </label>
              <input
                value={editingJob.requiredSkills.join(", ")}
                onChange={(e) =>
                  setEditingJob({
                    ...editingJob,
                    requiredSkills: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
              <textarea
                rows={3}
                value={editingJob.description}
                onChange={(e) => setEditingJob({ ...editingJob, description: e.target.value })}
                className="w-full px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingJob(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );

  if (activeTab === "dashboard") {
    const maxFunnel = Math.max(1, ...analyticsData.funnel.map((f) => f.count));
    return (
      <>
        <div className="space-y-6">
          {activeCompany && activeCompany.status !== "Active" && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-3">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                <strong>Waiting for approval:</strong> {activeCompany.name} currently has status{" "}
                <strong>{activeCompany.status}</strong>.{" "}
                {activeCompany.rejectionReason
                  ? `Admin note: "${activeCompany.rejectionReason}". `
                  : ""}
                Only Admin-verified companies can post new internships.
              </span>
            </div>
          )}

          {/* Welcome Banner */}
          <section className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-blue-900 border border-indigo-500/20 text-white rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-display font-bold">
                Welcome Back, {activeCompany?.name ?? "Partner"}!
              </h2>
              <p className="text-sm text-indigo-100 mt-1">
                Manage your internships, review top-matched applicants, and track hiring analytics.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenCompanyRegister}
                className="px-4 py-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                Register Company
              </button>
              <button
                type="button"
                onClick={() => onChangeTab("post-new")}
                className="px-4 py-2.5 text-xs font-semibold bg-white text-indigo-700 hover:bg-indigo-50 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Post New Internship
              </button>
            </div>
          </section>

          {/* 4-Column Stat Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onChangeTab("internships")}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-violet-500/15 text-violet-300 border border-violet-500/20 flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Active Internships</p>
                <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                  {activeInternshipsCount}
                </h3>
                <small className="text-xs text-slate-500">Currently open</small>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab("applicants")}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-500/20 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Total Applicants</p>
                <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                  {companyApplications.length}
                </h3>
                <small className="text-xs text-slate-500">For this company</small>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab("pipeline")}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Shortlisted</p>
                <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                  {shortlistedTotal}
                </h3>
                <small className="text-xs text-slate-500">Ready for interview</small>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab("pipeline")}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/20 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Interviews Scheduled</p>
                <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                  {interviewsTotal}
                </h3>
                <small className="text-xs text-slate-500">Upcoming sessions</small>
              </div>
            </button>
          </section>

          {/* Company Hiring Analytics (Sec 12.1 - 12.2) */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-400" />
                <div>
                  <h5 className="text-base font-display font-semibold text-slate-100">
                    Hiring Analytics &amp; Funnel
                  </h5>
                  <p className="text-xs text-slate-400">
                    Stage conversion, average applicant match score, and common missing skills
                  </p>
                </div>
              </div>
              <select
                value={analyticsJobId}
                onChange={(e) => setAnalyticsJobId(e.target.value)}
                aria-label="Select internship for analytics"
                className="px-3 py-1.5 text-xs font-medium border border-slate-700 rounded-xl bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All company internships</option>
                {companyInternships.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-3">
                {analyticsData.funnel.map((row) => {
                  const pct = Math.round((row.count / maxFunnel) * 100);
                  return (
                    <div key={row.stage} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-300">{row.stage}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-100">
                          {row.count}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-5 space-y-4 bg-slate-950/60 border border-slate-800 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Average Applicant Match</span>
                  <strong className="text-xl font-display font-bold font-mono tabular-nums text-indigo-400">
                    {analyticsData.avgMatch}%
                  </strong>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-200 mb-2">
                    Most Common Missing Skills
                  </div>
                  {analyticsData.commonMissingSkills.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No missing skill gaps recorded across current applicants.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {analyticsData.commonMissingSkills.map((item) => (
                        <span
                          key={item.skill}
                          className="px-2.5 py-1 text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded-lg"
                        >
                          {item.skill} ({item.count})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 2-Column Content Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h5 className="text-base font-display font-semibold text-slate-100">
                  Company Profile
                </h5>
                <button
                  type="button"
                  onClick={() => onChangeTab("company-profile")}
                  className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                >
                  Edit Profile
                </button>
              </div>

              <div>
                <label
                  htmlFor="active-company-select"
                  className="block text-[11px] font-medium text-slate-400 mb-1"
                >
                  Viewing company account
                </label>
                <select
                  id="active-company-select"
                  value={activeCompany?.id ?? ""}
                  onChange={(e) => onSelectCompany(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium bg-slate-950 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.status})
                    </option>
                  ))}
                </select>
              </div>

              {activeCompany && (
                <>
                  <div className="divide-y divide-slate-800 text-xs">
                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-400">Industry</span>
                      <strong className="font-semibold text-slate-100">
                        {activeCompany.industry}
                      </strong>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-400">Email</span>
                      <strong className="font-semibold text-slate-100 truncate">
                        {activeCompany.email || "talent@partner.org"}
                      </strong>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-400">Verification</span>
                      <strong
                        className={`font-semibold ${
                          activeCompany.status === "Active"
                            ? "text-emerald-400"
                            : activeCompany.status === "Pending"
                            ? "text-amber-300"
                            : "text-red-400"
                        }`}
                      >
                        {activeCompany.status}
                      </strong>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Profile Completion</span>
                      <strong className="font-mono tabular-nums text-indigo-400">
                        {companyProfileCompletion}%
                      </strong>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full"
                        style={{ width: `${companyProfileCompletion}%` }}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h5 className="text-base font-display font-semibold text-slate-100">
                    Top Applicants
                  </h5>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Ranked by skills, interest, and CGPA match
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeTab("applicants")}
                  className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>

              {rankedApplicants.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No applicants received for {activeCompany?.name} yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {rankedApplicants.slice(0, 4).map(({ app, student, internship, match }, idx) => {
                    const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
                    return (
                      <div
                        key={app.id}
                        className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full font-display font-semibold text-xs flex items-center justify-center shrink-0 ${tone}`}
                          >
                            {student.initials}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setInspectAppId(app.id)}
                              className="text-sm font-display font-semibold text-slate-100 hover:text-indigo-400 truncate block text-left cursor-pointer"
                            >
                              {student.name}
                            </button>
                            <p className="text-xs text-slate-400 truncate">
                              {internship.title} · {student.department} · CGPA{" "}
                              {student.cgpa.toFixed(2)}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs font-mono tabular-nums font-semibold text-indigo-400">
                            {match.matchScore}% match
                          </div>
                          <div className="text-[11px] font-medium text-slate-400">
                            {app.status}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Company Listings Table */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h5 className="text-base font-display font-semibold text-slate-100">
                {activeCompany?.name} Internship Listings
              </h5>
              <button
                type="button"
                onClick={() => onChangeTab("internships")}
                className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
              >
                Manage All
              </button>
            </div>

            {companyInternships.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No internships posted for {activeCompany?.name} yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                      <th className="py-2.5 pr-4">Position</th>
                      <th className="py-2.5 px-4 text-right">Applicants</th>
                      <th className="py-2.5 px-4">Deadline</th>
                      <th className="py-2.5 px-4 text-right">Min CGPA</th>
                      <th className="py-2.5 pl-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {companyInternships.map((job) => {
                      const count = applications.filter((a) => a.internshipId === job.id).length;
                      const closed = isEffectivelyClosed(job, count);
                      return (
                        <tr key={job.id} className="hover:bg-slate-800/40">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-slate-100">{job.title}</div>
                            <div className="text-xs text-slate-400">
                              {job.location} · {job.duration}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-100">
                            {count}
                            {job.maxApplicants ? `/${job.maxApplicants}` : ""}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-400">
                            {job.deadline || "—"}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-300">
                            {job.minCgpa.toFixed(1)}
                          </td>
                          <td className="py-3 pl-4 text-right">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                !closed
                                  ? "text-emerald-300 bg-emerald-500/15 border border-emerald-500/30"
                                  : "text-slate-300 bg-slate-800 border border-slate-700"
                              }`}
                            >
                              {closed ? "Closed" : "Active"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
        {modals}
      </>
    );
  }

  if (activeTab === "company-profile" && activeCompany) {
    return (
      <form
        onSubmit={handleSaveCompanyProfile}
        className="max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-display font-semibold text-slate-100">
              Company Profile Settings
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Keep your company details updated for prospective student applicants.
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-semibold ${
              activeCompany.status === "Active"
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                : activeCompany.status === "Pending"
                ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                : "bg-red-500/15 text-red-300 border border-red-500/30"
            }`}
          >
            Status: {activeCompany.status}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="comp-name" className="block text-xs font-medium text-slate-300 mb-1">
              Company Name
            </label>
            <input
              id="comp-name"
              required
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="comp-ind" className="block text-xs font-medium text-slate-300 mb-1">
              Industry
            </label>
            <input
              id="comp-ind"
              required
              value={compIndustry}
              onChange={(e) => setCompIndustry(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="comp-contact" className="block text-xs font-medium text-slate-300 mb-1">
              Contact Person
            </label>
            <input
              id="comp-contact"
              value={compContact}
              onChange={(e) => setCompContact(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="comp-email" className="block text-xs font-medium text-slate-300 mb-1">
              Work Email
            </label>
            <input
              id="comp-email"
              type="email"
              value={compEmail}
              onChange={(e) => setCompEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="comp-web" className="block text-xs font-medium text-slate-300 mb-1">
              Website
            </label>
            <input
              id="comp-web"
              value={compWebsite}
              onChange={(e) => setCompWebsite(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="comp-loc" className="block text-xs font-medium text-slate-300 mb-1">
              Location
            </label>
            <input
              id="comp-loc"
              value={compLocation}
              onChange={(e) => setCompLocation(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="comp-phone" className="block text-xs font-medium text-slate-300 mb-1">
              Phone Number
            </label>
            <input
              id="comp-phone"
              value={compPhone}
              onChange={(e) => setCompPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="comp-desc" className="block text-xs font-medium text-slate-300 mb-1">
            About the Company
          </label>
          <textarea
            id="comp-desc"
            rows={3}
            value={compDesc}
            onChange={(e) => setCompDesc(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          {compSaved ? (
            <span className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" /> Company profile saved
            </span>
          ) : (
            <span className="text-xs text-slate-400">
              Profile completion: {companyProfileCompletion}%
            </span>
          )}
          <button
            type="submit"
            className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
          >
            Save Company Profile
          </button>
        </div>
      </form>
    );
  }

  if (activeTab === "post-new") {
    const cannotPost = !activeCompany || activeCompany.status !== "Active";

    return (
      <form
        onSubmit={handlePublishInternship}
        className="max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5"
      >
        <div className="border-b border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-display font-semibold text-slate-100">
              Post New Internship
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Posting as <strong className="text-slate-200">{activeCompany?.name}</strong>. Define
              required, preferred, and eligibility criteria.
            </p>
          </div>
          <select
            value={activeCompany?.id ?? ""}
            onChange={(e) => onSelectCompany(e.target.value)}
            aria-label="Posting company"
            className="px-3 py-1.5 text-xs font-medium border border-slate-700 rounded-xl bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.status})
              </option>
            ))}
          </select>
        </div>

        {cannotPost && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Waiting for approval:</strong> Only Admin-verified (Active) companies can
              post internships. Switch to Admin to approve {activeCompany?.name}.
            </span>
          </div>
        )}

        <datalist id="recruiter-skill-list">
          {standardSkills.map((sk) => (
            <option key={sk} value={sk} />
          ))}
        </datalist>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="post-title" className="block text-xs font-medium text-slate-300 mb-1">
              Title *
            </label>
            <input
              id="post-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Frontend React Intern"
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="post-domain" className="block text-xs font-medium text-slate-300 mb-1">
              Category *
            </label>
            <select
              id="post-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-700 rounded-xl bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Artificial Intelligence">Artificial Intelligence</option>
              <option value="Web Development">Web Development</option>
              <option value="Data Science">Data Science</option>
              <option value="Software Engineering">Software Engineering</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="post-location"
              className="block text-xs font-medium text-slate-300 mb-1"
            >
              Location *
            </label>
            <select
              id="post-location"
              value={location}
              onChange={(e) =>
                setLocation(e.target.value as "On-site" | "Remote" | "Hybrid")
              }
              className="w-full px-3 py-2 text-sm border border-slate-700 rounded-xl bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="On-site">On-site</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="post-duration"
              className="block text-xs font-medium text-slate-300 mb-1"
            >
              Duration *
            </label>
            <input
              id="post-duration"
              type="text"
              required
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="3 months"
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="post-stipend" className="block text-xs font-medium text-slate-300 mb-1">
              Stipend *
            </label>
            <input
              id="post-stipend"
              type="text"
              required
              value={stipend}
              onChange={(e) => setStipend(e.target.value)}
              placeholder="$350 / month or Unpaid"
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label
              htmlFor="post-deadline"
              className="block text-xs font-medium text-slate-300 mb-1"
            >
              Application Deadline *
            </label>
            <input
              id="post-deadline"
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="post-level" className="block text-xs font-medium text-slate-300 mb-1">
              Minimum Skill Level
            </label>
            <select
              id="post-level"
              value={minSkillLevel}
              onChange={(e) => setMinSkillLevel(e.target.value as SkillLevel)}
              className="w-full px-3 py-2 text-sm border border-slate-700 rounded-xl bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="post-cgpa" className="block text-xs font-medium text-slate-300 mb-1">
                Min CGPA (optional)
              </label>
              <input
                id="post-cgpa"
                type="number"
                step="0.05"
                min="0"
                max="4"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="post-max" className="block text-xs font-medium text-slate-300 mb-1">
                Max Applicants
              </label>
              <input
                id="post-max"
                type="number"
                min="1"
                value={maxApplicants}
                onChange={(e) => setMaxApplicants(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Required Skills */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-300">Required Skills (full weight) *</div>
          <div className="flex flex-wrap gap-2">
            {requiredSkills.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => setRequiredSkills(requiredSkills.filter((s) => s !== skill))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 rounded-lg cursor-pointer"
              >
                <span>{skill}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              list="recruiter-skill-list"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              placeholder="Add required skill..."
              className="flex-1 px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={() => {
                const val = skillInput.trim();
                if (val && !requiredSkills.some((s) => s.toLowerCase() === val.toLowerCase())) {
                  setRequiredSkills([...requiredSkills, val]);
                  setSkillInput("");
                }
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 rounded-xl hover:bg-slate-800 cursor-pointer"
            >
              Add
            </button>
          </div>
        </div>

        {/* Preferred Skills & Must-Have Filter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300">
              Preferred Skills (half weight)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {preferredSkills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => setPreferredSkills(preferredSkills.filter((s) => s !== skill))}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-slate-800 text-slate-200 border border-slate-700 rounded-lg cursor-pointer"
                >
                  <span>{skill}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                list="recruiter-skill-list"
                value={prefInput}
                onChange={(e) => setPrefInput(e.target.value)}
                placeholder="Optional bonus skill..."
                className="flex-1 px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => {
                  const val = prefInput.trim();
                  if (val && !preferredSkills.includes(val)) {
                    setPreferredSkills([...preferredSkills, val]);
                    setPrefInput("");
                  }
                }}
                className="px-3 py-1.5 text-xs text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300">
              Must-Have Filter (hard eligibility)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {mustHaveSkills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => setMustHaveSkills(mustHaveSkills.filter((s) => s !== skill))}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-red-500/15 text-red-300 border border-red-500/30 rounded-lg cursor-pointer"
                >
                  <span>{skill}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                list="recruiter-skill-list"
                value={mustInput}
                onChange={(e) => setMustInput(e.target.value)}
                placeholder="Optional strict skill filter..."
                className="flex-1 px-3 py-1.5 text-xs bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => {
                  const val = mustInput.trim();
                  if (val && !mustHaveSkills.includes(val)) {
                    setMustHaveSkills([...mustHaveSkills, val]);
                    setMustInput("");
                  }
                }}
                className="px-3 py-1.5 text-xs text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="post-desc" className="block text-xs font-medium text-slate-300 mb-1">
            Role Description *
          </label>
          <textarea
            id="post-desc"
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe day-to-day responsibilities and learning outcomes..."
            className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center justify-end pt-2 border-t border-slate-800">
          <button
            type="submit"
            disabled={cannotPost}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl cursor-pointer"
          >
            Post Internship
          </button>
        </div>
      </form>
    );
  }

  if (activeTab === "internships") {
    return (
      <>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h1 className="text-xl font-display font-semibold text-slate-100">
                {activeCompany?.name} Internships
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Edit, close, or delete listings. Listings with existing applicants close instead
                of deleting.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeTab("post-new")}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
            >
              Post New Internship
            </button>
          </div>

          {deleteNotice && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              {deleteNotice}
            </div>
          )}

          {companyInternships.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              No internships posted by {activeCompany?.name} yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                    <th className="py-2.5 pr-4">Role &amp; Deadline</th>
                    <th className="py-2.5 px-4">Required Skills</th>
                    <th className="py-2.5 px-4 text-right">Min CGPA</th>
                    <th className="py-2.5 px-4 text-right">Applicants</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm">
                  {companyInternships.map((job) => {
                    const count = applications.filter((a) => a.internshipId === job.id).length;
                    const closed = isEffectivelyClosed(job, count);
                    return (
                      <tr key={job.id} className="hover:bg-slate-800/40">
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-slate-100">{job.title}</div>
                          <div className="text-xs text-slate-400">
                            {job.location} · {job.duration} · Due {job.deadline || "Open"}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-400">
                          {job.requiredSkills.join(" · ")}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                          {job.minCgpa.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100 font-semibold">
                          {count}
                          {job.maxApplicants ? `/${job.maxApplicants}` : ""}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          <span className={!closed ? "text-emerald-400" : "text-slate-400"}>
                            {closed ? "Closed" : "Open"}
                          </span>
                        </td>
                        <td className="py-3 pl-4 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedInternshipId(job.id);
                              onChangeTab("applicants");
                            }}
                            className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                          >
                            Applicants
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingJob(job)}
                            className="text-xs text-slate-400 hover:text-indigo-400 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleInternshipStatus(job.id)}
                            className="text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
                          >
                            {job.status === "Open" ? "Close" : "Reopen"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (count > 0) {
                                setDeleteNotice(
                                  `"${job.title}" already has ${count} application(s), so it was closed instead of erased.`
                                );
                                setTimeout(() => setDeleteNotice(null), 5000);
                              }
                              onDeleteCompanyInternship(job.id);
                            }}
                            className="text-xs text-red-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {modals}
      </>
    );
  }

  if (activeTab === "pipeline") {
    const stages: ApplicationStatus[] = [
      "Applied",
      "Under review",
      "Shortlisted",
      "Interview scheduled",
      "Selected",
    ];
    return (
      <>
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-display font-semibold text-slate-100">
                Hiring Pipeline
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Sequential stage progression with one-click advance or rejection.
              </p>
            </div>
            <select
              value={selectedInternshipId}
              onChange={(e) => setSelectedInternshipId(e.target.value)}
              aria-label="Filter pipeline by internship"
              className="px-3 py-2 text-xs font-medium border border-slate-700 rounded-xl bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All internships ({companyApplications.length})</option>
              {companyInternships.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-start">
            {stages.map((stage) => {
              const stageItems = rankedApplicants.filter((item) => item.app.status === stage);
              return (
                <div
                  key={stage}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <h2 className="text-xs font-display font-semibold text-slate-100">
                      {stage}
                    </h2>
                    <span className="text-xs font-mono tabular-nums font-semibold text-slate-400">
                      {stageItems.length}
                    </span>
                  </div>

                  {stageItems.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">No candidates</p>
                  ) : (
                    <div className="divide-y divide-slate-800">
                      {stageItems.map(({ app, student, internship, match }) => {
                        const nextStage = NEXT_STAGE_MAP[stage];
                        return (
                          <div key={app.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-semibold text-slate-100">
                                  {student.name}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {internship.title} · {student.cgpa.toFixed(2)}
                                </div>
                              </div>
                              <span className="text-xs font-mono font-semibold tabular-nums text-indigo-400">
                                {match.matchScore}%
                              </span>
                            </div>
                            {app.interview && (
                              <div className="text-[11px] text-slate-400">
                                {app.interview.date} · {app.interview.time}
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              {nextStage && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (nextStage === "Interview scheduled") {
                                      setScheduleAppId(app.id);
                                    } else {
                                      onUpdateApplicationStatus(app.id, nextStage);
                                    }
                                  }}
                                  className="text-[11px] font-semibold text-indigo-400 hover:underline cursor-pointer"
                                >
                                  Move to {nextStage}
                                </button>
                              )}
                              {stage !== "Selected" && (
                                <button
                                  type="button"
                                  onClick={() => setRejectAppId(app.id)}
                                  className="text-[11px] font-medium text-red-400 hover:underline cursor-pointer"
                                >
                                  Reject
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        {modals}
      </>
    );
  }

  // activeTab === "applicants"
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        <aside className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold text-slate-100">Internships</h2>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSelectedInternshipId("all")}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                selectedInternshipId === "all"
                  ? "bg-indigo-500/15 text-indigo-300 font-semibold border border-indigo-500/30"
                  : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
              }`}
            >
              <span>All internships</span>
              <span className="font-mono tabular-nums">{companyApplications.length}</span>
            </button>

            {companyInternships.map((job) => {
              const count = applications.filter((a) => a.internshipId === job.id).length;
              const active = selectedInternshipId === job.id;
              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setSelectedInternshipId(job.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? "bg-indigo-500/15 text-indigo-300 font-semibold border border-indigo-500/30"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                  }`}
                >
                  <span className="truncate">{job.title}</span>
                  <span className="font-mono tabular-nums shrink-0">{count}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="md:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h1 className="text-lg font-display font-semibold text-slate-100">
                Applicants, best match first
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Advance candidates sequentially or reject with optional feedback
              </p>
            </div>
            <select
              aria-label="Filter applicants by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-700 rounded-xl bg-slate-950 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="All">All statuses</option>
              <option value="Applied">Applied</option>
              <option value="Under review">Under review</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Interview scheduled">Interview scheduled</option>
              <option value="Selected">Selected</option>
              <option value="Rejected">Rejected</option>
              <option value="Withdrawn">Withdrawn</option>
            </select>
          </div>

          {rankedApplicants.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              No applicants match the current filter.
            </p>
          ) : (
            <div className="divide-y divide-slate-800">
              {rankedApplicants.map(({ app, student, internship, match }, idx) => {
                const nextStage = NEXT_STAGE_MAP[app.status];
                const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
                const canReject =
                  app.status !== "Selected" &&
                  app.status !== "Rejected" &&
                  app.status !== "Withdrawn";

                return (
                  <div
                    key={app.id}
                    className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full font-display font-semibold text-xs flex items-center justify-center shrink-0 ${tone}`}
                      >
                        {student.initials}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <button
                          type="button"
                          onClick={() => setInspectAppId(app.id)}
                          className="text-sm font-display font-semibold text-slate-100 hover:text-indigo-400 text-left cursor-pointer"
                        >
                          {student.name}
                        </button>
                        <div className="text-xs text-slate-400">
                          {internship.title} · CGPA{" "}
                          <span className="font-mono tabular-nums">
                            {student.cgpa.toFixed(2)}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300">
                          <span className="font-mono font-semibold tabular-nums text-indigo-400">
                            {match.matchScore}% match
                          </span>{" "}
                          · Status: <span className="font-semibold text-slate-100">{app.status}</span>
                        </div>
                        <div className="flex items-center gap-3 pt-0.5">
                          <button
                            type="button"
                            onClick={() => setInspectAppId(app.id)}
                            className="text-xs font-medium text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <FileText className="w-3 h-3" />
                            Inspect CV
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMessageTarget({
                                studentId: student.id,
                                studentName: student.name,
                                companyId: internship.companyId,
                                jobTitle: internship.title,
                              });
                              setMsgSubject(`Regarding ${internship.title}`);
                            }}
                            className="text-xs font-medium text-slate-400 hover:text-indigo-400 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Mail className="w-3 h-3" />
                            Message
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {nextStage && (
                        <button
                          type="button"
                          onClick={() => {
                            if (nextStage === "Interview scheduled") {
                              setScheduleAppId(app.id);
                            } else {
                              onUpdateApplicationStatus(app.id, nextStage);
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 hover:bg-indigo-500/25 rounded-xl whitespace-nowrap cursor-pointer"
                        >
                          Move to {nextStage}
                        </button>
                      )}
                      {canReject && (
                        <button
                          type="button"
                          onClick={() => setRejectAppId(app.id)}
                          className="p-1.5 text-red-400 hover:bg-red-500/15 border border-red-500/30 rounded-xl cursor-pointer"
                          aria-label={`Reject ${student.name}`}
                          title="Reject applicant"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <aside className="md:col-span-3 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-display font-semibold text-slate-100">Pipeline Summary</h2>
            <div className="space-y-3 text-sm">
              {(Object.keys(pipelineCounts) as Array<keyof typeof pipelineCounts>).map((stage) => (
                <div key={stage} className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">{stage}</span>
                  <span className="text-xs font-mono font-semibold tabular-nums text-slate-100">
                    {pipelineCounts[stage]}
                  </span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => onChangeTab("post-new")}
                className="w-full py-2 px-3 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-colors cursor-pointer"
              >
                Post new internship
              </button>
            </div>
          </div>
        </aside>
      </div>
      {modals}
    </>
  );
};
