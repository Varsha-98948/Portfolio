/**
 * Every project on the site lives here. The spiral gallery, the case studies,
 * search, the skills explorer and Aion Lite all read from this one list.
 *
 * - `listed: false` keeps a case study reachable by URL but out of the gallery.
 * - `selected: true` puts a project behind the gallery's "Selected" filter.
 */

export interface ProjectScreen {
  src: string;
  label: string;
}

/** How the project is drawn when it appears as a cover. */
export type CoverKind =
  | "browser"
  | "phones"
  | "television"
  | "routes"
  | "ledger"
  | "ticket"
  | "mascot"
  | "flow"
  | "type";

export type StatusKind = "live" | "complete" | "working" | "device" | "archived";

export interface Project {
  slug: string;
  name: string;
  listed?: boolean;
  selected?: boolean;
  /** Two or three words that say what it is. */
  noun: string;
  category: string;
  chapter: "completed" | "building" | "archived";
  status: string;
  statusKind?: StatusKind;
  /** One honest sentence about the state of the project. */
  statusNote?: string;
  platform: string;
  role: string;
  team?: string;
  year: string;
  description: string;
  overview: string;
  whyBuilt: string;
  whatMakesDifferent: string;
  highlights: string[];
  challenges: string[];
  lessons: string[];
  stack: string[];
  colors: { field: string; ink: string; accent: string };
  /** How big this project's own lettering is set, next to the headline font. */
  letter: number;
  cover: CoverKind;
  image?: string;
  gallery: ProjectScreen[];
  galleryNote?: string;
  /** Portrait phone captures need a different stage from browser captures. */
  portrait?: boolean;
  compare?: { before: ProjectScreen; after: ProjectScreen };
  credit?: { text: string; label: string; url: string };
  githubUrl?: string;
  liveUrl?: string;
}

const web = "/assets/images/web";

