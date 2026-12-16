import type { AppState, CareerGoalBlueprint, LearningPathItem } from "../types";
import {
  CAREER_GOAL_BLUEPRINTS,
  DEFAULT_MATCHING_SETTINGS,
  DEFAULT_SKILL_SYNONYMS,
  DEFAULT_STANDARD_SKILLS,
} from "../utils/matchingEngine";

const STORAGE_KEY = "internmatch_workspace_state_v2";

export function buildDefaultLearningPath(
  goalName: string,
  studentSkills: string[],
  blueprints: CareerGoalBlueprint[] = CAREER_GOAL_BLUEPRINTS
): LearningPathItem[] {
  const blueprint =
    blueprints.find((b) => b.goal === goalName) ??
    blueprints[0] ??
    CAREER_GOAL_BLUEPRINTS[0];

  const skillSet = new Set(studentSkills.map((s) => s.trim().toLowerCase()));
  const steps: LearningPathItem[] = blueprint.requiredSkills.map((skill, idx) => ({
    id: `step-${idx + 1}`,
    skill,
    stepType: "Skill",
    status: skillSet.has(skill.toLowerCase()) ? "Done" : "To do",
  }));

  steps.push(
    {
      id: "step-portfolio",
      skill: "Portfolio project",
      stepType: "Milestone",
      status: "To do",
    },
    {
      id: "step-internship",
      skill: "Internship",
      stepType: "Milestone",
      status: "To do",
    }
  );

  return steps;
}

