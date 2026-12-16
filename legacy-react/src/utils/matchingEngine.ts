import type {
  Application,
  CareerGoalBlueprint,
  Internship,
  MatchBreakdown,
  MatchingSettings,
  SkillLevel,
  StudentProfile,
} from "../types";

export const DEFAULT_MATCHING_SETTINGS: MatchingSettings = {
  skillWeight: 70,
  interestWeight: 20,
  cgpaWeight: 10,
  minMatchThreshold: 40,
};

export const CAREER_GOAL_BLUEPRINTS: CareerGoalBlueprint[] = [
  {
    goal: "Machine Learning Engineer",
    requiredSkills: ["Python", "Machine Learning", "SQL", "Deep Learning", "TensorFlow"],
    domainKeywords: ["ai", "artificial intelligence", "machine learning", "ml", "deep learning"],
  },
  {
    goal: "Frontend Web Developer",
    requiredSkills: ["HTML", "CSS", "JavaScript", "React", "TypeScript"],
    domainKeywords: ["web", "frontend", "ui", "react", "javascript"],
  },
  {
    goal: "Data & Analytics Intern",
    requiredSkills: ["Python", "SQL", "Statistics", "Data Visualization", "Pandas"],
    domainKeywords: ["data", "analytics", "sql", "statistics", "bi"],
  },
  {
    goal: "Full-Stack Software Engineer",
    requiredSkills: ["HTML", "CSS", "JavaScript", "React", "Node.js", "SQL"],
    domainKeywords: ["full-stack", "software", "web", "backend", "api"],
  },
];

export const DEFAULT_STANDARD_SKILLS: string[] = [
  "Python",
  "HTML",
  "CSS",
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "SQL",
  "Machine Learning",
  "Deep Learning",
  "TensorFlow",
  "PyTorch",
  "Statistics",
  "Pandas",
  "Data Visualization",
  "Git",
  "Docker",
  "Figma",
  "REST APIs",
  "Java",
];

export const DEFAULT_SKILL_SYNONYMS: Record<string, string> = {
  js: "JavaScript",
  ts: "TypeScript",
  py: "Python",
  ml: "Machine Learning",
  dl: "Deep Learning",
  reactjs: "React",
  "react.js": "React",
  nodejs: "Node.js",
  postgres: "SQL",
  mysql: "SQL",
};

const LEVEL_RANK: Record<SkillLevel, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

export function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function resolveSkillSynonym(
  rawSkill: string,
  synonyms: Record<string, string> = DEFAULT_SKILL_SYNONYMS,
  standardSkills: string[] = DEFAULT_STANDARD_SKILLS
): string {
  const clean = rawSkill.trim();
  const lower = clean.toLowerCase();
  if (synonyms[lower]) return synonyms[lower];
  const exact = standardSkills.find((s) => s.toLowerCase() === lower);
  return exact ?? clean;
}

export function findClosestStandardSkill(
  rawSkill: string,
  standardSkills: string[] = DEFAULT_STANDARD_SKILLS
): string | null {
  const q = normalizeSkill(rawSkill);
  if (!q) return null;
  const partial = standardSkills.find(
    (s) => s.toLowerCase().includes(q) || q.includes(s.toLowerCase())
  );
  if (partial) return partial;

  // Simple Levenshtein / character overlap check for typo recovery
  let best: string | null = null;
  let bestScore = 0;
  for (const candidate of standardSkills) {
    const c = candidate.toLowerCase();
    let shared = 0;
    for (const ch of new Set(q)) {
      if (c.includes(ch)) shared += 1;
    }
    const sim = shared / Math.max(q.length, c.length);
    if (sim >= 0.6 && sim > bestScore) {
      bestScore = sim;
      best = candidate;
    }
  }
  return best;
}

