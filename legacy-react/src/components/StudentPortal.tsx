import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Bookmark,
  Brain,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  ExternalLink,
  EyeOff,
  Flag,
  History,
  Mail,
  MapPin,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type {
  AiRecommendationInsights,
  Application,
  CareerGoalBlueprint,
  CompanyProfile,
  Internship,
  LearningPathItem,
  LearningResource,
  MatchingSettings,
  MessageItem,
  StudentProfile,
} from "../types";
import type { StudentTab } from "./Sidebar";
import {
  computeDemandedSkills,
  computeMatch,
  computeProfileStrength,
  computeSkillGapForGoal,
  normalizeSkill,
} from "../utils/matchingEngine";
import { ProfileResumeView } from "./ProfileResumeView";

interface StudentPortalProps {
  activeTab: StudentTab;
  onChangeTab: (tab: StudentTab) => void;
  student: StudentProfile;
  companies: CompanyProfile[];
  internships: Internship[];
  applications: Application[];
  savedInternshipIds: string[];
  learningPath: LearningPathItem[];
  messages: MessageItem[];
  searchQuery: string;
  onChangeSearch: (query: string) => void;
  matchingSettings: MatchingSettings;
  standardSkills: string[];
  skillSynonyms: Record<string, string>;
  careerGoals: CareerGoalBlueprint[];
  learningResources: LearningResource[];
  onVerifyEmail: () => void;
  onToggleEmailNotifications: () => void;
  onUpdateProfile: (
    updated: StudentProfile,
    activityAction: string,
    redirectToRecs?: boolean
  ) => void;
  onRequestCustomSkill: (skillName: string) => void;
  onApplyInternship: (
    internship: Internship,
    coverNote?: string,
    matchScoreAtApply?: number
  ) => void;
  onWithdrawApplication: (applicationId: string) => void;
  onToggleSaveInternship: (internshipId: string) => void;
  onHideInternship: (internshipId: string) => void;
  onCycleLearningStep: (stepId: string) => void;
  onChangeCareerGoal: (goal: string) => void;
  onMarkSkillLearned: (skill: string) => void;
  onMarkMessageRead: (messageId: string) => void;
  onSendMessage: (companyId: string, subject: string, body: string) => void;
  onSubmitReport: (
    targetType: "internship" | "message",
    targetId: string,
    targetTitle: string,
    reason: string,
    details: string
  ) => void;
}

const APPLICATION_STAGES = [
  "Applied",
  "Under review",
  "Shortlisted",
  "Interview scheduled",
  "Selected",
] as const;

const SUGGESTED_KEYWORDS = ["Python", "React", "Machine Learning", "SQL"];

function getDomainIcon(domain: string) {
  const lower = domain.toLowerCase();
  if (lower.includes("data")) return <Database className="w-5 h-5" />;
  if (lower.includes("ai") || lower.includes("intelligence")) {
    return <Brain className="w-5 h-5" />;
  }
  return <Code2 className="w-5 h-5" />;
}

function getDomainIconTone(domain: string) {
  const lower = domain.toLowerCase();
  if (lower.includes("data")) return "bg-emerald-500/15 text-emerald-300 border border-emerald-500/20";
  if (lower.includes("ai") || lower.includes("intelligence")) {
    return "bg-violet-500/15 text-violet-300 border border-violet-500/20";
  }
  return "bg-indigo-500/15 text-indigo-300 border border-indigo-500/20";
}