export const INITIAL_APP_STATE: AppState = {
  activeStudentId: "stu-jannatul",
  students: [
    {
      id: "stu-jannatul",
      name: "Jannatul Emu",
      initials: "JE",
      email: "jannatul.emu@iubat.edu",
      emailVerified: true,
      university: "IUBAT",
      department: "CSE",
      cgpa: 3.75,
      skills: ["Python", "HTML", "CSS", "JavaScript", "Machine Learning"],
      skillLevels: {
        Python: "Advanced",
        HTML: "Advanced",
        CSS: "Intermediate",
        JavaScript: "Intermediate",
        "Machine Learning": "Intermediate",
      },
      projects: [
        "Academic Grade & Attendance Tracker (github.com/jannatul/grade-tracker)",
        "Student Sentiment Classifier (Python, Machine Learning)",
      ],
      certifications: ["Python for Data Science", "Responsive Web Design"],
      experience: ["Undergraduate Lab Peer Mentor — IUBAT CSE"],
      interests: ["Artificial Intelligence", "Web Development"],
      careerGoal: "Machine Learning Engineer",
      resumeFileName: "Jannatul_Emu_CV.pdf",
      coverLetterText:
        "CSE undergraduate passionate about applied machine learning, data pipelines, and building accessible software products.",
      cvScore: 86,
      hiddenInternshipIds: [],
      emailNotificationsEnabled: true,
      verified: true,
      joinedAt: "2026-10-12",
    },
    {
      id: "stu-nusrat",
      name: "Nusrat Jahan",
      initials: "NU",
      email: "nusrat.jahan@iubat.edu",
      emailVerified: true,
      university: "IUBAT",
      department: "CSE",
      cgpa: 3.9,
      skills: ["Python", "Machine Learning", "Statistics", "SQL"],
      skillLevels: {
        Python: "Advanced",
        "Machine Learning": "Advanced",
        Statistics: "Advanced",
        SQL: "Intermediate",
      },
      projects: [
        "Medical Image Classifier using CNNs (Python, ML)",
        "Campus Placement Analytics Dashboard (SQL, Statistics)",
      ],
      certifications: ["Supervised Machine Learning Specialization", "Applied Statistics with Python"],
      experience: ["AI Research Assistant Volunteer — DataVision Lab"],
      interests: ["Artificial Intelligence", "Data Science"],
      careerGoal: "Machine Learning Engineer",
      resumeFileName: "Nusrat_Jahan_CV.pdf",
      coverLetterText: "Passionate about applied machine learning research and statistical modeling.",
      cvScore: 92,
      hiddenInternshipIds: [],
      emailNotificationsEnabled: true,
      verified: true,
      joinedAt: "2026-10-08",
    },
    {
      id: "stu-rafi",
      name: "Rafi Ahmed",
      initials: "RA",
      email: "rafi.ahmed@iubat.edu",
      emailVerified: true,
      university: "IUBAT",
      department: "CSE",
      cgpa: 3.4,
      skills: ["HTML", "CSS", "JavaScript", "React", "TypeScript"],
      skillLevels: {
        HTML: "Advanced",
        CSS: "Advanced",
        JavaScript: "Advanced",
        React: "Intermediate",
        TypeScript: "Beginner",
      },
      projects: [
        "E-Learning Course Portal (React, TypeScript, CSS)",
        "Real-Time Task Board (JavaScript, HTML)",
      ],
      certifications: ["Meta Front-End Developer Certificate"],
      experience: ["Freelance Frontend Developer — Local Startup"],
      interests: ["Web Development", "UI Engineering"],
      careerGoal: "Frontend Web Developer",
      resumeFileName: "Rafi_Ahmed_Frontend_Resume.pdf",
      cvScore: 80,
      hiddenInternshipIds: [],
      emailNotificationsEnabled: true,
      verified: true,
      joinedAt: "2026-10-14",
    },
    {
      id: "stu-tanvir",
      name: "Tanvir Hasan",
      initials: "TH",
      email: "tanvir.hasan@iubat.edu",
      emailVerified: true,
      university: "IUBAT",
      department: "CSE",
      cgpa: 3.55,
      skills: ["Python", "SQL", "Statistics", "Pandas"],
      skillLevels: {
        Python: "Intermediate",
        SQL: "Advanced",
        Statistics: "Intermediate",
        Pandas: "Intermediate",
      },
      projects: ["Retail Demand Forecasting Pipeline (Python, SQL)"],
      certifications: ["Google Data Analytics Certificate"],
      experience: ["Data Operations Intern — City Logistics"],
      interests: ["Data Science", "Analytics"],
      careerGoal: "Data & Analytics Intern",
      resumeFileName: "Tanvir_Hasan_Resume.pdf",
      cvScore: 78,
      hiddenInternshipIds: [],
      emailNotificationsEnabled: true,
      verified: true,
      joinedAt: "2026-10-19",
    },
  ],
  companies: [
    {
      id: "comp-iubat",
      name: "IUBAT Lab",
      initials: "IL",
      industry: "Academic AI Research",
      location: "Dhaka · Hybrid",
      website: "https://iubat.edu",
      contactName: "Dr. Farhana Rahman",
      email: "lab@iubat.edu",
      verified: true,
      status: "Active",
    },
    {
      id: "comp-neurobyte",
      name: "Neurobyte",
      initials: "NB",
      industry: "Applied AI & Deep Learning",
      location: "Remote",
      website: "https://neurobyte.example.com",
      contactName: "Arman Karim",
      email: "recruiting@neurobyte.example.com",
      verified: true,
      status: "Active",
    },
    {
      id: "comp-pixelnest",
      name: "PixelNest",
      initials: "PN",
      industry: "Web Product Studio",
      location: "Dhaka · On-site",
      website: "https://pixelnest.example.com",
      contactName: "Nadia Chowdhury",
      email: "hr@pixelnest.example.com",
      verified: true,
      status: "Active",
    },
    {
      id: "comp-databridge",
      name: "DataBridge",
      initials: "DB",
      industry: "Enterprise Data Analytics",
      location: "Hybrid",
      website: "https://databridge.example.com",
      contactName: "Mahmudul Hasan",
      email: "careers@databridge.example.com",
      verified: true,
      status: "Active",
    },
    {
      id: "comp-cloudspark",
      name: "CloudSpark Systems",
      initials: "CS",
      industry: "Cloud & DevOps Engineering",
      location: "Dhaka · Remote",
      website: "https://cloudspark.example.com",
      contactName: "Sadia Rahman",
      email: "hr@cloudspark.example.com",
      phone: "+880 1711-000412",
      address: "Banani, Dhaka 1213",
      registrationNumber: "REG-2026-8841",
      description:
        "Cloud infrastructure and CI/CD automation studio onboarding software and DevOps interns.",
      verified: false,
      status: "Pending",
    },
  ],
  internships: [
    {
      id: "int-ml-research",
      companyId: "comp-iubat",
      companyName: "IUBAT Lab",
      companyInitials: "IL",
      title: "ML Research Assistant",
      domain: "Artificial Intelligence",
      duration: "4 months",
      location: "Hybrid",
      stipend: "$350 / month",
      minCgpa: 3.5,
      requiredSkills: ["Python", "Machine Learning", "Statistics"],
      preferredSkills: ["SQL", "Pandas"],
      minSkillLevel: "Intermediate",
      mustHaveSkills: ["Python"],
      maxApplicants: 15,
      deadline: "2026-12-28",
      description:
        "Assist faculty researchers with data preprocessing, baseline ML model benchmarking, and statistical evaluation of student employability datasets.",
      status: "Open",
      postedAt: "2026-11-28",
    },
    {
      id: "int-ai-intern",
      companyId: "comp-neurobyte",
      companyName: "Neurobyte",
      companyInitials: "NB",
      title: "AI Intern",
      domain: "Artificial Intelligence",
      duration: "3 months",
      location: "Remote",
      stipend: "$450 / month",
      minCgpa: 3.4,
      requiredSkills: ["Python", "Machine Learning", "Deep Learning", "TensorFlow"],
      preferredSkills: ["Git"],
      minSkillLevel: "Intermediate",
      mustHaveSkills: ["Python"],
      maxApplicants: 20,
      deadline: "2026-12-30",
      description:
        "Build and fine-tune neural network pipelines for document understanding and smart recommendation workflows alongside senior ML engineers.",
      status: "Open",
      postedAt: "2026-12-01",
    },
    {
      id: "int-web-dev",
      companyId: "comp-pixelnest",
      companyName: "PixelNest",
      companyInitials: "PN",
      title: "Web Developer Intern",
      domain: "Web Development",
      duration: "3 months",
      location: "On-site",
      stipend: "$300 / month",
      minCgpa: 3.0,
      requiredSkills: ["HTML", "CSS", "JavaScript", "React"],
      preferredSkills: ["TypeScript", "Figma"],
      minSkillLevel: "Beginner",
      mustHaveSkills: ["JavaScript"],
      maxApplicants: 25,
      deadline: "2027-01-10",
      description:
        "Collaborate with product designers to ship responsive web interfaces, reusable React components, and accessible user dashboards.",
      status: "Open",
      postedAt: "2026-12-03",
    },
    {
      id: "int-data-sql",
      companyId: "comp-databridge",
      companyName: "DataBridge",
      companyInitials: "DB",
      title: "Data & SQL Analyst Intern",
      domain: "Data Science",
      duration: "3 months",
      location: "Hybrid",
      stipend: "$380 / month",
      minCgpa: 3.2,
      requiredSkills: ["Python", "SQL", "Statistics"],
      preferredSkills: ["Data Visualization", "Pandas"],
      minSkillLevel: "Intermediate",
      mustHaveSkills: ["SQL"],
      maxApplicants: 12,
      deadline: "2026-12-22",
      description:
        "Write clean analytical SQL queries, automate weekly Python reporting scripts, and partner with product managers on cohort metrics.",
      status: "Open",
      postedAt: "2026-12-05",
    },
  ],
  applications: [
    {
      id: "app-1",
      internshipId: "int-ml-research",
      studentId: "stu-jannatul",
      status: "Applied",
      appliedAt: "2026-12-08",
      updatedAt: "2026-12-08",
      matchScoreAtApply: 76,
      coverNote: "Interested in applying Python and Machine Learning coursework to campus AI research.",
      statusHistory: [{ status: "Applied", changedAt: "2026-12-08" }],
    },
    {
      id: "app-2",
      internshipId: "int-ml-research",
      studentId: "stu-nusrat",
      status: "Shortlisted",
      appliedAt: "2026-12-06",
      updatedAt: "2026-12-10",
      matchScoreAtApply: 96,
      coverNote: "Published undergraduate NLP project and completed Applied Statistics coursework.",
      statusHistory: [
        { status: "Applied", changedAt: "2026-12-06" },
        { status: "Under review", changedAt: "2026-12-08" },
        { status: "Shortlisted", changedAt: "2026-12-10" },
      ],
    },
    {
      id: "app-3",
      internshipId: "int-web-dev",
      studentId: "stu-rafi",
      status: "Under review",
      appliedAt: "2026-12-07",
      updatedAt: "2026-12-09",
      matchScoreAtApply: 94,
      coverNote: "Built two React production interfaces with full responsive support.",
      statusHistory: [
        { status: "Applied", changedAt: "2026-12-07" },
        { status: "Under review", changedAt: "2026-12-09" },
      ],
    },
    {
      id: "app-4",
      internshipId: "int-ai-intern",
      studentId: "stu-nusrat",
      status: "Applied",
      appliedAt: "2026-12-09",
      updatedAt: "2026-12-09",
      matchScoreAtApply: 68,
      coverNote: "Eager to expand into TensorFlow production workflows.",
      statusHistory: [{ status: "Applied", changedAt: "2026-12-09" }],
    },
  ],
  savedInternshipIds: ["int-ai-intern"],
  learningPaths: {
    "stu-jannatul": buildDefaultLearningPath("Machine Learning Engineer", [
      "Python",
      "HTML",
      "CSS",
      "JavaScript",
      "Machine Learning",
    ]),
  },
  messages: [
    {
      id: "msg-1",
      studentId: "stu-jannatul",
      companyId: "comp-iubat",
      senderName: "Dr. Farhana Rahman",
      senderRole: "Recruiter",
      companyName: "IUBAT Lab",
      subject: "Application received — ML Research Assistant",
      body: "Hi Jannatul, thank you for applying to the ML Research Assistant role. Your Python and Machine Learning background is under review by the research committee.",
      sentAt: "2026-12-08",
      read: false,
    },
    {
      id: "msg-2",
      studentId: "stu-jannatul",
      senderName: "InternMatch Advisor",
      senderRole: "System",
      companyName: "Career Engine",
      subject: "Deadline reminder & tip for ML Research Assistant",
      body: "Adding Statistics to your verified skillset raises your match score for IUBAT Lab and unlocks 100% skill coverage.",
      sentAt: "2026-12-09",
      read: true,
    },
  ],
  activities: [
    {
      id: "act-1",
      actor: "Jannatul Emu",
      role: "student",
      action: "Applied for internship",
      target: "ML Research Assistant · IUBAT Lab",
      timestamp: "2026-12-08 10:15",
    },
    {
      id: "act-2",
      actor: "IUBAT Lab",
      role: "recruiter",
      action: "Shortlisted candidate",
      target: "Nusrat Jahan (96% match)",
      timestamp: "2026-12-10 14:30",
    },
    {
      id: "act-3",
      actor: "PixelNest",
      role: "recruiter",
      action: "Moved applicant to Under review",
      target: "Rafi Ahmed · Web Developer Intern",
      timestamp: "2026-12-09 16:40",
    },
    {
      id: "act-4",
      actor: "DataBridge",
      role: "recruiter",
      action: "Published new internship",
      target: "Data & SQL Analyst Intern",
      timestamp: "2026-12-05 09:00",
    },
  ],
  matchingSettings: DEFAULT_MATCHING_SETTINGS,
  standardSkills: DEFAULT_STANDARD_SKILLS,
  skillSynonyms: DEFAULT_SKILL_SYNONYMS,
  pendingSkillRequests: [
    {
      id: "req-1",
      skillName: "FastAPI",
      requestedByStudentId: "stu-rafi",
      requestedByName: "Rafi Ahmed",
      requestedAt: "2026-12-11",
    },
  ],
  careerGoals: CAREER_GOAL_BLUEPRINTS,
  learningResources: [
    {
      id: "res-1",
      skill: "SQL",
      title: "SQLBolt Interactive Lessons",
      provider: "SQLBolt",
      url: "https://sqlbolt.com",
    },
    {
      id: "res-2",
      skill: "Deep Learning",
      title: "Deep Learning Specialization",
      provider: "DeepLearning.AI",
      url: "https://www.deeplearning.ai",
    },
    {
      id: "res-3",
      skill: "TensorFlow",
      title: "TensorFlow Core Tutorials",
      provider: "TensorFlow",
      url: "https://www.tensorflow.org/tutorials",
    },
    {
      id: "res-4",
      skill: "Statistics",
      title: "Statistics & Probability Fundamentals",
      provider: "Khan Academy",
      url: "https://www.khanacademy.org/math/statistics-probability",
    },
  ],
  reports: [
    {
      id: "rep-1",
      targetType: "internship",
      targetId: "int-web-dev",
      targetTitle: "Web Developer Intern · PixelNest",
      reportedBy: "Tanvir Hasan",
      reason: "Clarification requested",
      details: "Stipend range says $300/month — please confirm whether travel allowance is included.",
      status: "Open",
      createdAt: "2026-12-11",
    },
  ],
  loginLocks: {},
};

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.students) || !Array.isArray(parsed.internships)) {
      return INITIAL_APP_STATE;
    }
    return {
      ...INITIAL_APP_STATE,
      ...parsed,
      matchingSettings: parsed.matchingSettings ?? INITIAL_APP_STATE.matchingSettings,
      standardSkills: parsed.standardSkills ?? INITIAL_APP_STATE.standardSkills,
      skillSynonyms: parsed.skillSynonyms ?? INITIAL_APP_STATE.skillSynonyms,
      pendingSkillRequests: parsed.pendingSkillRequests ?? INITIAL_APP_STATE.pendingSkillRequests,
      careerGoals: parsed.careerGoals ?? INITIAL_APP_STATE.careerGoals,
      learningResources: parsed.learningResources ?? INITIAL_APP_STATE.learningResources,
      reports: parsed.reports ?? INITIAL_APP_STATE.reports,
      loginLocks: parsed.loginLocks ?? {},
    };
  } catch {
    return INITIAL_APP_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetAppState(): AppState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return INITIAL_APP_STATE;
}
