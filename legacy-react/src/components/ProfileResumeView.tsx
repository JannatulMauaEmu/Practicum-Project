import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  CareerGoalBlueprint,
  ResumeExtractionResult,
  SkillLevel,
  StudentProfile,
} from "../types";
import {
  computeCvScore,
  computeProfileStrength,
  findClosestStandardSkill,
  resolveSkillSynonym,
} from "../utils/matchingEngine";

interface ProfileResumeViewProps {
  student: StudentProfile;
  standardSkills: string[];
  skillSynonyms: Record<string, string>;
  careerGoals: CareerGoalBlueprint[];
  onUpdateProfile: (
    updated: StudentProfile,
    activityAction: string,
    redirectToRecs?: boolean
  ) => void;
  onRequestCustomSkill: (skillName: string) => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export const ProfileResumeView: React.FC<ProfileResumeViewProps> = ({
  student,
  standardSkills,
  skillSynonyms,
  careerGoals,
  onUpdateProfile,
  onRequestCustomSkill,
}) => {
  const [name, setName] = useState(student.name);
  const [university, setUniversity] = useState(student.university);
  const [department, setDepartment] = useState(student.department);
  const [cgpa, setCgpa] = useState(String(student.cgpa));
  const [careerGoal, setCareerGoal] = useState(student.careerGoal);
  const [skills, setSkills] = useState<string[]>(student.skills);
  const [skillLevels, setSkillLevels] = useState<Record<string, SkillLevel>>(
    student.skillLevels ?? {}
  );
  const [interests, setInterests] = useState<string[]>(student.interests);
  const [projects, setProjects] = useState<string[]>(student.projects);
  const [certifications, setCertifications] = useState<string[]>(student.certifications);
  const [experience, setExperience] = useState<string[]>(student.experience);
  const [coverLetterText, setCoverLetterText] = useState(student.coverLetterText ?? "");
  const [coverLetterFileName, setCoverLetterFileName] = useState(
    student.coverLetterFileName ?? ""
  );
  const [resumeFileName, setResumeFileName] = useState(student.resumeFileName ?? "");

  const [newSkill, setNewSkill] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState<SkillLevel>("Intermediate");
  const [closestSkillHint, setClosestSkillHint] = useState<string | null>(null);
  const [pendingSkillPrompt, setPendingSkillPrompt] = useState<string | null>(null);
  const [skillRequestSent, setSkillRequestSent] = useState<string | null>(null);

  const [newInterest, setNewInterest] = useState("");
  const [newProject, setNewProject] = useState("");
  const [newCert, setNewCert] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<ResumeExtractionResult | null>(null);
  const [editableExtractedSkills, setEditableExtractedSkills] = useState<string[]>([]);
  const [editableExtractedCerts, setEditableExtractedCerts] = useState<string[]>([]);
  const [editableExtractedExp, setEditableExtractedExp] = useState<string[]>([]);
  const [editableExtractedProjects, setEditableExtractedProjects] = useState<string[]>([]);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const draftStudent: StudentProfile = useMemo(
    () => ({
      ...student,
      name,
      university,
      department,
      cgpa: Number(cgpa) || 0,
      careerGoal,
      skills,
      skillLevels,
      projects,
      certifications,
      experience,
      resumeFileName: selectedFile?.name || resumeFileName || undefined,
      coverLetterFileName: coverLetterFileName || undefined,
      coverLetterText,
    }),
    [
      student,
      name,
      university,
      department,
      cgpa,
      careerGoal,
      skills,
      skillLevels,
      projects,
      certifications,
      experience,
      selectedFile,
      resumeFileName,
      coverLetterFileName,
      coverLetterText,
    ]
  );

  const profileStrength = useMemo(
    () => computeProfileStrength(draftStudent),
    [draftStudent]
  );
  const cvAnalysis = useMemo(() => computeCvScore(draftStudent), [draftStudent]);

  const handleSaveProfile = (e: React.FormEvent, redirectToRecs = false) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !department.trim()) {
      setFormError("Name and Department are required.");
      return;
    }
    const parsedCgpa = Number(cgpa);
    if (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 4) {
      setFormError("CGPA must be a number between 0.00 and 4.00.");
      return;
    }
    if (skills.length === 0) {
      setFormError("Please add at least one technical skill before saving.");
      return;
    }

    const initials =
      name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("") || student.initials;