function isInternshipClosed(internship: Internship, totalAppsForJob: number): boolean {
  if (internship.status === "Closed" || internship.hiddenByAdmin) return true;
  const today = new Date().toISOString().slice(0, 10);
  if (internship.deadline && internship.deadline < today) return true;
  if (internship.maxApplicants && totalAppsForJob >= internship.maxApplicants) return true;
  return false;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({
  activeTab,
  onChangeTab,
  student,
  companies,
  internships,
  applications,
  savedInternshipIds,
  learningPath,
  messages,
  searchQuery,
  onChangeSearch,
  matchingSettings,
  standardSkills,
  skillSynonyms,
  careerGoals,
  learningResources,
  onVerifyEmail,
  onToggleEmailNotifications,
  onUpdateProfile,
  onRequestCustomSkill,
  onApplyInternship,
  onWithdrawApplication,
  onToggleSaveInternship,
  onHideInternship,
  onCycleLearningStep,
  onChangeCareerGoal,
  onMarkSkillLearned,
  onMarkMessageRead,
  onSendMessage,
  onSubmitReport,
}) => {
  const [detailModalInternship, setDetailModalInternship] = useState<Internship | null>(null);
  const [applyModalInternship, setApplyModalInternship] = useState<Internship | null>(null);
  const [applyCoverNote, setApplyCoverNote] = useState("");
  const [applyNotice, setApplyNotice] = useState<string | null>(null);

  const [domainFilter, setDomainFilter] = useState<string>("All");
  const [locationFilter, setLocationFilter] = useState<string>("All");
  const [durationFilter, setDurationFilter] = useState<string>("All");
  const [skillFilter, setSkillFilter] = useState<string>("All");
  const [stipendFilter, setStipendFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"match" | "deadline" | "newest">("match");

  const [selectedGoal, setSelectedGoal] = useState<string>(student.careerGoal);
  const [aiInsights, setAiInsights] = useState<AiRecommendationInsights | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  // Messaging compose state (application-gated)
  const [msgCompanyId, setMsgCompanyId] = useState<string>("");
  const [msgSubject, setMsgSubject] = useState<string>("");
  const [msgBody, setMsgBody] = useState<string>("");
  const [msgFeedback, setMsgFeedback] = useState<string | null>(null);

  // Report modal state
  const [reportTarget, setReportTarget] = useState<{
    type: "internship" | "message";
    id: string;
    title: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState("Misleading stipend or role details");
  const [reportDetails, setReportDetails] = useState("");
  const [reportConfirmation, setReportConfirmation] = useState<string | null>(null);

  const studentApplications = useMemo(
    () => applications.filter((a) => a.studentId === student.id),
    [applications, student.id]
  );

  const activeApplicationsCount = useMemo(
    () =>
      studentApplications.filter(
        (a) => a.status !== "Rejected" && a.status !== "Withdrawn"
      ).length,
    [studentApplications]
  );

  const visibleOpenInternships = useMemo(() => {
    return internships.filter((i) => {
      if (i.hiddenByAdmin) return false;
      const appCount = applications.filter((a) => a.internshipId === i.id).length;
      return !isInternshipClosed(i, appCount);
    });
  }, [internships, applications]);

  const allRankedOpen = useMemo(() => {
    return visibleOpenInternships
      .map((internship) => ({
        internship,
        match: computeMatch(
          student,
          internship,
          studentApplications,
          matchingSettings,
          internships,
          savedInternshipIds,
          skillSynonyms
        ),
      }))
      .sort((a, b) => b.match.matchScore - a.match.matchScore);
  }, [
    visibleOpenInternships,
    student,
    studentApplications,
    matchingSettings,
    internships,
    savedInternshipIds,
    skillSynonyms,
  ]);

  const hiddenSet = useMemo(
    () => new Set(student.hiddenInternshipIds ?? []),
    [student.hiddenInternshipIds]
  );

  const topRecommendationsList = useMemo(() => {
    return allRankedOpen
      .filter(
        ({ internship, match }) =>
          !hiddenSet.has(internship.id) &&
          match.matchScore >= matchingSettings.minMatchThreshold
      )
      .slice(0, 10);
  }, [allRankedOpen, hiddenSet, matchingSettings.minMatchThreshold]);

  const filteredBrowseInternships = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allRankedOpen.filter(({ internship }) => {
      if (domainFilter !== "All" && internship.domain !== domainFilter) return false;
      if (
        locationFilter !== "All" &&
        internship.location.toLowerCase() !== locationFilter.toLowerCase()
      ) {
        return false;
      }
      if (durationFilter !== "All") {
        const months = parseInt(internship.duration, 10) || 3;
        if (durationFilter === "short" && months > 3) return false;
        if (durationFilter === "long" && months < 4) return false;
      }
      if (
        skillFilter !== "All" &&
        !internship.requiredSkills.some(
          (s) => normalizeSkill(s) === normalizeSkill(skillFilter)
        )
      ) {
        return false;
      }
      if (stipendFilter !== "All") {
        const isUnpaid =
          internship.stipend.toLowerCase().includes("unpaid") ||
          internship.stipend.trim() === "$0";
        if (stipendFilter === "Paid" && isUnpaid) return false;
        if (stipendFilter === "Unpaid" && !isUnpaid) return false;
      }
      if (!q) return true;
      return (
        internship.title.toLowerCase().includes(q) ||
        internship.companyName.toLowerCase().includes(q) ||
        internship.domain.toLowerCase().includes(q) ||
        internship.description.toLowerCase().includes(q) ||
        internship.requiredSkills.some((s) => s.toLowerCase().includes(q)) ||
        (internship.preferredSkills ?? []).some((s) => s.toLowerCase().includes(q))
      );
    });

    if (sortBy === "deadline") {
      return [...list].sort((a, b) =>
        (a.internship.deadline ?? "9999-12-31").localeCompare(
          b.internship.deadline ?? "9999-12-31"
        )
      );
    }
    if (sortBy === "newest") {
      return [...list].sort((a, b) =>
        b.internship.postedAt.localeCompare(a.internship.postedAt)
      );
    }
    return list;
  }, [
    allRankedOpen,
    domainFilter,
    locationFilter,
    durationFilter,
    skillFilter,
    stipendFilter,
    searchQuery,
    sortBy,
  ]);

  const profileStrength = useMemo(() => computeProfileStrength(student), [student]);
  const isProfileComplete = Boolean(
    student.name.trim() &&
      student.department.trim() &&
      student.cgpa > 0 &&
      student.skills.length > 0 &&
      student.resumeFileName
  );

  const skillGapSummary = useMemo(
    () =>
      computeSkillGapForGoal(student, selectedGoal || student.careerGoal, careerGoals),
    [student, selectedGoal, careerGoals]
  );

  const demandedSkills = useMemo(
    () => computeDemandedSkills(internships),
    [internships]
  );

  const domains = useMemo(() => {
    const unique = Array.from(new Set(visibleOpenInternships.map((i) => i.domain)));
    return ["All", ...unique];
  }, [visibleOpenInternships]);

  const filterSkillOptions = useMemo(() => {
    const set = new Set<string>();
    for (const job of visibleOpenInternships) {
      for (const sk of job.requiredSkills) set.add(sk);
    }
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [visibleOpenInternships]);

  const studentMessages = useMemo(
    () => messages.filter((m) => m.studentId === student.id),
    [messages, student.id]
  );

  // Companies this student has applied to (application-gated messaging per Req 11.4)
  const messagableCompanies = useMemo(() => {
    const compIds = new Set<string>();
    for (const app of studentApplications) {
      const job = internships.find((i) => i.id === app.internshipId);
      if (job) compIds.add(job.companyId);
    }
    return companies.filter((c) => compIds.has(c.id));
  }, [studentApplications, internships, companies]);

  const pendingCount = studentApplications.filter(
    (a) => a.status === "Applied" || a.status === "Under review"
  ).length;
  const shortlistedCount = studentApplications.filter(
    (a) => a.status === "Shortlisted" || a.status === "Interview scheduled"
  ).length;
  const recommendedCount = topRecommendationsList.length;

  const firstName = student.name.trim().split(/\s+/)[0] || student.name;

  const openApplyFlow = (internship: Internship) => {
    setApplyNotice(null);
    const totalApps = applications.filter((a) => a.internshipId === internship.id).length;
    if (isInternshipClosed(internship, totalApps)) {
      setApplyNotice("Applications closed for this internship.");
      return;
    }
    if (!student.emailVerified) {
      setApplyNotice(
        "Your account is inactive until email verification is confirmed. Click 'Confirm Verification Link' above first."
      );
      return;
    }
    if (!isProfileComplete) {
      setApplyNotice(
        "Complete your profile (Name, Department, CGPA, Skills) and upload your resume before applying."
      );
      return;
    }
    if (activeApplicationsCount >= 10) {
      setApplyNotice(
        "Maximum of 10 active applications reached. Please withdraw an existing application first."
      );
      return;
    }
    const already = studentApplications.some((a) => a.internshipId === internship.id);
    if (already) {
      setApplyNotice("Already applied to this internship.");
      return;
    }
    const match = computeMatch(
      student,
      internship,
      studentApplications,
      matchingSettings,
      internships,
      savedInternshipIds,
      skillSynonyms
    );
    if (!match.eligible) {
      setApplyNotice(`Not eligible: ${match.eligibilityReason}`);
      return;
    }
    setApplyModalInternship(internship);
    setApplyCoverNote(student.coverLetterText ?? "");
  };

  const handleFetchAiInsights = async () => {
    setLoadingInsights(true);
    setInsightsError(null);
    try {
      const appliedTitles = studentApplications
        .map((a) => internships.find((i) => i.id === a.internshipId)?.title)
        .filter((t): t is string => Boolean(t));

      const response = await fetch("/api/recommendations/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student: {
            name: student.name,
            department: student.department,
            cgpa: student.cgpa,
            skills: student.skills,
            interests: student.interests,
            careerGoal: student.careerGoal,
          },
          internships: allRankedOpen.slice(0, 5).map(({ internship, match }) => ({
            id: internship.id,
            title: internship.title,
            companyName: internship.companyName,
            requiredSkills: internship.requiredSkills,
            matchScore: match.matchScore,
            missingSkills: match.missingSkills,
          })),
          appliedTitles,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to generate AI career insights.");
      }
      setAiInsights({
        ...data,
        generatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    } catch (err) {
      setInsightsError(
        err instanceof Error ? err.message : "Could not load AI career insights."
      );
    } finally {
      setLoadingInsights(false);
    }
  };

  const emailVerificationBanner = !student.emailVerified && (
    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="font-semibold text-amber-100">Email verification pending:</strong> A verification
          link was sent to <span className="font-medium text-amber-100">{student.email}</span>. Verify your email
          to activate internship applications.
        </div>
      </div>
      <button
        type="button"
        onClick={onVerifyEmail}
        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-xl cursor-pointer shrink-0"
      >
        Confirm Verification Link
      </button>
    </div>
  );

  const applyNoticeBanner = applyNotice && (
    <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
      <div className="flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
        <span>{applyNotice}</span>
      </div>
      <div className="flex items-center gap-2">
        {!isProfileComplete && (
          <button
            type="button"
            onClick={() => {
              setApplyNotice(null);
              onChangeTab("profile");
            }}
            className="font-semibold text-indigo-300 hover:underline cursor-pointer"
          >
            Complete Profile &amp; CV
          </button>
        )}
        <button
          type="button"
          onClick={() => setApplyNotice(null)}
          className="text-slate-400 hover:text-slate-100 cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </div>
  );

  const detailModal = detailModalInternship && (() => {
    const job = detailModalInternship;
    const match = computeMatch(
      student,
      job,
      studentApplications,
      matchingSettings,
      internships,
      savedInternshipIds,
      skillSynonyms
    );
    const company = companies.find((c) => c.id === job.companyId);
    const existingApp = studentApplications.find((a) => a.internshipId === job.id);
    const isSaved = savedInternshipIds.includes(job.id);
    const appsCount = applications.filter((a) => a.internshipId === job.id).length;
    const closed = isInternshipClosed(job, appsCount);

    return (
      <div
        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
      >
        <div className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 font-display font-bold text-sm ${getDomainIconTone(
                  job.domain
                )}`}
              >
                {job.companyInitials}
              </div>
              <div className="min-w-0">
                <h2
                  id="detail-modal-title"
                  className="text-lg font-display font-bold text-slate-100"
                >
                  {job.title}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {job.companyName} · {job.domain} · {job.location}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDetailModalInternship(null)}
              aria-label="Exit details"
              className="p-1.5 text-slate-400 hover:text-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
            <div>
              <span className="text-slate-400 block">Match Score</span>
              <strong className="font-mono tabular-nums text-sm text-emerald-400">
                {match.matchScore}%
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block">Duration</span>
              <strong className="text-slate-100">{job.duration}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Stipend</span>
              <strong className="text-slate-100">{job.stipend}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Deadline</span>
              <strong className="font-mono tabular-nums text-slate-100">
                {job.deadline || "Open"}
              </strong>
            </div>
          </div>

          {!match.eligible && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                <strong>Not eligible:</strong> {match.eligibilityReason}
              </span>
            </div>
          )}

          {closed && (
            <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300">
              Applications closed (deadline passed or applicant limit reached).
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Role Description
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">{job.description}</p>
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Required Skills (Min level: {job.minSkillLevel ?? "Beginner"} · Min CGPA:{" "}
                {job.minCgpa.toFixed(2)})
              </h3>
              <div className="flex flex-wrap gap-2 text-xs">
                {match.matchedSkills.map((sk) => (
                  <span
                    key={sk}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-medium"
                  >
                    <Check className="w-3.5 h-3.5" /> {sk}
                  </span>
                ))}
                {match.missingSkills.map((sk) => (
                  <span
                    key={sk}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/25 font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" /> {sk}
                  </span>
                ))}
              </div>
            </div>

            {(job.preferredSkills?.length ?? 0) > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Preferred Skills (half weight)
                </h3>
                <div className="flex flex-wrap gap-2 text-xs">
                  {match.matchedPreferredSkills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-medium"
                    >
                      <Check className="w-3 h-3" /> {sk}
                    </span>
                  ))}
                  {match.missingPreferredSkills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/25 font-medium"
                    >
                      <Plus className="w-3 h-3" /> {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {company && (
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
              <div className="font-semibold text-slate-100">
                About {company.name} ({company.industry})
              </div>
              <div className="text-slate-400">
                {company.description || `${company.location} · ${company.website}`}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setDetailModalInternship(null);
                setReportTarget({
                  type: "internship",
                  id: job.id,
                  title: `${job.title} · ${job.companyName}`,
                });
              }}
              className="text-xs font-medium text-slate-400 hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" /> Report listing
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDetailModalInternship(null)}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 rounded-xl hover:bg-slate-800 cursor-pointer"
              >
                Exit
              </button>
              <button
                type="button"
                onClick={() => onToggleSaveInternship(job.id)}
                className={`px-4 py-2 text-xs font-semibold border rounded-xl inline-flex items-center gap-1.5 cursor-pointer ${
                  isSaved
                    ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-300"
                    : "border-slate-700 text-slate-200 bg-slate-950/60 hover:bg-slate-800"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                {isSaved ? "Saved" : "Save"}
              </button>
              {existingApp ? (
                <button
                  type="button"
                  onClick={() => {
                    setDetailModalInternship(null);
                    onChangeTab("applications");
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded-xl cursor-pointer"
                >
                  {existingApp.status}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!match.eligible || closed}
                  onClick={() => {
                    setDetailModalInternship(null);
                    openApplyFlow(job);
                  }}
                  className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed rounded-xl cursor-pointer"
                >
                  {!match.eligible ? "Not eligible" : closed ? "Closed" : "Apply"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  })();

  const applyModal = applyModalInternship && (() => {
    const match = computeMatch(
      student,
      applyModalInternship,
      studentApplications,
      matchingSettings,
      internships,
      savedInternshipIds,
      skillSynonyms
    );
    const belowMin = match.matchScore < matchingSettings.minMatchThreshold;

    return (
      <div
        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-modal-title"
      >
        <div className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-lg w-full p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="apply-modal-title"
                className="text-lg font-display font-semibold text-slate-100"
              >
                Apply for {applyModalInternship.title}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {applyModalInternship.companyName} · {applyModalInternship.duration} ·{" "}
                <strong className="font-mono tabular-nums text-indigo-400">
                  {match.matchScore}% match
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setApplyModalInternship(null)}
              className="text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {belowMin && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
              <div className="font-semibold flex items-center gap-1.5 text-amber-100">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Below minimum recommended match ({matchingSettings.minMatchThreshold}%)
              </div>
              {match.missingSkills.length > 0 && (
                <p>Missing required skills: {match.missingSkills.join(", ")}</p>
              )}
              <p className="text-amber-300">
                You may still submit your application, or build these skills first.
              </p>
            </div>
          )}

          <div className="text-xs text-slate-300 bg-slate-950/70 border border-slate-800 px-3 py-2 rounded-xl flex items-center justify-between">
            <span>Resume attached: {student.resumeFileName}</span>
            <span className="font-mono tabular-nums text-slate-400">
              {activeApplicationsCount}/10 active
            </span>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="apply-cover-note"
              className="block text-xs font-medium text-slate-300"
            >
              Cover note to recruiter
            </label>
            <textarea
              id="apply-cover-note"
              rows={4}
              value={applyCoverNote}
              onChange={(e) => setApplyCoverNote(e.target.value)}
              placeholder="Highlight relevant skills, projects, or why you fit this internship..."
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setApplyModalInternship(null)}
              className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyInternship(
                  applyModalInternship,
                  applyCoverNote.trim(),
                  match.matchScore
                );
                setApplyModalInternship(null);
                setApplyCoverNote("");
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
            >
              {belowMin ? "Apply Anyway" : "Submit Application"}
            </button>
          </div>
        </div>
      </div>
    );
  })();

  const reportModal = reportTarget && (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmitReport(
            reportTarget.type,
            reportTarget.id,
            reportTarget.title,
            reportReason,
            reportDetails.trim()
          );
          setReportTarget(null);
          setReportDetails("");
          setReportConfirmation("Report submitted to Admin for moderation review.");
          setTimeout(() => setReportConfirmation(null), 4000);
        }}
        className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-100">
              Report {reportTarget.type === "internship" ? "Internship" : "Message"}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 truncate">{reportTarget.title}</p>
          </div>
          <button
            type="button"
            onClick={() => setReportTarget(null)}
            className="text-slate-400 hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label htmlFor="rep-reason" className="block text-xs font-medium text-slate-300 mb-1">
            Reason
          </label>
          <select
            id="rep-reason"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="Misleading stipend or role details">
              Misleading stipend or role details
            </option>
            <option value="Suspected fake or spam posting">
              Suspected fake or spam posting
            </option>
            <option value="Inappropriate or unsafe message">
              Inappropriate or unsafe message
            </option>
            <option value="Other policy concern">Other policy concern</option>
          </select>
        </div>

        <div>
          <label htmlFor="rep-details" className="block text-xs font-medium text-slate-300 mb-1">
            Details
          </label>
          <textarea
            id="rep-details"
            rows={3}
            required
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Describe what Admin should review..."
            className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setReportTarget(null)}
            className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-xl cursor-pointer"
          >
            Submit Report
          </button>
        </div>
      </form>
    </div>
  );

  if (activeTab === "profile") {
    return (
      <div className="space-y-4">
        {emailVerificationBanner}
        <ProfileResumeView
          key={student.id}
          student={student}
          standardSkills={standardSkills}
          skillSynonyms={skillSynonyms}
          careerGoals={careerGoals}
          onUpdateProfile={onUpdateProfile}
          onRequestCustomSkill={onRequestCustomSkill}
        />
      </div>
    );
  }

  if (activeTab === "dashboard") {
    const topRecommendations = topRecommendationsList.slice(0, 3);
    return (
      <>
        <div className="space-y-6">
          {emailVerificationBanner}
          {applyNoticeBanner}

          {/* Welcome Banner */}
          <section className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-blue-900 border border-indigo-500/20 text-white rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-display font-bold">Welcome Back, {firstName}!</h2>
              <p className="text-sm text-indigo-100 mt-1">
                Discover opportunities and take the next step in your career.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onChangeTab("profile")}
                className="px-4 py-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload CV
              </button>
              <button
                type="button"
                onClick={() => onChangeTab("internships")}
                className="px-4 py-2.5 text-xs font-semibold bg-white text-indigo-700 hover:bg-indigo-50 rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                Explore Internships
              </button>
            </div>
          </section>

          {/* 4-Column Stat Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onChangeTab("applications")}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-violet-500/15 text-violet-300 border border-violet-500/20 flex items-center justify-center shrink-0">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Total Applications</p>
                <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                  {studentApplications.length}
                </h3>
                <small className="text-xs text-slate-400">
                  {activeApplicationsCount}/10 active cap
                </small>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab("applications")}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-500/20 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Pending Applications</p>
                <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                  {pendingCount}
                </h3>
                <small className="text-xs text-slate-400">Waiting for response</small>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab("applications")}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Shortlisted &amp; Interviews</p>
                <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                  {shortlistedCount}
                </h3>
                <small className="text-xs text-slate-400">Companies interested</small>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab("recommendations")}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 text-left hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/20 flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Recommended Jobs</p>
                <h3 className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                  {recommendedCount}
                </h3>
                <small className="text-xs text-slate-400">
                  Match &ge; {matchingSettings.minMatchThreshold}%
                </small>
              </div>
            </button>
          </section>

          {/* 2-Column Content Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h5 className="text-base font-display font-semibold text-slate-100">My Profile</h5>
                <button
                  type="button"
                  onClick={() => onChangeTab("profile")}
                  className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                >
                  Edit Profile
                </button>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                  {student.initials}
                </div>
                <div className="min-w-0">
                  <h5 className="text-base font-display font-semibold text-slate-100 truncate">
                    {student.name}
                  </h5>
                  <p className="text-xs text-slate-400 truncate">{student.careerGoal}</p>
                </div>
              </div>

              <div className="divide-y divide-slate-800 text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-400">University</span>
                  <strong className="font-semibold text-slate-100">{student.university}</strong>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Department</span>
                  <strong className="font-semibold text-slate-100">{student.department}</strong>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-400">CGPA</span>
                  <strong className="font-mono tabular-nums font-semibold text-slate-100">
                    {student.cgpa.toFixed(2)} / 4.00
                  </strong>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-400">Verified Skills</span>
                  <strong className="font-mono tabular-nums font-semibold text-slate-100">
                    {student.skills.length} skills
                  </strong>
                </div>
              </div>

              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <strong className="font-semibold text-slate-200">Profile Strength</strong>
                  <strong className="font-mono tabular-nums font-semibold text-indigo-400">
                    {profileStrength.percentage}%
                  </strong>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all duration-200"
                    style={{ width: `${profileStrength.percentage}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h5 className="text-base font-display font-semibold text-slate-100">
                    Recommended For You
                  </h5>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Top matches ({matchingSettings.skillWeight}% skills ·{" "}
                    {matchingSettings.interestWeight}% interest · {matchingSettings.cgpaWeight}%
                    CGPA)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeTab("recommendations")}
                  className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>

              {topRecommendations.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-200">No match found</p>
                  <p className="text-xs text-slate-400">
                    Add more skills or update your career goal to reach the{" "}
                    {matchingSettings.minMatchThreshold}% minimum threshold.
                  </p>
                  <button
                    type="button"
                    onClick={() => onChangeTab("skill-gap")}
                    className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                  >
                    Improve skills →
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-800">
                  {topRecommendations.map(({ internship, match }) => {
                    const alreadyApplied = studentApplications.some(
                      (a) => a.internshipId === internship.id
                    );
                    return (
                      <div
                        key={internship.id}
                        className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${getDomainIconTone(
                              internship.domain
                            )}`}
                          >
                            {getDomainIcon(internship.domain)}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setDetailModalInternship(internship)}
                              className="text-sm font-display font-semibold text-slate-100 hover:text-indigo-400 truncate block text-left cursor-pointer"
                            >
                              {internship.title}
                            </button>
                            <p className="text-xs text-slate-400 truncate">
                              {internship.companyName} · {match.explanation}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
                              <span>{internship.location}</span>
                              <span aria-hidden="true">·</span>
                              <span>{internship.duration}</span>
                              <span aria-hidden="true">·</span>
                              <span>{internship.stipend}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <strong className="text-sm font-mono tabular-nums font-bold text-emerald-400">
                            {match.matchScore}% Match
                          </strong>
                          {alreadyApplied ? (
                            <button
                              type="button"
                              onClick={() => onChangeTab("applications")}
                              className="text-xs font-medium text-slate-400 hover:text-indigo-400 cursor-pointer"
                            >
                              Applied →
                            </button>
                          ) : !match.eligible ? (
                            <span className="text-xs font-semibold text-red-400">
                              Not eligible
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openApplyFlow(internship)}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg cursor-pointer"
                            >
                              Quick Apply
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
        {detailModal}
        {applyModal}
        {reportModal}
      </>
    );
  }

  if (activeTab === "skill-gap") {
    const maxDemand = demandedSkills[0]?.totalOpen || 1;
    return (
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        <div className="md:col-span-8 space-y-5">
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl font-display font-semibold text-slate-100">
                  Skill Gap Analyzer
                </h1>
                <div className="mt-2">
                  <label
                    htmlFor="career-goal-select"
                    className="block text-xs text-slate-400 mb-1"
                  >
                    Career goal (Admin curated)
                  </label>
                  <select
                    id="career-goal-select"
                    value={skillGapSummary.goal}
                    onChange={(e) => {
                      setSelectedGoal(e.target.value);
                      onChangeCareerGoal(e.target.value);
                    }}
                    className="w-full sm:w-64 px-3 py-2 text-sm font-medium bg-slate-950 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {careerGoals.map((b) => (
                      <option key={b.goal} value={b.goal}>
                        {b.goal}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100">
                  {skillGapSummary.coveragePct}%
                </span>
                <span className="text-xs text-slate-400">of required skills covered</span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full transition-all duration-200"
                  style={{ width: `${skillGapSummary.coveragePct}%` }}
                />
              </div>
            </div>

            <div className="space-y-4 pt-2 border-t border-slate-800">
              <div>
                <h2 className="text-xs font-medium text-slate-400 mb-2">You have</h2>
                {skillGapSummary.haveSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {skillGapSummary.haveSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    None of the target skills are on your profile yet.
                  </p>
                )}
              </div>

              <div>
                <h2 className="text-xs font-medium text-slate-400 mb-2">
                  Still missing (click to mark learned, or open Admin learning resource)
                </h2>
                {skillGapSummary.missingSkills.length > 0 ? (
                  <div className="space-y-2.5">
                    {skillGapSummary.missingSkills.map((skill) => {
                      const resources = learningResources.filter(
                        (r) => normalizeSkill(r.skill) === normalizeSkill(skill)
                      );
                      return (
                        <div
                          key={skill}
                          className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onMarkSkillLearned(skill)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-amber-300 bg-slate-900 hover:bg-amber-500/20 border border-amber-500/40 rounded-lg cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              Mark {skill} learned
                            </button>
                            {resources.map((res) => (
                              <a
                                key={res.id}
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:underline"
                              >
                                <ExternalLink className="w-3 h-3" />
                                {res.title} ({res.provider})
                              </a>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs font-medium text-emerald-400">
                    All required skills covered for {skillGapSummary.goal}.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-display font-semibold text-slate-100">
                Your Ordered Learning Path
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {learningPath.filter((s) => s.status === "Done").length}/{learningPath.length}{" "}
                done
              </span>
            </div>

            <div className="divide-y divide-slate-800">
              {learningPath.map((step, index) => {
                const statusColor =
                  step.status === "Done"
                    ? "text-emerald-400"
                    : step.status === "In progress"
                    ? "text-indigo-400"
                    : "text-slate-400";
                const circleStyle =
                  step.status === "Done"
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : step.status === "In progress"
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-slate-800 text-slate-300 border-slate-700";
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onCycleLearningStep(step.id)}
                    className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-800/50 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`w-6 h-6 rounded-full border text-xs font-mono font-semibold inline-flex items-center justify-center shrink-0 tabular-nums ${circleStyle}`}
                      >
                        {index + 1}
                      </span>
                      <span className="text-sm font-medium text-slate-100">{step.skill}</span>
                    </div>
                    <span className={`text-xs font-medium whitespace-nowrap ${statusColor}`}>
                      {step.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="md:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-100">
              Most Demanded Skills
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              Across {visibleOpenInternships.length} open internships
            </p>
          </div>

          <div className="space-y-3.5">
            {demandedSkills.map((item) => {
              const pct = Math.round((item.count / maxDemand) * 100);
              return (
                <div key={item.skill} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">
                      {item.skill} ({item.count})
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    );
  }

  if (activeTab === "applications") {
    const savedList = visibleOpenInternships.filter((i) =>
      savedInternshipIds.includes(i.id)
    );

    return (
      <>
        <div className="space-y-4">
          {applyNoticeBanner}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h1 className="text-xl font-display font-semibold text-slate-100">
                    Your Applications
                  </h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Track progress, interview schedules, and timestamped status history. Max 10
                    active.
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {activeApplicationsCount}/10 active
                </span>
              </div>

              {studentApplications.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-slate-400">
                    You haven&apos;t applied to any internships yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => onChangeTab("internships")}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
                  >
                    Explore internships
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-800">
                  {studentApplications.map((app) => {
                    const job = internships.find((i) => i.id === app.internshipId);
                    if (!job) return null;
                    const matchScoreShown =
                      app.matchScoreAtApply ??
                      computeMatch(
                        student,
                        job,
                        studentApplications,
                        matchingSettings,
                        internships,
                        savedInternshipIds,
                        skillSynonyms
                      ).matchScore;

                    const isTerminal =
                      app.status === "Rejected" || app.status === "Withdrawn";
                    const canWithdraw =
                      app.status === "Applied" || app.status === "Under review";
                    const stageIndex = APPLICATION_STAGES.indexOf(
                      app.status as (typeof APPLICATION_STAGES)[number]
                    );

                    return (
                      <div key={app.id} className="py-5 first:pt-1 last:pb-1 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <h2 className="text-base font-display font-semibold text-slate-100">
                              {job.title}
                            </h2>
                            <div className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                              <span>{job.companyName}</span>
                              <span aria-hidden="true">·</span>
                              <span>{job.duration}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums font-medium text-slate-300">
                                {matchScoreShown}% match at apply
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>Applied {app.appliedAt}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                                app.status === "Selected"
                                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                  : app.status === "Rejected"
                                  ? "bg-red-500/15 text-red-300 border-red-500/30"
                                  : app.status === "Withdrawn"
                                  ? "bg-slate-800 text-slate-300 border-slate-700"
                                  : "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
                              }`}
                            >
                              {app.status}
                            </span>
                            {canWithdraw && (
                              <button
                                type="button"
                                onClick={() => onWithdrawApplication(app.id)}
                                className="text-xs font-semibold text-red-400 hover:underline cursor-pointer"
                              >
                                Withdraw
                              </button>
                            )}
                          </div>
                        </div>

                        {!isTerminal && (
                          <div className="grid grid-cols-5 gap-2">
                            {APPLICATION_STAGES.map((stage, idx) => {
                              const reached = idx <= stageIndex;
                              return (
                                <div key={stage} className="space-y-1.5">
                                  <div
                                    className={`h-1.5 rounded-full ${
                                      reached ? "bg-indigo-500" : "bg-slate-700"
                                    }`}
                                  />
                                  <div
                                    className={`text-[11px] truncate ${
                                      reached ? "font-medium text-slate-100" : "text-slate-500"
                                    }`}
                                  >
                                    {stage}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {app.status === "Rejected" && app.rejectionFeedback && (
                          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200">
                            <strong className="text-red-100">Recruiter feedback:</strong> {app.rejectionFeedback}
                          </div>
                        )}

                        {app.interview && (
                          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-xs text-slate-200 space-y-1">
                            <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                              Interview Scheduled: {app.interview.date} at {app.interview.time} (
                              {app.interview.mode})
                            </div>
                            <div>Link / Location: {app.interview.meetingLinkOrLocation}</div>
                            {app.interview.notes && (
                              <div className="text-slate-400">Notes: {app.interview.notes}</div>
                            )}
                          </div>
                        )}

                        {app.statusHistory && app.statusHistory.length > 0 && (
                          <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-300">
                              <History className="w-3 h-3" /> History:
                            </span>
                            {app.statusHistory.map((h, i) => (
                              <span key={`${h.status}-${i}`} className="font-mono tabular-nums">
                                {h.status} ({h.changedAt})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <aside className="md:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-display font-semibold text-slate-100">
                  Saved Internships
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {savedList.length}
                </span>
              </div>
              {savedList.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Save internships from your recommendations list to review them later.
                </p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {savedList.map((job) => {
                    const match = computeMatch(
                      student,
                      job,
                      studentApplications,
                      matchingSettings,
                      internships,
                      savedInternshipIds,
                      skillSynonyms
                    );
                    const alreadyApplied = studentApplications.some(
                      (a) => a.internshipId === job.id
                    );
                    return (
                      <div key={job.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <button
                              type="button"
                              onClick={() => setDetailModalInternship(job)}
                              className="text-sm font-medium text-slate-100 hover:text-indigo-400 text-left cursor-pointer"
                            >
                              {job.title}
                            </button>
                            <div className="text-xs text-slate-400">
                              {job.companyName} · {match.matchScore}% match
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleSaveInternship(job.id)}
                            className="text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        {!alreadyApplied && match.eligible && (
                          <button
                            type="button"
                            onClick={() => openApplyFlow(job)}
                            className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                          >
                            Apply now
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </aside>
          </div>
        </div>
        {detailModal}
        {applyModal}
        {reportModal}
      </>
    );
  }

  if (activeTab === "messages") {
    const selectedCompanyId = msgCompanyId || messagableCompanies[0]?.id || "";
    const emailNotifOn = student.emailNotificationsEnabled ?? true;

    return (
      <>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h1 className="text-xl font-display font-semibold text-slate-100">
                  Notifications &amp; Messages
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Match alerts, interview updates, deadline reminders, and recruiter threads.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleEmailNotifications}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border inline-flex items-center gap-1.5 cursor-pointer ${
                  emailNotifOn
                    ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
                    : "bg-slate-950/60 text-slate-400 border-slate-700"
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                Email alerts: {emailNotifOn ? "On" : "Off"}
              </button>
            </div>

            {reportConfirmation && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300">
                {reportConfirmation}
              </div>
            )}

            {studentMessages.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">No messages yet.</p>
            ) : (
              <div className="divide-y divide-slate-800">
                {studentMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`py-4 first:pt-1 last:pb-1 space-y-1.5 ${
                      msg.read ? "opacity-75" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-indigo-400" />
                        <span className="text-sm font-semibold text-slate-100">
                          {msg.subject}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span>{msg.sentAt}</span>
                        {!msg.read && (
                          <button
                            type="button"
                            onClick={() => onMarkMessageRead(msg.id)}
                            className="text-indigo-400 font-semibold hover:underline cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              type: "message",
                              id: msg.id,
                              title: `${msg.subject} (${msg.companyName})`,
                            })
                          }
                          className="text-slate-400 hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Flag className="w-3 h-3" /> Report
                        </button>
                      </div>
                    </div>
                    <div className="text-xs text-slate-400">
                      From {msg.senderName} ({msg.senderRole}) · {msg.companyName}
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">{msg.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              <div>
                <h2 className="text-base font-display font-semibold text-slate-100">
                  Message Applied Company
                </h2>
                <p className="text-xs text-slate-400">
                  Messaging opens only with companies where an application exists.
                </p>
              </div>
            </div>

            {messagableCompanies.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 space-y-2">
                <p>Apply to an internship first to unlock direct messaging with that company.</p>
                <button
                  type="button"
                  onClick={() => onChangeTab("internships")}
                  className="font-semibold text-indigo-400 hover:underline cursor-pointer"
                >
                  Browse open internships →
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!selectedCompanyId || !msgSubject.trim() || !msgBody.trim()) return;
                  onSendMessage(selectedCompanyId, msgSubject.trim(), msgBody.trim());
                  setMsgSubject("");
                  setMsgBody("");
                  setMsgFeedback("Message sent to recruiting team.");
                  setTimeout(() => setMsgFeedback(null), 3000);
                }}
                className="space-y-3"
              >
                <div>
                  <label
                    htmlFor="stu-msg-company"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Company
                  </label>
                  <select
                    id="stu-msg-company"
                    value={selectedCompanyId}
                    onChange={(e) => setMsgCompanyId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {messagableCompanies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="stu-msg-subject"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Subject
                  </label>
                  <input
                    id="stu-msg-subject"
                    required
                    value={msgSubject}
                    onChange={(e) => setMsgSubject(e.target.value)}
                    placeholder="Question about interview availability"
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stu-msg-body"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Message
                  </label>
                  <textarea
                    id="stu-msg-body"
                    rows={3}
                    required
                    value={msgBody}
                    onChange={(e) => setMsgBody(e.target.value)}
                    placeholder="Write your note to the hiring coordinator..."
                    className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {msgFeedback && (
                  <div className="text-xs font-medium text-emerald-400">{msgFeedback}</div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl cursor-pointer"
                >
                  Send Message
                </button>
              </form>
            )}
          </aside>
        </div>
        {reportModal}
      </>
    );
  }

  // "internships" (Find Internships) or "recommendations" (AI Recommendations)
  const isRecView = activeTab === "recommendations";
  const displayList = isRecView ? topRecommendationsList : filteredBrowseInternships;

  return (
    <>
      <div className="space-y-4">
        {emailVerificationBanner}
        {applyNoticeBanner}
        {reportConfirmation && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300">
            {reportConfirmation}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Feed (8 cols) */}
          <section className="lg:col-span-8 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-xl font-display font-semibold text-slate-100">
                    {isRecView ? "AI Recommendations For You" : "Find Internships"}
                  </h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isRecView
                      ? `Top 10 personalized matches (minimum ${matchingSettings.minMatchThreshold}% match threshold)`
                      : "Search and filter open internships ranked by transparent skill compatibility"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFetchAiInsights}
                  disabled={loadingInsights}
                  className="px-3.5 py-2 text-xs font-semibold text-indigo-300 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {loadingInsights ? "Analyzing..." : "AI Career Advice"}
                </button>
              </div>

              {!isRecView && (
                <>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {domains.map((dom) => {
                      const active = domainFilter === dom;
                      return (
                        <button
                          key={dom}
                          type="button"
                          onClick={() => setDomainFilter(dom)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-800 text-slate-300 hover:text-white"
                          }`}
                        >
                          {dom}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <select
                      aria-label="Filter by location"
                      value={locationFilter}
                      onChange={(e) => setLocationFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-700 rounded-xl bg-slate-950 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="All">All locations</option>
                      <option value="On-site">On-site</option>
                      <option value="Remote">Remote</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>

                    <select
                      aria-label="Filter by duration"
                      value={durationFilter}
                      onChange={(e) => setDurationFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-700 rounded-xl bg-slate-950 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="All">Any duration</option>
                      <option value="short">2–3 months</option>
                      <option value="long">4+ months</option>
                    </select>

                    <select
                      aria-label="Filter by required skill"
                      value={skillFilter}
                      onChange={(e) => setSkillFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-700 rounded-xl bg-slate-950 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {filterSkillOptions.map((sk) => (
                        <option key={sk} value={sk}>
                          {sk === "All" ? "Any skill" : sk}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by stipend"
                      value={stipendFilter}
                      onChange={(e) => setStipendFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-700 rounded-xl bg-slate-950 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="All">Any stipend</option>
                      <option value="Paid">Paid</option>
                      <option value="Unpaid">Unpaid</option>
                    </select>

                    <select
                      aria-label="Sort internships"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as "match" | "deadline" | "newest")
                      }
                      className="px-2.5 py-1.5 text-xs border border-slate-700 rounded-xl bg-slate-950 text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="match">Sort: Best Match</option>
                      <option value="deadline">Sort: Nearest Deadline</option>
                      <option value="newest">Sort: Newest</option>
                    </select>
                  </div>
                </>
              )}

              {insightsError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{insightsError}</span>
                </div>
              )}

              {aiInsights && (
                <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-300">
                      AI Recommendation Insights
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {aiInsights.generatedAt}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-100">{aiInsights.headline}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {aiInsights.topMatchReason}
                  </p>
                  <div className="text-xs text-slate-200">
                    <span className="font-semibold">Priority skill to learn:</span>{" "}
                    {aiInsights.prioritySkillToLearn}
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
                    {aiInsights.nextSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {displayList.length === 0 ? (
                <div className="py-10 text-center space-y-3 border-t border-slate-800">
                  <p className="text-sm font-semibold text-slate-200">
                    {isRecView ? "No match found" : "No internship found"}
                  </p>
                  <p className="text-xs text-slate-400">
                    {isRecView
                      ? `None of the open roles reached the ${matchingSettings.minMatchThreshold}% minimum match. Try adding skills or resetting hidden items.`
                      : "Try a different filter or click one of the suggested keywords:"}
                  </p>
                  {!isRecView ? (
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {SUGGESTED_KEYWORDS.map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => {
                            setDomainFilter("All");
                            setLocationFilter("All");
                            setDurationFilter("All");
                            setSkillFilter("All");
                            setStipendFilter("All");
                            onChangeSearch(kw);
                          }}
                          className="px-3 py-1 text-xs font-medium bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 border border-indigo-500/30 rounded-lg cursor-pointer"
                        >
                          {kw}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setDomainFilter("All");
                          setLocationFilter("All");
                          setDurationFilter("All");
                          setSkillFilter("All");
                          setStipendFilter("All");
                          onChangeSearch("");
                        }}
                        className="px-3 py-1 text-xs font-semibold text-slate-400 hover:text-slate-100 hover:underline cursor-pointer"
                      >
                        Reset all
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onChangeTab("skill-gap")}
                      className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                    >
                      Open Skill Gap Analyzer →
                    </button>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-slate-800 border-t border-slate-800">
                  {displayList.map(({ internship, match }) => {
                    const existingApp = studentApplications.find(
                      (a) => a.internshipId === internship.id
                    );
                    const isSaved = savedInternshipIds.includes(internship.id);

                    return (
                      <article
                        key={internship.id}
                        className="py-5 first:pt-4 last:pb-1 space-y-3"
                      >
                        <div className="flex items-start gap-3.5">
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${getDomainIconTone(
                              internship.domain
                            )}`}
                          >
                            {getDomainIcon(internship.domain)}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setDetailModalInternship(internship)}
                                className="text-base font-display font-semibold text-slate-100 hover:text-indigo-400 text-left cursor-pointer"
                              >
                                {internship.title}
                              </button>
                              {!match.eligible && (
                                <span className="text-xs font-semibold text-red-300 bg-red-500/15 border border-red-500/30 px-2.5 py-0.5 rounded-lg">
                                  Not eligible
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400">
                              {internship.companyName} · {internship.duration} ·{" "}
                              <span className="inline-flex items-center gap-0.5">
                                <MapPin className="w-3 h-3 text-slate-500" />
                                {internship.location}
                              </span>
                              {internship.deadline && (
                                <>
                                  {" "}
                                  ·{" "}
                                  <span className="font-mono tabular-nums">
                                    Due {internship.deadline}
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="text-xs text-slate-300 pt-1">
                              <span className="font-mono font-semibold tabular-nums text-emerald-400">
                                {match.matchScore}% match
                              </span>{" "}
                              · {match.explanation}
                            </div>
                            {!match.eligible && match.eligibilityReason && (
                              <div className="text-xs text-red-400 pt-0.5">
                                {match.eligibilityReason}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pl-14">
                          {match.matchedSkills.map((skill) => (
                            <span
                              key={skill}
                              className="inline-flex items-center gap-1 font-medium text-emerald-400"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {skill}
                            </span>
                          ))}
                          {match.missingSkills.map((skill) => (
                            <button
                              key={skill}
                              type="button"
                              onClick={() => onChangeTab("skill-gap")}
                              className="inline-flex items-center gap-1 font-medium text-amber-300 hover:underline cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              {skill}
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pl-14 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {existingApp ? (
                              <button
                                type="button"
                                onClick={() => onChangeTab("applications")}
                                className="px-4 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-xl cursor-pointer"
                              >
                                {existingApp.status}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!match.eligible}
                                onClick={() => openApplyFlow(internship)}
                                className="px-5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer"
                              >
                                {match.eligible ? "Apply" : "Not eligible"}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onToggleSaveInternship(internship.id)}
                              className={`px-4 py-1.5 text-xs font-medium border rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                                isSaved
                                  ? "border-indigo-500/40 text-indigo-300 bg-indigo-500/15"
                                  : "border-slate-700 text-slate-300 bg-slate-950/60 hover:bg-slate-800"
                              }`}
                            >
                              <Bookmark className="w-3.5 h-3.5" />
                              {isSaved ? "Saved" : "Save"}
                            </button>

                            {isRecView && (
                              <button
                                type="button"
                                onClick={() => onHideInternship(internship.id)}
                                className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-100 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <EyeOff className="w-3.5 h-3.5" />
                                Hide
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setDetailModalInternship(internship)}
                            className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                          >
                            View details
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Right Summary Rail (4 cols) */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-display font-semibold text-slate-100">
                  Skill Gap: {skillGapSummary.goal}
                </h2>
                <span className="text-xs font-mono tabular-nums font-semibold text-indigo-400">
                  {skillGapSummary.coveragePct}%
                </span>
              </div>
              <p className="text-xs text-slate-400 tabular-nums">
                You cover {skillGapSummary.haveSkills.length} of{" "}
                {skillGapSummary.requiredSkills.length} required skills
              </p>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full"
                  style={{ width: `${skillGapSummary.coveragePct}%` }}
                />
              </div>

              {skillGapSummary.missingSkills.length > 0 && (
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-amber-300 pt-1">
                  {skillGapSummary.missingSkills.map((skill) => (
                    <span key={skill} className="inline-flex items-center gap-0.5">
                      <Plus className="w-3 h-3" />
                      {skill}
                    </span>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => onChangeTab("skill-gap")}
                className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
              >
                Open skill gap analyzer →
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-display font-semibold text-slate-100">
                  Your Applications
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeTab("applications")}
                  className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>

              {studentApplications.length === 0 ? (
                <p className="text-xs text-slate-400">No applications submitted yet.</p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {studentApplications.slice(0, 4).map((app) => {
                    const job = internships.find((i) => i.id === app.internshipId);
                    if (!job) return null;
                    const stageIdx = APPLICATION_STAGES.indexOf(
                      app.status as (typeof APPLICATION_STAGES)[number]
                    );
                    const pct =
                      stageIdx >= 0
                        ? ((stageIdx + 1) / APPLICATION_STAGES.length) * 100
                        : 100;
                    return (
                      <div key={app.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="text-xs font-medium text-slate-100">{job.title}</div>
                        <div className="text-xs text-slate-400">
                          {app.status} · {job.companyName}
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              app.status === "Rejected"
                                ? "bg-red-500"
                                : app.status === "Withdrawn"
                                ? "bg-slate-500"
                                : "bg-indigo-500"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
      {detailModal}
      {applyModal}
      {reportModal}
    </>
  );
};