export const ALL_PROJECTS: Project[] = [
  {
    slug: "greengrid",
    name: "GreenGrid",
    selected: true,
    noun: "DSA practice tracker",
    category: "Developer tools",
    chapter: "completed",
    status: "Live",
    statusKind: "live",
    platform: "Web",
    role: "Creator and full-stack developer",
    team: "Built by Varsha, with a teammate who later added the Chrome extension.",
    year: "2026",
    description:
      "Every coding problem you solve becomes a real commit in your own GitHub repository, with your notes, complexity and streaks kept alongside it.",
    overview:
      "GreenGrid gives a scattered problem-solving routine one home. You log a solution with its notes and complexity, and the backend writes it to a repository you own as a single commit containing the code, a README and its metadata.",
    whyBuilt:
      "It started as a personal system for logging every solved problem and organising it by topic, so practice stopped disappearing the moment the tab closed.",
    whatMakesDifferent:
      "Your progress lives in your GitHub account, not in someone else's database. GreenGrid also counts streaks in your own timezone, stops you logging the same problem twice, and lets friends follow each other's progress.",
    highlights: [
      "One commit per solved problem, built with the GitHub Git Data API",
      "Email or GitHub sign-in, with GitHub tokens encrypted at rest",
      "Dashboard with streaks, topic and difficulty breakdowns and a 365-day calendar",
      "Solution revisions, search, filters and data export",
      "Friend requests and a friend's progress page",
    ],
    challenges: [
      "Making three files land as one commit, including in an empty repository",
      "Preventing duplicate problems when two saves arrive at once",
      "Carrying GitHub OAuth cleanly across a separate frontend and backend",
      "Counting a streak in the visitor's timezone rather than the server's",
    ],
    lessons: [
      "Planning the backend first makes frontend integration smoother",
      "OAuth has more edge cases than it first appears",
      "A good dashboard highlights progress, not just statistics",
    ],
    stack: [
      "Java",
      "Spring Boot",
      "PostgreSQL",
      "Supabase",
      "Flyway",
      "JWT",
      "GitHub OAuth",
      "GitHub API",
      "HTML",
      "CSS",
      "Bootstrap",
      "JavaScript",
      "Docker",
      "Render",
      "GitHub Pages",
    ],
    letter: 0.9,
    colors: { field: "#0f2a1d", ink: "#e4f5e6", accent: "#3fd68e" },
    cover: "browser",
    image: `${web}/greengrid/01_Index.webp`,
    gallery: [
      { src: `${web}/greengrid/01_Index.webp`, label: "Landing page" },
      { src: `${web}/greengrid/05_Dashboard.webp`, label: "Dashboard" },
      { src: `${web}/greengrid/07_Add_Problem.webp`, label: "Add a problem" },
      { src: `${web}/greengrid/08_Search.webp`, label: "Search and filters" },
      { src: `${web}/greengrid/06_Onboarding.webp`, label: "Onboarding" },
      { src: `${web}/greengrid/02_Registration.webp`, label: "Registration" },
      { src: `${web}/greengrid/03_Login.webp`, label: "Sign in" },
      { src: `${web}/greengrid/04_Github_Authorization.webp`, label: "GitHub authorisation" },
      { src: `${web}/greengrid/09_Settings.webp`, label: "Settings" },
    ],
    githubUrl: "https://github.com/Varsha-98948/GreenGrid",
    liveUrl: "https://varsha-98948.github.io/GreenGrid/",
  },
  {
    slug: "nivaara",
    name: "Nivaara",
    selected: true,
    noun: "Care navigation",
    category: "Health and civic tech",
    chapter: "completed",
    status: "Live",
    statusKind: "live",
    statusNote:
      "Deployed on Vercel. The facility lookup runs on real directory data. When no AI key is configured, the chat falls back to scripted demo replies.",
    platform: "Web",
    role: "Solo designer and developer",
    year: "2026",
    description:
      "Describe a symptom in plain words, answer a few follow-up questions, and learn how urgent it is and which nearby facilities you could go to.",
    overview:
      "Nivaara is a health triage and care navigation guide for people in India. A conversation turns into a structured result: an urgency level, a next step, self-care notes and warning signs. From there, a six-digit PIN code finds hospitals and clinics nearby.",
    whyBuilt:
      "When something hurts, the hard questions are how serious it is and where to go. Nivaara is an attempt to make both answers calmer to reach. It doesn't diagnose and it doesn't prescribe.",
    whatMakesDifferent:
      "The urgency level does work. An emergency result puts the 112 call button first and opens the facility finder already filtered to emergency care.",
    highlights: [
      "Follow-up questions asked one at a time, with no medical vocabulary needed",
      "Four urgency levels, with a direct 112 call button for the serious ones",
      "Hospital and clinic lookup by PIN code from the India Hospital Directory",
      "Voice input where the browser supports it",
      "Light and dark themes with reduced-motion support",
    ],
    challenges: [
      "Getting dependable structured data back from a free-tier language model",
      "Normalising public hospital records with missing addresses and placeholder phone numbers",
      "Failing safely: timeouts, retries and errors that never expose a key",
    ],
    lessons: [],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "OpenRouter API", "Web Speech API", "Vercel"],
    letter: 0.95,
    colors: { field: "#f3d3c1", ink: "#2b160d", accent: "#b8481f" },
    cover: "browser",
    image: `${web}/nivaara/landing-light.webp`,
    gallery: [
      { src: `${web}/nivaara/landing-light.webp`, label: "Landing page" },
      { src: `${web}/nivaara/finder-411044.webp`, label: "Facilities near PIN 411044" },
      { src: `${web}/nivaara/landing-dark.webp`, label: "Dark theme" },
    ],
    galleryNote: "Captured from the live site. The conversation card on the landing page is an example, not a real result.",
    githubUrl: "https://github.com/Varsha-98948/Nivara",
    liveUrl: "https://nivara-orpin.vercel.app",
  },
  {
    slug: "braviaboost",
    name: "BraviaBoost",
    selected: true,
    noun: "Television tuning",
    category: "Device software",
    chapter: "completed",
    status: "Runs on a Sony BRAVIA",
    statusKind: "device",
    statusNote:
      "This one can't be deployed to a URL. It runs on an actual 75-inch Sony BRAVIA television, controlled from a computer on the same network.",
    platform: "Android TV",
    role: "Adapted, extended and run on the device",
    year: "2026",
    description:
      "A 2015 Sony BRAVIA with a cluttered home screen, reworked over the network: safer debloating, a clean launcher and a dock of the four apps that get used.",
    overview:
      "BraviaBoost connects to the television itself. A computer on the same Wi-Fi talks to the TV over the Android Debug Bridge, backs up its packages and settings, disables what isn't needed and installs a lightweight home screen. Nothing is rooted, nothing is uninstalled, and every step can be reversed.",
    whyBuilt:
      "The set is an older BRAVIA running Android 8 with around 1.5 GB of memory. The panel is still good. The software around it had become the problem.",
    whatMakesDifferent:
      "Generic debloat lists don't know which Sony and MediaTek packages carry HDMI, the tuner or casting. My version refuses to disable those, and a dry-run mode prints exactly what would happen before anything touches the TV.",
    highlights: [
      "Guards that refuse to disable HDMI, tuner and middleware packages",
      "A second guard protecting Chromecast, screen mirroring and DLNA",
      "Dry-run mode that previews every command and changes nothing",
      "Unit tests for the guards, using a stand-in for the TV",
      "Eleven unused apps hidden from the launcher and a four-app dock",
    ],
    challenges: [
      "Separating removable apps from packages the television depends on",
      "An ordering trap: Sony's own launcher helper has to stay until the new home screen is active",
      "An eight-slot dock that looked sparse on the real screen, so it was rolled back to four",
    ],
    lessons: [],
    stack: ["Python", "ADB", "PowerShell", "Android TV", "Java", "Python unittest"],
    letter: 0.62,
    colors: { field: "#2b0b0f", ink: "#fbe9e4", accent: "#ff6a55" },
    cover: "television",
    image: `${web}/braviaboost/03-four-app-dock.webp`,
    gallery: [
      { src: `${web}/braviaboost/03-four-app-dock.webp`, label: "Final four-app dock, 02:45" },
      { src: `${web}/braviaboost/02-eight-slot-dock.webp`, label: "Eight-slot experiment, 02:32" },
      { src: `${web}/braviaboost/01-first-launch.webp`, label: "First launch, 01:58" },
    ],
    galleryNote: "Captured from the television on 6 November 2026. The home network name is blurred.",
    compare: {
      before: { src: `${web}/braviaboost/01-first-launch.webp`, label: "01:58, first launch" },
      after: { src: `${web}/braviaboost/03-four-app-dock.webp`, label: "02:45, personalised dock" },
    },
    credit: {
      text: "BraviaBoost is built on CleanYourTV, an open-source toolkit by Gathin (MIT licence). The launcher, themes and core tools come from that project. The safety guards, dry-run mode, tests and tuning for this television are mine.",
      label: "CleanYourTV on GitHub",
      url: "https://github.com/Gathin23/cleanyourtv",
    },
    githubUrl: "https://github.com/Varsha-98948/BraviaBoost",
  },
  {
    slug: "lunaops",
    name: "LunaOps",
    selected: true,
    noun: "Lunar rover simulator",
    category: "Simulation",
    chapter: "completed",
    status: "Live",
    statusKind: "live",
    platform: "Web",
    role: "Solo developer",
    year: "2026",
    description:
      "Drive a rover across cratered 3D terrain in the browser, or set a waypoint and let it steer while power, temperature and radiation tick in the background.",
    overview:
      "LunaOps is a mission-control dashboard wrapped around a Three.js moon. You can drive by hand, click a waypoint, or send the rover to an inspection, maintenance or research station while the telemetry panels follow along.",
    whyBuilt:
      "Commands sent from Earth arrive late. LunaOps explores how a rover might make more of its own decisions, in a virtual testbed where getting stuck costs nothing.",
    whatMakesDifferent:
      "The terrain matters. Slopes cost traction and battery, the rover tilts with the ground, and it steers around climbs that are too steep.",
    highlights: [
      "Lunar terrain displaced from a heightmap, with fog and a starfield",
      "Manual driving, click-to-set waypoints and an auto-navigate mode",
      "Three mission targets with animated stations",
      "Simulated battery, temperature and radiation, drawn as live charts",
      "First-person rover view with a minimap and event timeline",
    ],
    challenges: [
      "Keeping the physics and the picture in agreement about where the ground is",
      "Rendering the rover view and the minimap from one WebGL canvas",
      "Keeping motion smooth while telemetry updates",
    ],
    lessons: [
      "Separating simulation, rendering and data makes a system easier to extend",
      "Visual feedback is as valuable as logs while debugging",
    ],
    stack: ["JavaScript", "Three.js", "WebGL", "HTML", "CSS", "Vercel"],
    letter: 0.68,
    colors: { field: "#18202f", ink: "#e6ecf8", accent: "#6de2ff" },
    cover: "browser",
    image: `${web}/lunaops/lunaops_1.webp`,
    gallery: [
      { src: `${web}/lunaops/lunaops_1.webp`, label: "Mission control" },
      { src: `${web}/lunaops/lunaops_2.webp`, label: "Mission success" },
      { src: `${web}/lunaops/lunaops_3.webp`, label: "Research mode" },
      { src: `${web}/lunaops/lunaops_4.webp`, label: "Diagnostics" },
    ],
    githubUrl: "https://github.com/Varsha-98948/lunaops",
    liveUrl: "https://lunaops.vercel.app/",
  },
  {
    slug: "pravaaha",
    name: "Pravaaha",
    selected: true,
    noun: "Dispatch replanning",
    category: "Logistics",
    chapter: "completed",
    status: "Live",
    statusKind: "live",
    statusNote:
      "Deployed on Vercel behind a dispatcher sign-in. Inside the app you'll see its working name, ReRoute.",
    platform: "Web",
    role: "Full-stack developer",
    team: "A four-person hackathon team. I set up the project, wrote the scheduler and allocator, and connected Supabase across the app.",
    year: "2026",
    description:
      "A vehicle breaks down mid-shift. Pravaaha reworks the delivery plan around it and shows exactly which deliveries were kept, moved or broken, and why.",
    overview:
      "Pravaaha is a dispatch tool for the moment a plan stops being true. It assigns deliveries to vehicles within capacity, time windows and shifts, then replans when a vehicle fails, a road closes or an urgent order arrives.",
    whyBuilt:
      "Making a delivery plan is one problem. Repairing it at 11 am without undoing the morning's work is another, and dispatchers face the second one every day.",
    whatMakesDifferent:
      "Completed and in-progress stops are frozen, so history is never rewritten. Every delivery that can't be served carries a plain reason instead of quietly disappearing.",
    highlights: [
      "Deterministic allocation: urgent first, then earliest deadline",
      "Vehicle failures, road closures and urgent orders as first-class events",
      "Plan comparison that labels each delivery kept, moved or broken",
      "Admin, dispatcher and viewer roles enforced in the database",
      "Audit log for every confirmed disruption",
    ],
    challenges: [
      "Replanning mid-shift without rewriting completed stops",
      "Time-dependent road closures over a shared travel matrix",
      "Defending roles in the interface, the services and Postgres row-level security",
    ],
    lessons: [],
    stack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Supabase", "PostgreSQL", "OpenRouter API", "Vitest", "Vercel"],
    letter: 0.8,
    colors: { field: "#c9cfa9", ink: "#1f2d07", accent: "#7d4f58" },
    cover: "routes",
    image: `${web}/pravaaha/routes-3d.webp`,
    gallery: [
      { src: `${web}/pravaaha/routes-3d.webp`, label: "Route network, tilted view" },
      { src: `${web}/pravaaha/overview.webp`, label: "Dispatch overview" },
      { src: `${web}/pravaaha/disruptions-preview.webp`, label: "Preview before replanning" },
      { src: `${web}/pravaaha/replanned.webp`, label: "After a breakdown" },
      { src: `${web}/pravaaha/compare.webp`, label: "Kept, moved or broken" },
    ],
    galleryNote: "Captured in demo mode with the app's own sample data. Locations and travel times are simulated.",
    githubUrl: "https://github.com/Varsha-98948/Pravaaha",
    liveUrl: "https://pravaaha-one.vercel.app",
  },
  {
    slug: "gallimart",
    name: "GalliMart",
    selected: true,
    noun: "Neighbourhood market",
    category: "Mobile commerce",
    chapter: "completed",
    status: "Completed",
    statusKind: "complete",
    platform: "Android",
    role: "Android developer",
    team: "Built with a teammate.",
    year: "2025",
    description:
      "An Android marketplace for the shops within 7 km of you, with separate journeys for the person buying, the person selling and the person delivering.",
    overview:
      "GalliMart brings nearby local stores into one Android app. Buyers find shops around them, shopkeepers manage live inventory, and delivery partners pick up orders and follow the map, all on the same real-time data.",
    whyBuilt:
      "Plenty of local shops are only minutes away and still hard to discover online. GalliMart makes them reachable.",
    whatMakesDifferent:
      "It was role-aware from the first screen. Three kinds of people use the same app and each one sees only what their job needs.",
    highlights: [
      "Shop discovery within a 7 km radius on OSMDroid maps",
      "Separate buyer, shopkeeper and delivery partner experiences",
      "Real-time inventory and order state through Firebase and Supabase",
    ],
    challenges: [
      "Location-based discovery without a paid maps API",
      "Keeping inventory, orders and delivery status in step across three roles",
    ],
    lessons: [
      "Role-based design forces clarity early in the architecture",
      "Real-time data models need structure and discipline",
    ],
    stack: ["Android", "Java", "XML", "Firebase", "Supabase", "OSMDroid", "Android Studio"],
    letter: 0.88,
    colors: { field: "#f6b32c", ink: "#2a1a00", accent: "#5b21c9" },
    cover: "phones",
    portrait: true,
    image: `${web}/gallimart/09_Driver_Locations.webp`,
    gallery: [
      { src: `${web}/gallimart/06_Buyer_Home.webp`, label: "Buyer: shops nearby" },
      { src: `${web}/gallimart/07_Buyer_Inventory.webp`, label: "Buyer: browse a shop" },
      { src: `${web}/gallimart/08_Buyer_Orders.webp`, label: "Buyer: orders" },
      { src: `${web}/gallimart/03_Shopkeeper_Inventory.webp`, label: "Shopkeeper: inventory" },
      { src: `${web}/gallimart/04_Shopkeeper_Add_Inventory.webp`, label: "Shopkeeper: add an item" },
      { src: `${web}/gallimart/05_Shopkeeper_Orders.webp`, label: "Shopkeeper: orders" },
      { src: `${web}/gallimart/09_Driver_Locations.webp`, label: "Delivery: locations" },
      { src: `${web}/gallimart/10_Driver_Order_History.webp`, label: "Delivery: history" },
      { src: `${web}/gallimart/01_Register.webp`, label: "Register" },
      { src: `${web}/gallimart/02_Login.webp`, label: "Sign in" },
      { src: `${web}/gallimart/11_Profile.webp`, label: "Profile" },
    ],
    githubUrl: "https://github.com/Varsha-98948/GalliMart",
  },
  {
    slug: "orbyt",
    name: "Orbyt",
    noun: "Personal workspace",
    category: "Productivity",
    chapter: "building",
    status: "Working build, not deployed",
    statusKind: "working",
    platform: "Web",
    role: "Full-stack developer",
    team: "Built with a teammate. I worked on private workspaces, automation recipes, blueprints and the command assistant.",
    year: "2026",
    description:
      "One private workspace for students and developers: pages, tasks and deadlines, with layouts you can save as blueprints and routines you can run in one go.",
    overview:
      "Orbyt keeps notes, tasks and deadlines together and lets you switch the whole workspace between Work, Personal, Study and Projects. The dashboard and sidebar are yours to rearrange, and a layout that works can be saved, shared and applied somewhere else.",
    whyBuilt:
      "Notes, tasks, deadlines and routine actions usually sit in separate tools, each with a layout someone else decided on.",
    whatMakesDifferent:
      "You can drive it by typing or speaking a plain sentence. The assistant follows rules rather than guessing with a language model, so it asks when something is missing and confirms before anything destructive.",
    highlights: [
      "Nested pages with a block editor, autosave and revision history",
      "Four modes that scope pages and deadlines",
      "Automation recipes with conditions, ordered steps and run history",
      "Blueprints: save, preview, share and apply a workspace layout",
      "Command palette plus a typed or spoken command assistant",
    ],
    challenges: [
      "Running user-built automations safely, with an allowlist and ownership checks",
      "Reading free-text commands predictably, including natural dates",
      "Restoring an old version without losing the current one",
    ],
    lessons: [],
    stack: ["React", "TypeScript", "Vite", "Node.js", "Neon Postgres", "Neon Auth", "CSS", "Web Speech API"],
    letter: 0.76,
    colors: { field: "#c8bcf4", ink: "#1a1240", accent: "#0b7a55" },
    cover: "browser",
    image: `${web}/orbyt/dashboard.webp`,
    gallery: [
      { src: `${web}/orbyt/dashboard.webp`, label: "Study dashboard" },
      { src: `${web}/orbyt/editor.webp`, label: "Block editor" },
      { src: `${web}/orbyt/palette.webp`, label: "Command palette" },
      { src: `${web}/orbyt/automations.webp`, label: "Automation recipe" },
      { src: `${web}/orbyt/blueprints.webp`, label: "Blueprints" },
    ],
    galleryNote: "The real interface, filled with sample data.",
    githubUrl: "https://github.com/Varsha-98948/orbyt",
  },
  {
    slug: "synczone",
    name: "SyncZone",
    noun: "Campus messenger",
    category: "Campus collaboration",
    chapter: "completed",
    status: "Completed",
    statusKind: "complete",
    platform: "Android",
    role: "Full-stack developer",
    team: "Built with a teammate.",
    year: "2025",
    description:
      "A campus app where class chat, announcements, polls and assignments share one place, and every message is checked for profanity before it's delivered.",
    overview:
      "SyncZone gives students and teachers a dedicated space for classroom communication, with separate flows for each of them.",
    whyBuilt:
      "Class communication tends to scatter across chat groups, emails and notice boards. SyncZone gathers it into one structured, respectful place.",
    whatMakesDifferent:
      "Messages pass through a profanity filter in real time, which keeps conversations between students and teachers professional without a moderator.",
    highlights: [
      "Real-time messaging across classrooms",
      "Automatic profanity filtering with the PurgoMalum API",
      "Separate student and teacher flows for announcements and assignments",
      "Polls inside the class chat",
    ],
    challenges: [
      "Designing two different workflows that still feel like one app",
      "Checking messages in real time without making chat feel slow",
      "Authentication and live synchronisation",
    ],
    lessons: [
      "Plan the architecture and database structure before writing code",
      "Break a complex multi-role feature into milestones you can verify",
    ],
    stack: ["Android", "Java", "XML", "Firebase", "Supabase", "PurgoMalum API", "Android Studio"],
    letter: 0.84,
    colors: { field: "#b5e3ec", ink: "#0a2c50", accent: "#c85a00" },
    cover: "phones",
    portrait: true,
    image: `${web}/synczone/05_Stud_Chat.webp`,
    gallery: [
      { src: `${web}/synczone/05_Stud_Chat.webp`, label: "Student: class chat" },
      { src: `${web}/synczone/07_Stud_Announcement.webp`, label: "Student: announcements" },
      { src: `${web}/synczone/09_Stud_Assignment.webp`, label: "Student: assignments" },
      { src: `${web}/synczone/06_Teach_Chat.webp`, label: "Teacher: class chat" },
      { src: `${web}/synczone/08_Teach_Announcement.webp`, label: "Teacher: announcements" },
      { src: `${web}/synczone/10_Teach_Assignment.webp`, label: "Teacher: assignments" },
      { src: `${web}/synczone/11_Stud_Profile.webp`, label: "Student profile" },
      { src: `${web}/synczone/12_Teach_Profile.webp`, label: "Teacher profile" },
      { src: `${web}/synczone/01_Splash.webp`, label: "Splash" },
      { src: `${web}/synczone/02_Login.webp`, label: "Sign in" },
      { src: `${web}/synczone/03_Register.webp`, label: "Register" },
      { src: `${web}/synczone/04_Forgot_Password.webp`, label: "Forgot password" },
    ],
    githubUrl: "https://github.com/Vallabh05/SyncZone",
  },
  {
    slug: "tally",
    name: "Tally",
    noun: "Private spending insights",
    category: "Personal finance",
    chapter: "building",
    status: "In development, not deployed",
    statusKind: "working",
    statusNote:
      "The Python engine and the Flutter app both work on their own. They aren't connected to each other yet.",
    platform: "Mobile and Python",
    role: "Backend hardening and mobile sign-in",
    team: "Led by a teammate. I hardened the Python engine's privacy checks and tests, and reworked sign-in in the Flutter app.",
    year: "2026",
    description:
      "Turns a bank statement CSV into spending you can read, and strips account numbers, UPI IDs and phone numbers before anything is saved.",
    overview:
      "Tally has two parts. A Python engine imports statements, removes sensitive identifiers, catches duplicates and works out trends. A Flutter app lets you browse transactions, categories and merchants on your phone.",
    whyBuilt:
      "A bank statement shows transactions, not patterns. It also carries details nobody wants stored in one more place.",
    whatMakesDifferent:
      "Privacy is a step in the pipeline. The engine redacts identifiers, checks the text again before storage, and deletes its copy of the original file.",
    highlights: [
      "Statement formats for HDFC, ICICI, SBI and Axis, plus a generic fallback",
      "Redaction of account, card, UPI, phone and email details before saving",
      "Duplicate detection for whole files and single rows",
      "Rule-based categories, recurring payments and unusual spending",
      "Flutter app with a dashboard, timeline and merchant profiles",
    ],
    challenges: [
      "Finding identifiers buried in free-text bank descriptions",
      "Supporting different bank layouts without one fixed format",
      "Error messages that help without leaking anything",
    ],
    lessons: [],
    stack: ["Python", "SQLite", "pytest", "Flutter", "Dart", "Supabase"],
    letter: 0.84,
    colors: { field: "#0c4a4b", ink: "#dcf5ee", accent: "#ffcf5c" },
    cover: "ledger",
    portrait: true,
    image: `${web}/tally/import-review.webp`,
    gallery: [
      { src: `${web}/tally/import-review.webp`, label: "Review imported categories" },
      { src: `${web}/tally/analytics-monthly.webp`, label: "Monthly cash flow" },
      { src: `${web}/tally/analytics-categories.webp`, label: "Savings and categories" },
      { src: `${web}/tally/dashboard-categories.webp`, label: "Top categories" },
      { src: `${web}/tally/import-preview.webp`, label: "Statement preview" },
    ],
    galleryNote: "The Flutter app running with a made-up bank statement.",
    githubUrl: "https://github.com/DeadShotKira/Tally",
  },
  {
    slug: "wanderwave",
    name: "WanderWave",
    noun: "Travel planner",
    category: "Travel",
    chapter: "archived",
    status: "Archived",
    statusKind: "archived",
    statusNote: "The original source and screenshots are gone, so this page is a record rather than a demo.",
    platform: "Web",
    role: "Web developer",
    year: "2024",
    description:
      "An early tourism website for browsing destinations and itineraries, and my first end-to-end build with server-side Java.",
    overview:
      "WanderWave organised destinations and travel pages behind a Java and JSP backend. The code is no longer available. What it taught me still is.",
    whyBuilt:
      "To understand how a complete web application connects its pages to server-side logic across several modules.",
    whatMakesDifferent:
      "It was the first time I owned both ends of an application, and saw how a decision in the backend shows up in someone's experience of the page.",
    highlights: [
      "Destination browsing and travel pages",
      "Server-side Java and JSP architecture",
      "A codebase split into modules as it grew",
    ],
    challenges: [
      "Connecting JSP logic to a multi-page frontend",
      "Keeping a growing codebase organised",
    ],
    lessons: [
      "Backend decisions directly shape the user experience",
      "Modular structure makes an application easier to maintain",
    ],
    stack: ["Java", "JSP", "HTML", "Bootstrap", "JavaScript", "CSS"],
    letter: 0.86,
    colors: { field: "#f3b6c4", ink: "#47102d", accent: "#b01f42" },
    cover: "ticket",
    gallery: [],
  },

  {
    slug: "medicore",
    noun: "Hospital records",
    letter: 0.92,
    colors: { field: "#123B3A", ink: "#E4F5E6", accent: "#9FD7C7" },
    cover: "browser",
    name: "MediCore",
    category: "Healthcare · data systems",
    chapter: "completed",
    status: "Completed",
    statusKind: "complete",
    platform: "Web",
    role: "Full-Stack Developer",
    year: "2026",
    description:
      "A web-based hospital management platform combining flexible NoSQL storage with a SQL-like query interface for healthcare records.",
    overview:
      "MediCore organizes core hospital workflows, from admissions and records to ward operations and billing, inside one console powered by flexible document storage and structured queries.",
    whyBuilt:
      "Built to explore how healthcare systems handle varied record types and whether NoSQL storage can still support the structured querying clinicians and operators expect.",
    whatMakesDifferent:
      "Combines flexible document storage with a SQL-like query interface so staff can search, filter and export varied healthcare records consistently.",
    highlights: [
      "Patient admissions directory and unified records management",
      "SQL-like query console over flexible NoSQL document records",
      "Operations desk and billing/discharge workflow screens",
    ],
    challenges: [
      "Designing a flexible schema for varied healthcare records",
      "Converting structured query commands into NoSQL operations",
      "Keeping patients, billing and inventory modules consistent",
    ],
    lessons: [
      "Data structure choices shape every layer of application design",
      "Flexible storage still needs clear, predictable query interfaces",
    ],
    stack: ["NoSQL", "SQL-like Queries", "Firebase", "HTML", "CSS"],
    image: "/assets/images/web/medicore/medicore_1.webp",
    gallery: [
      { src: "/assets/images/web/medicore/medicore_1.webp", label: "Admissions directory" },
      { src: "/assets/images/web/medicore/medicore_2.webp", label: "Records view" },
      { src: "/assets/images/web/medicore/medicore_3.webp", label: "Query console" },
      { src: "/assets/images/web/medicore/medicore_4.webp", label: "Ward operations" },
      { src: "/assets/images/web/medicore/medicore_5.webp", label: "Patient profile" },
      { src: "/assets/images/web/medicore/medicore_6.webp", label: "Inventory view" },
      { src: "/assets/images/web/medicore/medicore_7.webp", label: "Staff roster" },
      { src: "/assets/images/web/medicore/medicore_8.webp", label: "Billing & claims" },
      { src: "/assets/images/web/medicore/medicore_9.webp", label: "Discharge summary" },
      { src: "/assets/images/web/medicore/medicore_10.webp", label: "Reports" },
      { src: "/assets/images/web/medicore/medicore_11.webp", label: "Data explorer" },
      { src: "/assets/images/web/medicore/medicore_12.webp", label: "System overview" },
      { src: "/assets/images/web/medicore/medicore_13.webp", label: "Operations console" },
    ],
    githubUrl: "https://github.com/Varsha-98948/MediCore",
  },
  {
    slug: "aion",
    noun: "Second brain",
    letter: 0.95,
    colors: { field: "#C9BDF2", ink: "#1B1440", accent: "#5A3FD0" },
    cover: "mascot",
    name: "Aion",
    category: "AI · personal intelligence",
    chapter: "building",
    status: "In development",
    statusKind: "working",
    platform: "Web",
    role: "Designer & Developer",
    year: "2026",
    description:
      "A personal intelligence system designed as a second brain for thoughts, memories, tasks and ongoing project context.",
    overview:
      "Aion brings scattered notes, tasks, conversations and project context into one connected workspace. Aion Lite, the assistant on this site, is its small cousin.",
    whyBuilt:
      "Ideas, notes, tasks and project discussions easily scatter across apps. Aion aims to keep everything connected so information surfaces when needed without losing context.",
    whatMakesDifferent:
      "Rather than an isolated chatbot, Aion is designed around persistent context, remembering ongoing projects, tasks and notes over time.",
    highlights: [
      "Connected workspace for notes, tasks, memories and projects",
      "Context-aware conversation model",
      "Aion Core local assistant prototype",
    ],
    challenges: [
      "Designing a memory system that stays organized over time",
      "Balancing ambitious AI concepts with a calm, simple interface",
    ],
    lessons: [
      "Context makes AI far more useful than one-off responses",
      "Good product design reduces effort instead of adding controls",
    ],
    stack: ["HTML5", "CSS3", "JavaScript", "OpenAI API", "Prompt Engineering", "Context Management"],
    gallery: [],
    githubUrl: "https://github.com/Varsha-98948/Aion",
  },
  {
    slug: "triggerly",
    noun: "Automation",
    letter: 0.63,
    colors: { field: "#f0c9b0", ink: "#3b1420", accent: "#b3311c" },
    cover: "flow",
    name: "Triggerly",
    category: "Automation",
    chapter: "building",
    status: "In development",
    statusKind: "working",
    platform: "Web",
    role: "Full-Stack Developer",
    year: "2026",
    description:
      "A workflow automation platform built around conditional triggers, service integrations and observable execution runs.",
    overview:
      "Triggerly connects services through structured trigger-and-action workflows so repetitive background tasks stay understandable and easy to debug.",
    whyBuilt:
      "Built to understand how event-driven automation platforms work behind the scenes, from webhooks and conditions to execution logs and failure handling.",
    whatMakesDifferent:
      "Focuses on transparent execution: clear trigger conditions, structured service connections and inspectable run logs.",
    highlights: [
      "Conditional trigger-and-action workflow model",
      "Multi-service integration architecture via webhooks & REST APIs",
      "Workflow execution tracking and run logs",
    ],
    challenges: [
      "Handling event processing, webhooks and background workflow runs",
      "Managing failed runs and designing clear execution logs",
    ],
    lessons: [
      "Understanding why systems work is more valuable than just assembling tools",
      "Small working features beat unfinished ambitious scopes",
    ],
    stack: ["React", "Vite", "Tailwind CSS", "JavaScript", "FastAPI", "Python", "Webhooks", "REST APIs", "Supabase"],
    gallery: [],
    githubUrl: "https://github.com/Varsha-98948/Triggerly",
  },
];

/** Everything in the gallery. */
export const PROJECTS = ALL_PROJECTS.filter((project) => project.listed !== false);

export const SELECTED_PROJECTS = PROJECTS.filter((project) => project.selected);

export const getProject = (slug?: string) =>
  ALL_PROJECTS.find((project) => project.slug === slug);

/** Skills whose name in the toolkit differs from the name in a project's stack. */
const SKILL_ALIASES: Record<string, string[]> = {
  "Android (Java and XML)": ["Android", "Android TV"],
  "REST APIs": ["REST APIs", "Spring Boot", "GitHub API", "OpenRouter API", "Node.js"],
  PostgreSQL: ["PostgreSQL", "Neon Postgres"],
  GitHub: ["GitHub", "GitHub API", "GitHub OAuth", "GitHub Pages"],
  SQL: ["PostgreSQL", "Neon Postgres", "SQLite"],
};

export function projectsUsing(skill: string): Project[] {
  const names = SKILL_ALIASES[skill] ?? [skill];
  return PROJECTS.filter((project) => project.stack.some((item) => names.includes(item)));
}