export function computeMatch(
  student: StudentProfile,
  internship: Internship,
  studentApplications: Application[] = [],
  settings: MatchingSettings = DEFAULT_MATCHING_SETTINGS,
  allInternships: Internship[] = [],
  savedInternshipIds: string[] = [],
  synonyms: Record<string, string> = DEFAULT_SKILL_SYNONYMS
): MatchBreakdown {
  const normalizedStudentSkills = new Map<string, SkillLevel>();
  for (const sk of student.skills) {
    const canonical = normalizeSkill(resolveSkillSynonym(sk, synonyms));
    const level = student.skillLevels?.[sk] ?? "Intermediate";
    normalizedStudentSkills.set(canonical, level);
  }

  const minLevel = internship.minSkillLevel ?? "Beginner";
  const minRank = LEVEL_RANK[minLevel];

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  let requiredEarned = 0;

  for (const req of internship.requiredSkills) {
    const key = normalizeSkill(resolveSkillSynonym(req, synonyms));
    const studentLevel = normalizedStudentSkills.get(key);
    if (studentLevel) {
      matchedSkills.push(req);
      // Skill below requested level counts partially (0.65), meeting/exceeding counts 1.0
      requiredEarned += LEVEL_RANK[studentLevel] >= minRank ? 1 : 0.65;
    } else {
      missingSkills.push(req);
    }
  }

  const preferredSkills = internship.preferredSkills ?? [];
  const matchedPreferredSkills: string[] = [];
  const missingPreferredSkills: string[] = [];
  let preferredEarned = 0;

  for (const pref of preferredSkills) {
    const key = normalizeSkill(resolveSkillSynonym(pref, synonyms));
    const studentLevel = normalizedStudentSkills.get(key);
    if (studentLevel) {
      matchedPreferredSkills.push(pref);
      preferredEarned += 0.5;
    } else {
      missingPreferredSkills.push(pref);
    }
  }

  const totalRequiredWeight = internship.requiredSkills.length + preferredSkills.length * 0.5;
  const skillRatio =
    totalRequiredWeight > 0
      ? Math.min(1, (requiredEarned + preferredEarned) / totalRequiredWeight)
      : 1;
  const pureSkillPct = Math.round(
    (matchedSkills.length / Math.max(internship.requiredSkills.length, 1)) * 100
  );

  const interestBlob = [...student.interests, student.careerGoal].join(" ").toLowerCase();
  const domainTokens = internship.domain.toLowerCase().split(/\s+/);
  const titleTokens = internship.title.toLowerCase().split(/\s+/);
  const descLower = internship.description.toLowerCase();
  const interestMatched =
    domainTokens.some((tok) => tok.length > 1 && interestBlob.includes(tok)) ||
    titleTokens.some((tok) => tok.length > 2 && interestBlob.includes(tok)) ||
    student.interests.some((int) => descLower.includes(int.toLowerCase())) ||
    (internship.domain.toLowerCase().includes("artificial intelligence") &&
      (interestBlob.includes("ai") || interestBlob.includes("machine learning")));

  const cgpaQualified = student.cgpa >= internship.minCgpa;

  const mustHaveList = internship.mustHaveSkills ?? [];
  const missingMustHave = mustHaveList.filter(
    (m) => !normalizedStudentSkills.has(normalizeSkill(resolveSkillSynonym(m, synonyms)))
  );

  let eligible = true;
  let eligibilityReason: string | undefined;
  if (!cgpaQualified) {
    eligible = false;
    eligibilityReason = `Requires minimum CGPA ${internship.minCgpa.toFixed(2)} (yours is ${student.cgpa.toFixed(2)})`;
  } else if (missingMustHave.length > 0) {
    eligible = false;
    eligibilityReason = `Missing must-have skill${missingMustHave.length > 1 ? "s" : ""}: ${missingMustHave.join(", ")}`;
  }

  // Formula: skillWeight% * skillRatio + interestWeight% * interestMatch + cgpaWeight% * (CGPA / 4.00)
  const totalW = Math.max(
    1,
    settings.skillWeight + settings.interestWeight + settings.cgpaWeight
  );
  const wSkill = (settings.skillWeight / totalW) * 100;
  const wInterest = (settings.interestWeight / totalW) * 100;
  const wCgpa = (settings.cgpaWeight / totalW) * 100;

  const skillPts = skillRatio * wSkill;
  const interestPts = interestMatched ? wInterest : 0;
  const cgpaPts = Math.min(1, Math.max(0, student.cgpa / 4.0)) * wCgpa;

  // Slight similarity boost (+3 max) if student previously saved or applied to same domain
  const engagedDomains = new Set<string>();
  for (const app of studentApplications) {
    const related = allInternships.find((i) => i.id === app.internshipId);
    if (related) engagedDomains.add(related.domain.toLowerCase());
  }
  for (const sid of savedInternshipIds) {
    const related = allInternships.find((i) => i.id === sid);
    if (related) engagedDomains.add(related.domain.toLowerCase());
  }
  const historyBonus = engagedDomains.has(internship.domain.toLowerCase()) ? 3 : 0;

  const rawScore = skillPts + interestPts + cgpaPts + historyBonus;
  const matchScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  const parts: string[] = [
    `${matchedSkills.length} of ${internship.requiredSkills.length} required skills`,
  ];
  if (interestMatched) {
    parts.push(`fits your interest in ${internship.domain}`);
  } else if (!cgpaQualified) {
    parts.push(`min CGPA ${internship.minCgpa.toFixed(2)}`);
  }

  return {
    matchScore,
    pureSkillPct,
    matchedSkills,
    missingSkills,
    matchedPreferredSkills,
    missingPreferredSkills,
    interestMatched,
    cgpaQualified,
    eligible,
    eligibilityReason,
    explanation: parts.join(" · "),
  };
}

