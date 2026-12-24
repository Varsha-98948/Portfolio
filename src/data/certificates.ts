/**
 * Wording, issuers and dates follow what is printed on each certificate.
 * Where a certificate carries no date, the year comes from Varsha's own record.
 */

export type CertificateCategory =
  | "internship"
  | "competition"
  | "recognition"
  | "academic"
  | "volunteer"
  | "course";

export interface Certificate {
  id: string;
  category: CertificateCategory;
  time: string;
  title: string;
  issuer: string;
  description: string;
  image: string;
  thumb: string;
  width: number;
  height: number;
}

const file = (name: string, width: number, height: number) => ({
  image: `/assets/images/web/certificates/${name}.webp`,
  thumb: `/assets/images/web/certificates/${name}-sm.webp`,
  width,
  height,
});

export const CERTIFICATE_CATEGORIES: Array<{ id: CertificateCategory; label: string }> = [
  { id: "competition", label: "Competitions" },
  { id: "internship", label: "Internships" },
  { id: "recognition", label: "Recognition" },
  { id: "academic", label: "Academic" },
  { id: "volunteer", label: "Volunteering" },
  { id: "course", label: "Courses" },
];

/** The gallery opens on the first one and shows two either side, so the two upright ones sit further in. */
export const CERTIFICATES: Certificate[] = [
  {
    id: "render-day-1st",
    category: "competition",
    time: "April 2026",
    title: "First place, Render Day",
    issuer: "Pixel Craft Animation Club, PCCOER",
    description: "Won the final of a two-day animation event, recognised for creativity and animation skills.",
    ...file("PixelCraft", 1800, 1273),
  },
  {
    id: "project-comp-1st",
    category: "competition",
    time: "2026",
    title: "First place, Project Competition",
    issuer: "PCCOER Computer Engineering with ACM",
    description: "First place in the department's project competition, held with the ACM PCCOER student chapter.",
    ...file("dbms", 1800, 1226),
  },
  {
    id: "academor-intern",
    category: "internship",
    time: "January to February 2024",
    title: "Artificial Intelligence Internship",
    issuer: "Academor",
    description: "A two-month internship in artificial intelligence, completed as “an energetic and a keen learner”.",
    ...file("Academor-Internship", 1800, 1391),
  },
  {
    id: "outstanding-perf",
    category: "recognition",
    time: "2024",
    title: "Outstanding Performance",
    issuer: "Academor",
    description: "Awarded for outstanding performance during the AI internship.",
    ...file("Outstanding-Performance", 1800, 1391),
  },
  {
    id: "dept-rank",
    category: "academic",
    time: "2022 to 2023",
    title: "Third Rank, First Year",
    issuer: "Y. B. Patil Polytechnic",
    description: "Certificate of Excellence for securing third rank in first-year Computer Engineering.",
    ...file("Excellence", 1800, 1318),
  },
  {
    id: "brainathon",
    category: "academic",
    time: "2019 to 2020",
    title: "Top 10 Percentile, Brainathon",
    issuer: "Athos Edu Solutions",
    description: "Placed in the top 10 percentile while at Indira National School.",
    ...file("Brainathon", 1800, 1396),
  },
  {
    id: "artimas",
    category: "competition",
    time: "January 2026",
    title: "Houdini Heist, ARTIMAS",
    issuer: "Team AiMSA, PCCOE",
    description: "Took part in Houdini Heist at ARTIMAS 2026, 23 and 24 January.",
    ...file("Artimas-Participation", 1800, 1273),
  },
  {
    id: "technovate",
    category: "competition",
    time: "2026",
    title: "Code Heist, Technovate",
    issuer: "PCCOER",
    description: "Took part in the Code Heist event at Technovate 2K26.",
    ...file("Technovate-Participation", 1800, 1262),
  },
  {
    id: "poster-tech",
    category: "competition",
    time: "2025",
    title: "Poster Tech",
    issuer: "ACM-W Student Chapter, PCCOER",
    description: "Entered the ACM-W poster competition on engineering product design.",
    ...file("Poster-Tech-Participation", 1800, 1272),
  },
  {
    id: "codeopdia-intern",
    category: "internship",
    time: "June to July 2024",
    title: "Web Development Internship",
    issuer: "CodeOpdia Technology",
    description: "A six-week internship at CodeOpdia Technology in Pune, 3 June to 13 July 2024.",
    ...file("Codeopedia-Internship", 1269, 1800),
  },
  {
    id: "tech-fiesta-2024",
    category: "volunteer",
    time: "September 2024",
    title: "Tech Fiesta Volunteer",
    issuer: "Y. B. Patil Polytechnic, under ISTE",
    description: "Volunteered at the Engineer's Day Tech Fiesta 2k24.",
    ...file("2024-Volunteer", 1800, 1243),
  },
  {
    id: "tedx-lonavala",
    category: "volunteer",
    time: "October 2023",
    title: "TEDx Lonavala",
    issuer: "TEDx",
    description: "Thanked by the TEDx team for dedication and work at the event on 28 October 2023.",
    ...file("Tedx", 1800, 1248),
  },
  {
    id: "tech-fiesta-2023",
    category: "volunteer",
    time: "September 2023",
    title: "Tech Fiesta Student Coordinator",
    issuer: "Y. B. Patil Polytechnic",
    description: "Student coordinator for the Engineer's Day Tech Fiesta 2023-24.",
    ...file("2023-Volunteer", 1800, 1321),
  },
  {
    id: "lor-academor",
    category: "recognition",
    time: "2024",
    title: "Letter of Recommendation",
    issuer: "Academor",
    description: "A recommendation written after the internship, noting a proactive approach to learning and problem-solving.",
    ...file("LOR", 1274, 1800),
  },
  {
    id: "mongodb-crud",
    category: "course",
    time: "April 2026",
    title: "CRUD Operations in MongoDB",
    issuer: "MongoDB",
    description: "MongoDB skill badge for CRUD operations.",
    ...file("MongoDB-Skill", 1800, 1273),
  },
  {
    id: "html-iitb",
    category: "course",
    time: "February 2026",
    title: "HTML Training",
    issuer: "EduPyramids, SINE, IIT Bombay",
    description: "Completed the HTML test with a score of 80%.",
    ...file("HTML-Training", 1800, 1273),
  },
  {
    id: "java-training",
    category: "course",
    time: "September 2025",
    title: "Java Training",
    issuer: "EduPyramids, SINE, IIT Bombay",
    description: "Completed the Java test with a score of 85%.",
    ...file("Java", 1800, 1273),
  },
  {
    id: "ethics-privacy",
    category: "course",
    time: "March 2025",
    title: "Ethics & Privacy: Digital Forensics",
    issuer: "Infosys Springboard",
    description: "Course completed on 17 March 2025.",
    ...file("Ethics-and-Privacy", 1800, 1272),
  },
  {
    id: "data-cyber",
    category: "course",
    time: "March 2023",
    title: "Data Analytics and Cyber Security",
    issuer: "Knowledge Solutions India",
    description: "A masterclass with certification in data analytics and cyber security.",
    ...file("Data-Analytics-and-CyberSecurity", 720, 551),
  },
];
