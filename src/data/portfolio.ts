/** Who Varsha is: identity, education, experience and skills. */

export * from "./projects";
export * from "./certificates";

export interface EducationItem {
  period: string;
  degree: string;
  institution: string;
  score: string;
  note: string;
}

export interface ExperienceItem {
  period: string;
  role: string;
  organization: string;
  detail?: string;
}

export const SITE = {
  name: "Varsha Jairam",
  location: "Pune, Maharashtra, India",
  timeZone: "IST, UTC+5:30",
  working: "Remote or hybrid",
  replies: "Within a day",
  email: "Varsha.98948@gmail.com",
  github: "https://github.com/Varsha-98948",
  linkedin: "https://www.linkedin.com/in/varsha-jairam-6b0738358",
  /** Paste the profile address here and the link appears in the footer, on the contact page and in Aion's answers. */
  leetcode: "https://leetcode.com/u/Varsha98948/",
  resumePdf: "/assets/pdf/Varsha-Jairam-Resume.pdf",
};

export const EDUCATION: EducationItem[] = [
  {
    period: "2025 – Present",
    degree: "B.E. Computer Engineering",
    institution: "Pimpri Chinchwad College of Engineering & Research",
    score: "9.14 CGPA",
    note: "Where ideas started turning into actual projects.",
  },
  {
    period: "2022 – 2025",
    degree: "Diploma in Computer Engineering",
    institution: "Y. B. Patil Polytechnic, Akurdi",
    score: "93.33%",
    note: "The foundation, and a curiosity to understand how things work.",
  },
  {
    period: "2021 – 2022",
    degree: "Secondary School (SSC)",
    institution: "Indira National School",
    score: "86.4%",
    note: "The school years.",
  },
];

export const EXPERIENCE: ExperienceItem[] = [
  {
    period: "January 2027 – Present",
    role: "Software Intern",
    organization: "BMC Helix",
  },
  {
    period: "June 2024 – July 2024",
    role: "Web Development Intern",
    organization: "CodeOpdia Technology",
    detail: "Six weeks of practical web development and real project workflows.",
  },
  {
    period: "January 2024 – February 2024",
    role: "Artificial Intelligence Intern",
    organization: "Academor",
    detail: "Two months in AI, finished with an outstanding performance award and a letter of recommendation.",
  },
];

/** Only the ones with a known date carry one. */
export const LEADERSHIP: (Omit<ExperienceItem, "period"> & { period?: string })[] = [
  {
    role: "Secretary",
    organization: "Computer Club",
    detail: "Organised technical events and student initiatives.",
  },
  {
    role: "Problem Statement Team Member",
    organization: "RoboHawk",
  },
  {
    period: "2024",
    role: "Volunteer",
    organization: "Engineer's Day Tech Fiesta, ISTE",
  },
  {
    period: "2023",
    role: "Volunteer",
    organization: "TEDx Lonavala",
  },
  {
    period: "2023",
    role: "Student Coordinator",
    organization: "Engineer's Day Tech Fiesta",
  },
];

export const SKILL_GROUPS = [
  {
    title: "Languages",
    items: ["Java", "JavaScript", "TypeScript", "Python", "SQL", "C", "C++", "PHP"],
  },
  {
    title: "Interface",
    items: ["React", "Next.js", "HTML", "CSS", "Bootstrap", "Tailwind CSS", "Three.js", "Android (Java and XML)"],
  },
  {
    title: "Behind it",
    items: ["Spring Boot", "REST APIs", "PostgreSQL", "MySQL", "Firebase", "Supabase", "SQLite", "OSMDroid"],
  },
  {
    title: "Shipping",
    items: ["Git", "GitHub", "Docker", "Flyway", "Vercel", "Render", "GitHub Pages", "Android Studio", "VS Code"],
  },
  {
    title: "Design and AI",
    items: ["Figma", "ChatGPT", "Claude", "Gemini", "Cursor"],
  },
  {
    title: "Learning next",
    items: ["AWS", "Kubernetes"],
  },
];

/** What each tool is for, in a few words. */
export const SKILL_NOTES: Record<string, string> = {
  React: "Interfaces made of small, reusable parts",
  "Next.js": "React with the backend included",
  Java: "Backend systems and Android apps",
  JavaScript: "Interactive web experiences and APIs",
  Python: "Automation, scripting and AI experiments",
  SQL: "Relational databases and data management",
  PHP: "Older web work",
  HTML: "Responsive interfaces and structure",
  CSS: "Everything that makes a page feel right",
  Bootstrap: "Getting a UI on its feet quickly",
  "Android (Java and XML)": "Native apps, with layouts in XML",
  "Spring Boot": "REST APIs and full-stack backends",
  "REST APIs": "Connecting the interface to what's behind it",
  Firebase: "Authentication and real-time data",
  Supabase: "Backend services and storage",
  Render: "Where backends get deployed",
  Vercel: "Where frontends get deployed",
  Git: "Version control, every day",
  GitHub: "Project workflows and collaboration",
  Figma: "Working a screen out before building it",
  ChatGPT: "AI-assisted development",
  Claude: "AI-assisted development",
  Gemini: "AI-assisted development",
  Cursor: "An editor with AI built in",
  AWS: "On my list to learn properly",
  Kubernetes: "On my list to learn properly",
};

/**
 * One GreenGrid feature, taken apart for the exploded view on its own page.
 * Routes and tables are the real ones from the GreenGrid repository.
 */
export const EXPLODED = {
  project: "greengrid",
  layers: [
    {
      id: "interface",
      title: "What you touch",
      body: "A form that takes a solution, its notes and its complexity. This is the only layer most people ever see, so it gets the most redesigns.",
      tools: "HTML, CSS, Bootstrap, JavaScript",
    },
    {
      id: "api",
      title: "What it asks for",
      body: "A Spring Boot API checks who you are, refuses duplicates and decides what should happen next.",
      tools: "Java, Spring Boot, JWT",
      lines: [
        ["POST", "/api/auth/login"],
        ["GET", "/api/problems/search"],
        ["GET", "/api/dashboard"],
        ["POST", "/api/problems/{id}/revisions"],
        ["POST", "/api/problems/{id}/retry-commit"],
      ],
    },
    {
      id: "data",
      title: "What it remembers",
      body: "Postgres tables with constraints that hold even when two saves arrive together.",
      tools: "PostgreSQL, Flyway, Supabase",
      lines: [
        ["table", "users"],
        ["table", "problems"],
        ["table", "problem_revisions"],
        ["table", "tags"],
        ["table", "friendships"],
      ],
    },
    {
      id: "commit",
      title: "What you keep",
      body: "One commit in a repository you own, with the code, a README and the metadata inside.",
      tools: "GitHub OAuth, GitHub Git Data API",
      lines: [
        ["blob", "solution"],
        ["blob", "README.md"],
        ["blob", "metadata.json"],
        ["ref", "one commit"],
      ],
    },
  ],
} as const;