export function computeProfileStrength(student: StudentProfile): {
  percentage: number;
  missingTips: string[];
} {
  let score = 0;
  const missingTips: string[] = [];

  if (student.name.trim() && student.university.trim() && student.department.trim()) {
    score += 20;
  } else {
    missingTips.push("Complete university & department details");
  }

  if (student.cgpa > 0) {
    score += 10;
  } else {
    missingTips.push("Add your current CGPA");
  }

  if (student.skills.length >= 4) {
    score += 22;
  } else if (student.skills.length > 0) {
    score += 11;
    missingTips.push("Add at least 4 core skills");
  } else {
    missingTips.push("List your technical skills");
  }

  if (student.projects.length > 0) {
    score += 14;
  } else {
    missingTips.push("Add a portfolio or academic project");
  }

  if (student.certifications.length > 0) {
    score += 10;
  } else {
    missingTips.push("Add certifications to boost recruiter trust");
  }

  if (student.resumeFileName) {
    score += 12;
  } else {
    missingTips.push("Upload a PDF or Word resume");
  }

  if (student.careerGoal.trim()) {
    score += 6;
  } else {
    missingTips.push("Select a target career goal");
  }

  if (student.coverLetterText && student.coverLetterText.trim().length > 20) {
    score += 6;
  } else {
    missingTips.push("Include a cover letter summary");
  }

  return {
    percentage: Math.min(100, score),
    missingTips,
  };
}

export function computeCvScore(student: StudentProfile): {
  score: number;
  suggestions: string[];
} {
  let score = 0;
  const suggestions: string[] = [];

  if (student.resumeFileName) {
    score += 25;
  } else {
    suggestions.push("Upload a PDF or Word (.docx) resume file (max 5 MB).");
  }

  if (student.skills.length >= 5) {
    score += 20;
  } else if (student.skills.length >= 2) {
    score += 12;
    suggestions.push("Include at least 5 relevant technical skills with proficiency levels.");
  } else {
    suggestions.push("Add technical skills extracted from your coursework or projects.");
  }

  if (student.projects.length >= 2) {
    score += 20;
  } else if (student.projects.length === 1) {
    score += 12;
    suggestions.push("Add a second project with measurable outcomes or a GitHub link.");
  } else {
    suggestions.push("Add portfolio projects and include a GitHub link.");
  }

  if (student.experience.length >= 1) {
    score += 15;
  } else {
    suggestions.push("List lab assistant, volunteer, or freelance experience with impact metrics.");
  }

  if (student.certifications.length >= 1) {
    score += 10;
  } else {
    suggestions.push("Add verified certifications to strengthen recruiter confidence.");
  }

  const coverLen = student.coverLetterText?.trim().length ?? 0;
  if (coverLen >= 80) {
    score += 10;
  } else {
    score += coverLen > 0 ? 5 : 0;
    suggestions.push("Write or upload a concise cover letter highlighting career motivation.");
  }

  const hasGithub = [...student.projects, student.coverLetterText ?? ""].some((text) =>
    text.toLowerCase().includes("github")
  );
  if (!hasGithub) {
    suggestions.push("Add a GitHub repository or portfolio URL to demonstrate code quality.");
  }

  return {
    score: Math.min(100, score),
    suggestions: Array.from(new Set(suggestions)).slice(0, 4),
  };
}

export function computeDemandedSkills(internships: Internship[]): Array<{
  skill: string;
  count: number;
  totalOpen: number;
}> {
  const openInternships = internships.filter((i) => i.status === "Open" && !i.hiddenByAdmin);
  const counts = new Map<string, { display: string; count: number }>();

  for (const job of openInternships) {
    const seenInJob = new Set<string>();
    for (const skill of job.requiredSkills) {
      const key = normalizeSkill(skill);
      if (seenInJob.has(key)) continue;
      seenInJob.add(key);
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { display: skill, count: 1 });
      }
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.display.localeCompare(b.display))
    .slice(0, 6)
    .map((entry) => ({
      skill: entry.display,
      count: entry.count,
      totalOpen: openInternships.length,
    }));
}

export function computeSkillGapForGoal(
  student: StudentProfile,
  goalName: string,
  blueprints: CareerGoalBlueprint[] = CAREER_GOAL_BLUEPRINTS
): {
  goal: string;
  requiredSkills: string[];
  haveSkills: string[];
  missingSkills: string[];
  coveragePct: number;
} {
  const blueprint =
    blueprints.find((b) => b.goal === goalName) ??
    blueprints[0] ??
    CAREER_GOAL_BLUEPRINTS[0];

  const studentSet = new Set(student.skills.map(normalizeSkill));
  const haveSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of blueprint.requiredSkills) {
    if (studentSet.has(normalizeSkill(req))) {
      haveSkills.push(req);
    } else {
      missingSkills.push(req);
    }
  }

  const coveragePct = Math.round(
    (haveSkills.length / Math.max(blueprint.requiredSkills.length, 1)) * 100
  );

  return {
    goal: blueprint.goal,
    requiredSkills: blueprint.requiredSkills,
    haveSkills,
    missingSkills,
    coveragePct,
  };
}