    const updated: StudentProfile = {
      ...student,
      name: name.trim(),
      initials,
      university: university.trim() || student.university,
      department: department.trim(),
      cgpa: Number(parsedCgpa.toFixed(2)),
      careerGoal,
      skills,
      skillLevels,
      interests,
      projects,
      certifications,
      experience,
      resumeFileName: resumeFileName || undefined,
      coverLetterFileName: coverLetterFileName || undefined,
      coverLetterText: coverLetterText.trim(),
      cvScore: cvAnalysis.score,
    };

    onUpdateProfile(updated, "Updated student profile", redirectToRecs);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleTryAddSkill = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setClosestSkillHint(null);
    setPendingSkillPrompt(null);

    const resolved = resolveSkillSynonym(trimmed, skillSynonyms, standardSkills);
    const inStandard = standardSkills.some(
      (s) => s.toLowerCase() === resolved.toLowerCase()
    );

    if (inStandard) {
      if (!skills.some((s) => s.toLowerCase() === resolved.toLowerCase())) {
        setSkills([...skills, resolved]);
        setSkillLevels({ ...skillLevels, [resolved]: newSkillLevel });
      }
      setNewSkill("");
      return;
    }

    const closest = findClosestStandardSkill(trimmed, standardSkills);
    if (closest && closest.toLowerCase() !== trimmed.toLowerCase()) {
      setClosestSkillHint(closest);
      setPendingSkillPrompt(trimmed);
      return;
    }

    // Allow adding locally AND let student send to Admin for standard approval
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills([...skills, trimmed]);
      setSkillLevels({ ...skillLevels, [trimmed]: newSkillLevel });
    }
    setPendingSkillPrompt(trimmed);
    setNewSkill("");
  };

  const addUniqueItem = (
    value: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    resetInput: () => void
  ) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (!list.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setter([...list, trimmed]);
    }
    resetInput();
  };

  const handleResumeFileSelect = (file: File | null) => {
    setParseError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const lower = file.name.toLowerCase();
    const allowed =
      lower.endsWith(".pdf") ||
      lower.endsWith(".docx") ||
      lower.endsWith(".txt") ||
      lower.endsWith(".md");
    if (!allowed) {
      setParseError("Unsupported file type. Upload a PDF, Word (.docx), or TXT resume.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setParseError("File exceeds the 5 MB maximum limit. Please choose a smaller file.");
      return;
    }
    setSelectedFile(file);
    setResumeFileName(file.name);
  };

  const handleCoverLetterFileSelect = async (file: File | null) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setParseError("Cover letter file exceeds the 5 MB limit.");
      return;
    }
    setCoverLetterFileName(file.name);
    if (file.type.startsWith("text/") || file.name.toLowerCase().endsWith(".txt")) {
      const txt = await file.text();
      setCoverLetterText(txt.slice(0, 8000));
    }
  };

  const handleDeleteResume = () => {
    setSelectedFile(null);
    setResumeFileName("");
    setExtraction(null);
    onUpdateProfile(
      {
        ...draftStudent,
        resumeFileName: undefined,
        cvScore: computeCvScore({ ...draftStudent, resumeFileName: undefined }).score,
      },
      "Removed resume file"
    );
  };

  const handleParseResume = async () => {
    if (!selectedFile && !coverLetterText.trim()) {
      setParseError("Upload a PDF, Word (.docx), or text resume (max 5 MB), or paste text first.");
      return;
    }
    setParsing(true);
    setParseError(null);
    setExtraction(null);

    try {
      let base64Data: string | undefined;
      if (selectedFile) {
        base64Data = await fileToBase64(selectedFile);
      }

      const response = await fetch("/api/resume/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: selectedFile?.name,
          mimeType: selectedFile?.type,
          base64Data,
          coverLetterText: coverLetterText.trim(),
          currentSkills: skills,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to analyze resume.");
      }

      const parsed = data as ResumeExtractionResult;
      const mappedSkills = (parsed.extractedSkills ?? []).map((s) =>
        resolveSkillSynonym(s, skillSynonyms, standardSkills)
      );

      setExtraction(parsed);
      setEditableExtractedSkills(Array.from(new Set(mappedSkills)));
      setEditableExtractedCerts(parsed.certifications ?? []);
      setEditableExtractedExp(parsed.experience ?? []);
      setEditableExtractedProjects(parsed.projects ?? []);
    } catch (err) {
      setParseError(
        err instanceof Error
          ? `${err.message} You can still enter skills, experience, and certifications manually on the left.`
          : "Could not analyze resume. Please enter details manually."
      );
    } finally {
      setParsing(false);
    }
  };

  const handleApplyExtraction = () => {
    if (!extraction) return;

    const mergeUnique = (existing: string[], incoming: string[]) => {
      const seen = new Set(existing.map((s) => s.toLowerCase()));
      const merged = [...existing];
      for (const item of incoming) {
        const clean = item.trim();
        if (clean && !seen.has(clean.toLowerCase())) {
          seen.add(clean.toLowerCase());
          merged.push(clean);
        }
      }
      return merged;
    };

    const nextSkills = mergeUnique(skills, editableExtractedSkills);
    const nextSkillLevels = { ...skillLevels };
    for (const sk of nextSkills) {
      if (!nextSkillLevels[sk]) nextSkillLevels[sk] = "Intermediate";
    }
    const nextCerts = mergeUnique(certifications, editableExtractedCerts);
    const nextExp = mergeUnique(experience, editableExtractedExp);
    const nextProjects = mergeUnique(projects, editableExtractedProjects);

    setSkills(nextSkills);
    setSkillLevels(nextSkillLevels);
    setCertifications(nextCerts);
    setExperience(nextExp);
    setProjects(nextProjects);

    const matchedGoal =
      careerGoals.find(
        (b) => b.goal.toLowerCase() === extraction.suggestedCareerGoal.toLowerCase()
      )?.goal ?? careerGoal;
    setCareerGoal(matchedGoal);

    const finalResumeName =
      selectedFile?.name ?? resumeFileName ?? "CoverLetter_Uploaded.txt";
    setResumeFileName(finalResumeName);

    const updatedProfile: StudentProfile = {
      ...student,
      name: name.trim() || student.name,
      university: university.trim() || student.university,
      department: department.trim() || student.department,
      cgpa: Number(cgpa) || student.cgpa,
      careerGoal: matchedGoal,
      skills: nextSkills,
      skillLevels: nextSkillLevels,
      interests,
      projects: nextProjects,
      certifications: nextCerts,
      experience: nextExp,
      coverLetterText: coverLetterText.trim(),
      coverLetterFileName: coverLetterFileName || undefined,
      resumeFileName: finalResumeName,
      cvFeedback: extraction.cvFeedback,
    };
    updatedProfile.cvScore = computeCvScore(updatedProfile).score;

    onUpdateProfile(
      updatedProfile,
      `Uploaded CV & confirmed ${editableExtractedSkills.length} extracted skills`
    );

    setExtraction(null);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 Cols: Student Profile Form */}
      <form
        onSubmit={(e) => handleSaveProfile(e, true)}
        className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-display font-semibold text-slate-100">
              Student Profile Management
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Required: Name, Department, CGPA (0.00–4.00), and at least 1 skill with level.
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">Profile strength</div>
            <div className="text-lg font-mono font-semibold text-indigo-400 tabular-nums">
              {profileStrength.percentage}%
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-300 mb-1">
              Full Name *
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="prof-uni" className="block text-xs font-medium text-slate-300 mb-1">
              University
            </label>
            <input
              id="prof-uni"
              type="text"
              required
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="prof-dept" className="block text-xs font-medium text-slate-300 mb-1">
              Department *
            </label>
            <input
              id="prof-dept"
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="prof-cgpa" className="block text-xs font-medium text-slate-300 mb-1">
              CGPA (0.00 – 4.00) *
            </label>
            <input
              id="prof-cgpa"
              type="number"
              step="0.01"
              min="0"
              max="4"
              required
              value={cgpa}
              onChange={(e) => setCgpa(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-goal" className="block text-xs font-medium text-slate-300 mb-1">
            Target Career Goal
          </label>
          <select
            id="prof-goal"
            value={careerGoal}
            onChange={(e) => setCareerGoal(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {careerGoals.map((b) => (
              <option key={b.goal} value={b.goal}>
                {b.goal}
              </option>
            ))}
          </select>
        </div>

        {/* Skills editor with Beginner / Intermediate / Advanced levels */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              Technical Skills &amp; Proficiency Levels *
            </span>
            <span className="text-[11px] text-slate-400">
              Standardized list · typos suggest closest match
            </span>
          </div>

          <div className="space-y-2">
            {skills.map((skill) => {
              const lvl = skillLevels[skill] ?? "Intermediate";
              return (
                <div
                  key={skill}
                  className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-xs"
                >
                  <span className="font-semibold text-slate-100">{skill}</span>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Proficiency level for ${skill}`}
                      value={lvl}
                      onChange={(e) =>
                        setSkillLevels({
                          ...skillLevels,
                          [skill]: e.target.value as SkillLevel,
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-medium text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setSkills(skills.filter((s) => s !== skill))}
                      className="text-slate-500 hover:text-red-400 cursor-pointer"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              list="standard-skills-datalist"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleTryAddSkill(newSkill);
                }
              }}
              placeholder="Select or type skill (e.g. React, SQL, TensorFlow)"
              className="flex-1 min-w-[180px] px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <datalist id="standard-skills-datalist">
              {standardSkills.map((sk) => (
                <option key={sk} value={sk} />
              ))}
            </datalist>
            <select
              value={newSkillLevel}
              onChange={(e) => setNewSkillLevel(e.target.value as SkillLevel)}
              aria-label="New skill proficiency level"
              className="px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <button
              type="button"
              onClick={() => handleTryAddSkill(newSkill)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          {closestSkillHint && pendingSkillPrompt && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
              <span>
                &ldquo;{pendingSkillPrompt}&rdquo; is not in the standard skill list. Did you mean{" "}
                <strong className="text-amber-100">{closestSkillHint}</strong>?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!skills.some((s) => s.toLowerCase() === closestSkillHint.toLowerCase())) {
                      setSkills([...skills, closestSkillHint]);
                      setSkillLevels({ ...skillLevels, [closestSkillHint]: newSkillLevel });
                    }
                    setClosestSkillHint(null);
                    setPendingSkillPrompt(null);
                    setNewSkill("");
                  }}
                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg cursor-pointer"
                >
                  Use {closestSkillHint}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRequestCustomSkill(pendingSkillPrompt);
                    if (!skills.some((s) => s.toLowerCase() === pendingSkillPrompt.toLowerCase())) {
                      setSkills([...skills, pendingSkillPrompt]);
                      setSkillLevels({ ...skillLevels, [pendingSkillPrompt]: newSkillLevel });
                    }
                    setSkillRequestSent(pendingSkillPrompt);
                    setClosestSkillHint(null);
                    setPendingSkillPrompt(null);
                    setNewSkill("");
                  }}
                  className="px-2.5 py-1 bg-slate-900 border border-amber-500/40 text-amber-300 hover:bg-amber-500/15 font-medium rounded-lg cursor-pointer"
                >
                  Submit to Admin
                </button>
              </div>
            </div>
          )}

          {!closestSkillHint && pendingSkillPrompt && (
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 flex items-center justify-between gap-2">
              <span>
                Added custom skill <strong className="text-slate-100">{pendingSkillPrompt}</strong>.
                Want Admin to standardize it?
              </span>
              <button
                type="button"
                onClick={() => {
                  onRequestCustomSkill(pendingSkillPrompt);
                  setSkillRequestSent(pendingSkillPrompt);
                  setPendingSkillPrompt(null);
                }}
                className="inline-flex items-center gap-1 text-indigo-400 font-semibold hover:underline cursor-pointer"
              >
                <Send className="w-3 h-3" /> Request Admin approval
              </button>
            </div>
          )}

          {skillRequestSent && (
            <p className="text-xs text-emerald-400 font-medium">
              Sent &ldquo;{skillRequestSent}&rdquo; to the Admin skill approval queue.
            </p>
          )}
        </div>

        {/* Interests editor */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-300">Career Interests</div>
          <div className="flex flex-wrap gap-2">
            {interests.map((interest) => (
              <button
                key={interest}
                type="button"
                onClick={() => setInterests(interests.filter((i) => i !== interest))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/25 rounded-md transition-colors cursor-pointer"
              >
                <span>{interest}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newInterest}
              onChange={(e) => setNewInterest(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addUniqueItem(newInterest, interests, setInterests, () => setNewInterest(""));
                }
              }}
              placeholder="Add interest (e.g. Artificial Intelligence, Web Development)"
              className="flex-1 px-3 py-1.5 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={() =>
                addUniqueItem(newInterest, interests, setInterests, () => setNewInterest(""))
              }
              className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-950/60 border border-slate-700 hover:bg-slate-800 rounded-xl inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        {/* Projects & Certifications */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300">Projects</div>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {projects.map((p) => (
                <li
                  key={p}
                  className="flex items-start justify-between gap-2 py-1 border-b border-slate-800"
                >
                  <span>{p}</span>
                  <button
                    type="button"
                    onClick={() => setProjects(projects.filter((item) => item !== p))}
                    className="text-slate-500 hover:text-slate-200 shrink-0 cursor-pointer"
                    aria-label={`Remove ${p}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newProject}
                onChange={(e) => setNewProject(e.target.value)}
                placeholder="Add project + GitHub link"
                className="flex-1 px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() =>
                  addUniqueItem(newProject, projects, setProjects, () => setNewProject(""))
                }
                className="px-2.5 py-1.5 text-xs text-slate-200 bg-slate-950/60 border border-slate-700 rounded-xl hover:bg-slate-800 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300">Certifications</div>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {certifications.map((c) => (
                <li
                  key={c}
                  className="flex items-start justify-between gap-2 py-1 border-b border-slate-800"
                >
                  <span>{c}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setCertifications(certifications.filter((item) => item !== c))
                    }
                    className="text-slate-500 hover:text-slate-200 shrink-0 cursor-pointer"
                    aria-label={`Remove ${c}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newCert}
                onChange={(e) => setNewCert(e.target.value)}
                placeholder="Add certification"
                className="flex-1 px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() =>
                  addUniqueItem(newCert, certifications, setCertifications, () => setNewCert(""))
                }
                className="px-2.5 py-1.5 text-xs text-slate-200 bg-slate-950/60 border border-slate-700 rounded-xl hover:bg-slate-800 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        {formError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
          {saveSuccess ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="w-4 h-4" /> Profile saved &amp; recommendations updated
            </span>
          ) : (
            <span className="text-xs text-slate-400">
              Saving updates rankings and opens Recommendations
            </span>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => handleSaveProfile(e, false)}
              className="px-4 py-2 text-xs font-semibold text-slate-200 border border-slate-700 bg-slate-950/60 hover:bg-slate-800 rounded-xl cursor-pointer"
            >
              Save Only
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-colors cursor-pointer"
            >
              Save &amp; View Recommendations
            </button>
          </div>
        </div>
      </form>

      {/* Right 5 Cols: CV Score, Resume & Cover Letter Upload & NLP Extraction */}
      <div className="lg:col-span-5 space-y-6">
        {/* CV Score Card (0-100) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-100">
                CV Completeness &amp; Quality Score
              </h2>
              <p className="text-xs text-slate-400">
                Based on resume upload, skills, projects, achievements &amp; length
              </p>
            </div>
            <div className="text-2xl font-display font-bold font-mono tabular-nums text-indigo-400">
              {cvAnalysis.score}/100
            </div>
          </div>

          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                cvAnalysis.score >= 80
                  ? "bg-emerald-500"
                  : cvAnalysis.score >= 55
                  ? "bg-indigo-500"
                  : "bg-amber-500"
              }`}
              style={{ width: `${cvAnalysis.score}%` }}
            />
          </div>

          {cvAnalysis.suggestions.length > 0 && (
            <div className="pt-2 space-y-1.5">
              <div className="text-xs font-semibold text-slate-200">Actionable CV Suggestions</div>
              <ul className="text-xs text-slate-400 space-y-1 list-disc pl-4">
                {cvAnalysis.suggestions.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Resume & Cover Letter Upload Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-display font-semibold text-slate-100">
                Resume &amp; Cover Letter Upload
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Max 5 MB · PDF (with OCR support), Word (.docx), or TXT. Edit extracted items before
                applying.
              </p>
            </div>
            {resumeFileName && (
              <button
                type="button"
                onClick={handleDeleteResume}
                className="text-xs font-medium text-red-400 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                title="Remove uploaded resume"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete CV
              </button>
            )}
          </div>

          <label
            htmlFor="resume-file-input"
            className="block border border-dashed border-slate-700 hover:border-indigo-500 rounded-xl p-5 text-center cursor-pointer transition-colors bg-slate-950/60"
          >
            <Upload className="w-6 h-6 text-indigo-400 mx-auto mb-2" />
            <div className="text-sm font-medium text-slate-100">
              {selectedFile
                ? selectedFile.name
                : resumeFileName
                ? `On file: ${resumeFileName} (click to replace)`
                : "Choose PDF, Word (.docx), or TXT resume"}
            </div>
            <div className="text-xs text-slate-400 mt-1">Maximum file size: 5 MB</div>
            <input
              id="resume-file-input"
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={(e) => handleResumeFileSelect(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="cover-letter-input"
                className="block text-xs font-medium text-slate-300"
              >
                Cover Letter (Text or Upload File)
              </label>
              <label
                htmlFor="cover-letter-file"
                className="text-xs font-semibold text-indigo-400 hover:underline cursor-pointer"
              >
                {coverLetterFileName ? `File: ${coverLetterFileName}` : "Attach PDF/TXT"}
                <input
                  id="cover-letter-file"
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => handleCoverLetterFileSelect(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            </div>
            <textarea
              id="cover-letter-input"
              rows={3}
              value={coverLetterText}
              onChange={(e) => setCoverLetterText(e.target.value)}
              placeholder="Paste your cover letter or key project highlights..."
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {parseError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{parseError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={parsing}
            onClick={handleParseResume}
            className="w-full py-2.5 px-4 text-sm font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-60 rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-indigo-400" />
            {parsing ? "Extracting skills & running AI OCR..." : "Extract Skills & Analyze CV"}
          </button>

          {/* Review / Edit / Remove extracted items before confirming (Req 3.5) */}
          {extraction && (
            <div className="pt-4 border-t border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-100">
                  Review Extracted Items (remove any before confirming)
                </span>
                <span className="text-xs text-indigo-400 font-medium">
                  Goal: {extraction.suggestedCareerGoal}
                </span>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-1.5">Skills detected</div>
                <div className="flex flex-wrap gap-1.5">
                  {editableExtractedSkills.map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() =>
                        setEditableExtractedSkills(
                          editableExtractedSkills.filter((item) => item !== sk)
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/25 rounded-lg cursor-pointer"
                    >
                      <span>{sk}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                  {editableExtractedSkills.length === 0 && (
                    <span className="text-xs text-slate-500">No skills selected</span>
                  )}
                </div>
              </div>

              {editableExtractedCerts.length > 0 && (
                <div>
                  <div className="text-xs text-slate-400 mb-1.5">Certifications</div>
                  <div className="flex flex-wrap gap-1.5">
                    {editableExtractedCerts.map((cert) => (
                      <button
                        key={cert}
                        type="button"
                        onClick={() =>
                          setEditableExtractedCerts(
                            editableExtractedCerts.filter((c) => c !== cert)
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 rounded-lg cursor-pointer"
                      >
                        <span>{cert}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {editableExtractedExp.length > 0 && (
                <div>
                  <div className="text-xs text-slate-400 mb-1">Experience</div>
                  <ul className="text-xs text-slate-300 space-y-1">
                    {editableExtractedExp.map((item) => (
                      <li key={item} className="flex items-center justify-between gap-2">
                        <span>• {item}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditableExtractedExp(
                              editableExtractedExp.filter((x) => x !== item)
                            )
                          }
                          className="text-slate-500 hover:text-red-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {editableExtractedProjects.length > 0 && (
                <div>
                  <div className="text-xs text-slate-400 mb-1">Projects</div>
                  <ul className="text-xs text-slate-300 space-y-1">
                    {editableExtractedProjects.map((item) => (
                      <li key={item} className="flex items-center justify-between gap-2">
                        <span>• {item}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditableExtractedProjects(
                              editableExtractedProjects.filter((x) => x !== item)
                            )
                          }
                          className="text-slate-500 hover:text-red-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {extraction.cvFeedback.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-amber-300 mb-1">
                    AI CV Employability Suggestions
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
                    {extraction.cvFeedback.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={handleApplyExtraction}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                Confirm &amp; Apply Extracted Items to Profile
              </button>
            </div>
          )}
        </div>

        {/* Saved AI CV Feedback if present */}
        {student.cvFeedback && student.cvFeedback.length > 0 && !extraction && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2">
            <h3 className="text-sm font-display font-semibold text-slate-100">
              Latest AI CV Feedback
            </h3>
            <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-4">
              {student.cvFeedback.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
