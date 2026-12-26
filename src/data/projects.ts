/**
 * Every project on the site lives here. The spiral gallery, the case studies,
 * search, the skills explorer and Aion Lite all read from this one list.
 *
 * - `listed: false` keeps a case study reachable by URL but out of the gallery.
 * - `selected: true` marks the ones to start with. They are suggested to visitors
 *   who haven't saved anything yet, and listed on the resume page.
 */

export interface ProjectScreen {
  src: string;
  label: string;
  /** What the visitor is looking at, in one sentence. */
  note?: string;
  /** Whose screen it is, when one app serves several kinds of people. */
  group?: string;
}

/** How the project is drawn when it appears as a cover. */
type CoverKind =
  | "browser"
  | "phones"
  | "television"
  | "routes"
  | "ledger"
  | "ticket"
  | "mascot"
  | "flow"
  | "type";

type StatusKind = "live" | "complete" | "working" | "device" | "archived";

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
  /** What it can do. Aion and the search read all of it. */
  highlights: string[];
  /** Which highlights the text above already tells, counted from 0. The page leaves those out of its list. */
  told?: number[];
  challenges: string[];
  lessons: string[];
  stack: string[];
  /** Field, ink and accent are its own paint. A pale field has a deeper one for the night. The wall is the room around it, by day and by night. */
  colors: { field: string; ink: string; accent: string; night?: string; wall: [day: string, night: string] };
  /** How big this project's own lettering is set, next to the headline font. */
  letter: number;
  cover: CoverKind;
  image?: string;
  gallery: ProjectScreen[];
  galleryNote?: string;
  /** Heading above the screens. */
  tourTitle?: string;
  /** Which screen the tour opens on, counted from 0. */
  tourStart?: number;
  /** Shape of the browser captures, when they aren't the usual wide ones. */
  screenRatio?: string;
  /** The captures already have a phone drawn around them. */
  framed?: boolean;
  /** Portrait phone captures need a different stage from browser captures. */
  portrait?: boolean;
  compare?: { before: ProjectScreen; after: ProjectScreen };
  credit?: { text: string; label: string; url: string };
  githubUrl?: string;
  /** The live site opens on a sign-in form, so visitors are told before they click. */
  /** For an app behind a sign-in: what a visitor will find there. */
  gated?: string;
  liveUrl?: string;
}

const web = "/assets/images/web";

export const ALL_PROJECTS: Project[] = [
  {
    slug: "greengrid",
    name: "GreenGrid",
    selected: true,
    noun: "Coding practice tracker",
    category: "Developer tools",
    chapter: "completed",
    status: "Live",
    statusKind: "live",
    platform: "Web",
    role: "Creator and full-stack developer",
    team: "I started it and built the core. Atharva Deshmukh joined later, worked on friends and progress, and built the Chrome extension.",
    year: "2026",
    description:
      "Every coding problem you solve becomes a real commit in your own GitHub repository, with your notes, complexity and streaks kept alongside it.",
    overview:
      "You log a solution with its notes and complexity, and the backend writes it to a repository you own as a single commit containing the code, a README and its metadata.",
    whyBuilt:
      "It started as a personal system for logging every solved problem and organising it by topic, so practice stopped disappearing the moment the tab closed.",
    whatMakesDifferent:
      "It counts streaks in your own timezone, stops you logging the same problem twice, and lets friends follow each other's progress.",
    highlights: [
      "One commit per solved problem, built with the GitHub Git Data API",
      "Email or GitHub sign-in, with GitHub tokens encrypted at rest",
      "Dashboard with streaks, topic and difficulty breakdowns and a 365-day calendar",
      "Solution revisions, search, filters and data export",
      "Friend requests and a friend's progress page",
      "A Chrome extension, by a teammate, that saves accepted LeetCode solutions in one click",
    ],
    told: [0, 4],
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
    colors: { field: "#0f2a1d", ink: "#e4f5e6", accent: "#3fd68e", wall: ["#b4d39b", "#1c5230"] },
    cover: "browser",
    image: `${web}/greengrid/01_Index.webp`,
    gallery: [
      {
        src: `${web}/greengrid/01_Index.webp`,
        label: "Landing page",
        note: "The front page explains GreenGrid in three steps: connect GitHub, save your solution, and it gets committed for you.",
      },
      {
        src: `${web}/greengrid/06_Onboarding.webp`,
        label: "Choose a repository",
        note: "Setup asks where your solutions should live: a new GitHub repository, or one you already have.",
      },
      {
        src: `${web}/greengrid/07_Add_Problem.webp`,
        label: "Add a problem",
        note: "Fill in the title, platform, link, difficulty, language and topics, then add your code in the editor below.",
      },
      {
        src: `${web}/greengrid/08_Search.webp`,
        label: "Find an old solution",
        note: "Look things up by title, topic, difficulty, language, platform or the date you solved them.",
      },
      {
        src: `${web}/greengrid/05_Dashboard.webp`,
        label: "Dashboard",
        note: "Today's count, your streak, the total solved and the connected repository, above a 365-day calendar.",
      },
    ],
    tourStart: 2,
    tourTitle: "From solved to saved",
    galleryNote: "Captured on a brand new account, before anything was solved.",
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
    told: [0],
    challenges: [
      "Getting dependable structured data back from a free-tier language model",
      "Normalising public hospital records with missing addresses and placeholder phone numbers",
      "Failing safely: timeouts, retries and errors that never expose a key",
    ],
    lessons: [],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "OpenRouter API", "Web Speech API", "Vercel"],
    letter: 0.95,
    colors: { field: "#f3d3c1", ink: "#2b160d", accent: "#b8481f", night: "#8c3a1c", wall: ["#eeb08a", "#5f2210"] },
    cover: "browser",
    image: `${web}/nivaara/landing-light.webp`,
    gallery: [
      {
        src: `${web}/nivaara/landing-light.webp`,
        label: "Landing page",
        note: "An example card follows one headache from the first description, through a follow-up question, to a moderate urgency result.",
      },
      {
        src: `${web}/nivaara/finder-411044.webp`,
        label: "Somewhere to go",
        note: "Searching PIN 411044 finds two primary health centres, each with directions, and a Call 112 button sits below them.",
      },
      {
        src: `${web}/nivaara/landing-dark.webp`,
        label: "The same page at night",
        note: "The dark theme, which you switch on with the button in the top right corner.",
      },
    ],
    tourTitle: "From a symptom to somewhere to go",
    screenRatio: "16 / 10",
    galleryNote: "Captured from the live site. The conversation card on the landing page is an example, not a real result.",
    githubUrl: "https://github.com/Varsha-98948/Nivara",
    liveUrl: "https://nivara-orpin.vercel.app",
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
    told: [1, 2],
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
    colors: { field: "#18202f", ink: "#e6ecf8", accent: "#6de2ff", wall: ["#a9bedd", "#253c6b"] },
    cover: "browser",
    image: `${web}/lunaops/lunaops_1.webp`,
    gallery: [
      {
        src: `${web}/lunaops/lunaops_1.webp`,
        label: "Driving to the inspection site",
        note: "The rover is driving itself to the Inspection Site, 68 m away, with a rough terrain alert on the left.",
      },
      {
        src: `${web}/lunaops/lunaops_2.webp`,
        label: "Inspecting the module",
        note: "The rover has stopped, the Mission Success badge is up, and the status panel says it is inspecting the module.",
      },
      {
        src: `${web}/lunaops/lunaops_3.webp`,
        label: "Steering around rough terrain",
        note: "With 154 m left to the Research Node, the rover is avoiding rough ground near a row of tilted panels.",
      },
      {
        src: `${web}/lunaops/lunaops_4.webp`,
        label: "Driving by hand",
        note: "With Auto Navigate off, the rover sits on standby until you steer it with the direction pad in the corner.",
      },
    ],
    tourTitle: "Four moments from a drive",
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
      "Deployed on Vercel behind a dispatcher sign-in.",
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
    told: [1, 2],
    challenges: [
      "Replanning mid-shift without rewriting completed stops",
      "Time-dependent road closures over a shared travel matrix",
      "Defending roles in the interface, the services and Postgres row-level security",
    ],
    lessons: [],
    stack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Supabase", "PostgreSQL", "OpenRouter API", "Vitest", "Vercel"],
    letter: 0.8,
    colors: { field: "#c9cfa9", ink: "#1f2d07", accent: "#7d4f58", night: "#48591a", wall: ["#a9ba74", "#303f0f"] },
    cover: "routes",
    image: `${web}/pravaaha/routes-3d.webp`,
    gallery: [
      {
        src: `${web}/pravaaha/routes-3d.webp`,
        label: "Route plan in 3D",
        note: "Routes for two vans and a truck run out from Central Depot, with each vehicle's stops, times and load below.",
      },
      {
        src: `${web}/pravaaha/overview.webp`,
        label: "Dispatch overview",
        note: "The sample day at a glance: 3 vehicles, 9 deliveries, 8 scheduled, 1 unassigned and none late.",
      },
      {
        src: `${web}/pravaaha/disruptions-preview.webp`,
        label: "Reporting a breakdown",
        note: "Write that Van 2 broke down at 09:30, check the event it was turned into, then confirm the replan or reject it.",
      },
      {
        src: `${web}/pravaaha/replanned.webp`,
        label: "The plan without Van 2",
        note: "Van 2 is empty, Van 1 and Truck 3 carry six stops, and three deliveries are left out for lack of capacity.",
      },
      {
        src: `${web}/pravaaha/compare.webp`,
        label: "Original vs revised",
        note: "Each delivery's old and new slot sit side by side, marked kept, moved or broken.",
      },
    ],
    tourTitle: "What happens when a van breaks down",
    screenRatio: "16 / 10",
    galleryNote: "Captured in demo mode with the app's own sample data. Locations and travel times are simulated.",
    gated: "The app opens under its working name, ReRoute.",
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
      "An Android marketplace for the shops within 7 km of you.",
    overview:
      "GalliMart brings nearby local stores into one Android app. Buyers find shops around them, shopkeepers manage live inventory, and delivery partners pick up orders and follow the map, all on the same real-time data.",
    whyBuilt:
      "Plenty of local shops are only minutes away and still hard to discover online. GalliMart makes them reachable.",
    whatMakesDifferent:
      "Each of the three sees only what their own job needs, from the first screen on.",
    highlights: [
      "Shop discovery within a 7 km radius on OSMDroid maps",
      "Separate buyer, shopkeeper and delivery partner experiences",
      "Real-time inventory and order state through Firebase and Supabase",
    ],
    told: [0, 1, 2],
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
    colors: { field: "#f6b32c", ink: "#2a1a00", accent: "#5b21c9", night: "#8f4a00", wall: ["#ffd070", "#3c1b6e"] },
    cover: "phones",
    portrait: true,
    image: `${web}/gallimart/09_Driver_Locations.webp`,
    gallery: [
      {
        src: `${web}/gallimart/06_Buyer_Home.webp`,
        label: "Shops nearby",
        note: "The home tab lists nearby shops, here Gmart and Dairy, with how far away each one is.",
        group: "Buying",
      },
      {
        src: `${web}/gallimart/07_Buyer_Inventory.webp`,
        label: "Inside a shop",
        note: "Tap plus or minus under the Uncle Chipps or the Chocos Fills to set how many you want.",
        group: "Buying",
      },
      {
        src: `${web}/gallimart/08_Buyer_Orders.webp`,
        label: "Order status",
        note: "Each order shows the shop, the items and a status. Dairy's is placed and Gmart's is delivered.",
        group: "Buying",
      },
      {
        src: `${web}/gallimart/03_Shopkeeper_Inventory.webp`,
        label: "Stock list",
        note: "Every item with its price and how many are left, and a plus button in the corner for new ones.",
        group: "Selling",
      },
      {
        src: `${web}/gallimart/04_Shopkeeper_Add_Inventory.webp`,
        label: "Add an item",
        note: "A name, a price, a quantity, a description and a picture.",
        group: "Selling",
      },
      {
        src: `${web}/gallimart/05_Shopkeeper_Orders.webp`,
        label: "Accept or reject",
        note: "Each order has the customer's name, an order ID and a status, with Accept and Reject underneath.",
        group: "Selling",
      },
      {
        src: `${web}/gallimart/09_Driver_Locations.webp`,
        label: "A delivery request",
        note: "A map, the item, the customer's name and a rough distance. Take it, or pass.",
        group: "Delivering",
      },
      {
        src: `${web}/gallimart/10_Driver_Order_History.webp`,
        label: "Past deliveries",
        note: "Each delivery with its shop, customer, status and a rupee amount.",
        group: "Delivering",
      },
      {
        src: `${web}/gallimart/11_Profile.webp`,
        label: "Profile",
        note: "The driver's profile has an owl for a picture, with delivery history, help and logout below it.",
        group: "Delivering",
      },
    ],
    tourTitle: "Three people, one app",
    githubUrl: "https://github.com/Varsha-98948/GalliMart",
  },
  {
    slug: "orbyt",
    name: "Orbyt",
    noun: "Personal workspace",
    category: "Productivity",
    chapter: "building",
    status: "In progress",
    statusKind: "working",
    platform: "Web",
    role: "Full-stack developer",
    team: "Built with a teammate. I worked on private workspaces, automation recipes, blueprints and the command assistant.",
    year: "2026",
    description:
      "One private workspace for students and developers, for pages, tasks and deadlines.",
    overview:
      "You can switch the whole workspace between Work, Personal, Study and Projects. The dashboard and sidebar are yours to rearrange, and a layout that works can be saved, shared and applied somewhere else.",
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
    told: [1, 3],
    challenges: [
      "Running user-built automations safely, with an allowlist and ownership checks",
      "Reading free-text commands predictably, including natural dates",
      "Restoring an old version without losing the current one",
    ],
    lessons: [],
    stack: ["React", "TypeScript", "Vite", "Node.js", "Neon Postgres", "Neon Auth", "CSS", "Web Speech API"],
    letter: 0.76,
    colors: { field: "#2a2257", ink: "#ece9ff", accent: "#2fe3a6", wall: ["#9fdcc4", "#12524a"] },
    cover: "browser",
    image: `${web}/orbyt/dashboard.webp`,
    gallery: [
      {
        src: `${web}/orbyt/dashboard.webp`,
        label: "Study dashboard",
        note: "Tasks sit beside dated milestones on the Study home screen, with recent and pinned pages just below.",
      },
      {
        src: `${web}/orbyt/editor.webp`,
        label: "Block editor",
        note: "Operating systems notes built from blocks, with headings, bullets, a Python snippet and a task to tick off.",
      },
      {
        src: `${web}/orbyt/palette.webp`,
        label: "Command palette",
        note: "One box to search pages and tasks, create a page or switch modes, with a keyboard shortcut beside each action.",
      },
      {
        src: `${web}/orbyt/automations.webp`,
        label: "Automation recipe",
        note: "Press Run Now and the Weekly study setup recipe switches mode, creates a page and adds a milestone.",
      },
      {
        src: `${web}/orbyt/blueprints.webp`,
        label: "Ready-made blueprints",
        note: "Pick a starting layout for Work, Study or Projects and customise it, or save the setup you have now.",
      },
    ],
    tourTitle: "Inside the workspace",
    screenRatio: "16 / 10",
    galleryNote: "The real interface, filled with sample data.",
    githubUrl: "https://github.com/Varsha-98948/orbyt",
  },
  {
    slug: "medicore",
    noun: "Hospital records",
    letter: 0.92,
    colors: { field: "#123B3A", ink: "#E4F5E6", accent: "#9FD7C7", wall: ["#9dd2c6", "#185a55"] },
    cover: "browser",
    name: "MediCore",
    category: "Healthcare",
    chapter: "completed",
    status: "Completed",
    statusKind: "complete",
    platform: "Web",
    role: "Full-stack developer",
    year: "2026",
    description:
      "One console for a hospital's day: patients, doctors, appointments, wards and bills, with a place to question the data in SQL.",
    overview:
      "MediCore keeps seven screens in one page. A bed, a bill or an appointment added in one place shows up in the totals on the others.",
    whyBuilt:
      "Hospital records come in every shape, so they sit in flexible documents. The people reading them still want straight answers. I wanted to see if one app could do both.",
    whatMakesDifferent:
      "Firestore doesn't speak SQL. I wrote a small interpreter that reads SELECT, WHERE, ORDER BY and LIMIT, and runs them over the hospital's records.",
    highlights: [
      "Patients, doctors, appointments, wards, beds and bills in one console",
      "Ready-made SQL reports, and a box to write your own query",
      "A dashboard with occupancy, revenue and pending admissions",
    ],
    told: [0],
    challenges: [
      "Turning a typed SQL query into something that runs over documents",
      "Keeping patients, beds and bills in step with each other",
    ],
    lessons: [
      "How data is stored shapes every layer built on top of it",
      "Flexible storage still needs a clear way to ask questions",
    ],
    stack: ["JavaScript", "Firebase", "HTML", "CSS"],
    image: `${web}/medicore/medicore_1.webp`,
    gallery: [
      {
        src: `${web}/medicore/medicore_1.webp`,
        label: "Dashboard",
        note: "Patient, doctor, appointment and revenue totals sit above ward occupancy, recent bills and pending admissions.",
      },
      {
        src: `${web}/medicore/medicore_13.webp`,
        label: "SQL reports",
        note: "Pick a ready-made report or write the SQL by hand, and the matching rows appear underneath.",
      },
      {
        src: `${web}/medicore/medicore_2.webp`,
        label: "Patient registry",
        note: "All the patients in one table, with age, blood group, condition, assigned doctor and status.",
      },
      {
        src: `${web}/medicore/medicore_8.webp`,
        label: "Wards and beds",
        note: "Cardiology has 1 of 15 beds taken, and the table lists who is in bed A 101.",
      },
    ],
    tourTitle: "Inside the console",
    galleryNote: "Sample records, not real patients.",
    githubUrl: "https://github.com/Varsha-98948/MediCore",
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
      "The filter works in real time, so the class chat stays civil without a moderator.",
    highlights: [
      "Real-time messaging across classrooms",
      "Automatic profanity filtering with the PurgoMalum API",
      "Separate student and teacher flows for announcements and assignments",
      "Polls inside the class chat",
    ],
    told: [2],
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
    colors: { field: "#b5e3ec", ink: "#0a2c50", accent: "#c85a00", night: "#0c5a78", wall: ["#84c6de", "#0a3c5a"] },
    cover: "phones",
    portrait: true,
    image: `${web}/synczone/05_Stud_Chat.webp`,
    gallery: [
      {
        src: `${web}/synczone/07_Stud_Announcement.webp`,
        label: "Announcements",
        note: "Notices arrive as cards, here a football and a cricket tournament, each with the time it was posted.",
        group: "Students",
      },
      {
        src: `${web}/synczone/05_Stud_Chat.webp`,
        label: "Class chat",
        note: "Messages and a yes or no poll share one class chat. A word in one message has been starred out by the filter.",
        group: "Students",
      },
      {
        src: `${web}/synczone/10_Teach_Assignment.webp`,
        label: "Hand in an assignment",
        note: "Add a title and description, choose a file and upload it. Everything already submitted is listed below.",
        group: "Students",
      },
      {
        src: `${web}/synczone/08_Teach_Announcement.webp`,
        label: "Post an announcement",
        note: "Pick a year, write a title and message and attach a file, with a separate button for polls.",
        group: "Teachers",
      },
      {
        src: `${web}/synczone/09_Stud_Assignment.webp`,
        label: "Find assignments",
        note: "Fetch assignments by year and department. This magnifying glass appears when there are none.",
        group: "Teachers",
      },
      {
        src: `${web}/synczone/01_Splash.webp`,
        label: "Hello, owl",
        note: "The app opens on an orange owl with one navy wing held out, above the SyncZone name.",
        group: "Signing in",
      },
      {
        src: `${web}/synczone/02_Login.webp`,
        label: "Sign in",
        note: "A roll number and a password, under an owl in a graduation cap.",
        group: "Signing in",
      },
      {
        src: `${web}/synczone/04_Forgot_Password.webp`,
        label: "Reset your password",
        note: "Send a reset email, enter the OTP and set a new password, all on one page.",
        group: "Signing in",
      },
    ],
    tourTitle: "Two sides of one classroom",
    framed: true,
    githubUrl: "https://github.com/Vallabh05/SyncZone",
  },
  {
    slug: "tally",
    name: "Tally",
    noun: "Private spending insights",
    category: "Personal finance",
    chapter: "building",
    status: "In progress",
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
    told: [1, 2, 4],
    challenges: [
      "Finding identifiers buried in free-text bank descriptions",
      "Supporting different bank layouts without one fixed format",
      "Error messages that help without leaking anything",
    ],
    lessons: [],
    stack: ["Python", "SQLite", "pytest", "Flutter", "Dart", "Supabase"],
    letter: 0.84,
    colors: { field: "#0c4a4b", ink: "#dcf5ee", accent: "#ffcf5c", wall: ["#f2cd78", "#123c63"] },
    cover: "ledger",
    portrait: true,
    image: `${web}/tally/import-review.webp`,
    gallery: [
      {
        src: `${web}/tally/import-preview.webp`,
        label: "Check the statement",
        note: "The first few lines of the CSV and the format Tally detected, before anything is imported.",
      },
      {
        src: `${web}/tally/import-review.webp`,
        label: "Review the transactions",
        note: "The sample statement gave 90 transactions, each with a category you can change from a dropdown.",
      },
      {
        src: `${web}/tally/analytics-monthly.webp`,
        label: "See the months",
        note: "Six months of spending as bars, then income against expense from July to December.",
      },
      {
        src: `${web}/tally/analytics-categories.webp`,
        label: "See where it went",
        note: "What was left over each month, then each category's total and its share of the spending.",
      },
    ],
    tourTitle: "A bank statement, made readable",
    galleryNote: "The Flutter app running with a made-up bank statement.",
    githubUrl: "https://github.com/DeadShotKira/Tally",
  },
  {
    slug: "aion",
    noun: "Second brain",
    letter: 0.95,
    colors: { field: "#BFCDE6", ink: "#141F38", accent: "#2F4F8C", night: "#254692", wall: ["#93aedf", "#1a326e"] },
    cover: "mascot",
    name: "Aion",
    category: "Personal AI",
    chapter: "building",
    status: "In progress",
    statusKind: "working",
    platform: "Web",
    role: "Designer and developer",
    year: "2026",
    statusNote:
      "Today it runs on my own computer: add documents, ask about them and see where each answer came from. Tasks and project context come next.",
    description:
      "Ask your own notes and files a question, and see exactly where the answer came from.",
    overview:
      "Give Aion a PDF or a text file and ask it something. It finds the passages that matter and answers from them. Aion Lite, the assistant on this site, is its small cousin.",
    whyBuilt:
      "My ideas, notes and project discussions end up everywhere. I want one place that keeps them connected and can bring them back when I need them.",
    whatMakesDifferent:
      "Nothing leaves the computer. The language model runs locally, so private notes stay private, and every answer points back to the passage it came from.",
    highlights: [
      "Reads PDF, text and Markdown files",
      "Finds passages by meaning, not only by matching words",
      "Lists the sources behind every answer",
      "Remembers the last few turns of a conversation",
    ],
    told: [2],
    challenges: [
      "Designing a memory that stays organised over time",
      "Splitting documents so each piece still makes sense alone",
    ],
    lessons: [
      "Context makes AI far more useful than one-off answers",
      "Good product design reduces effort instead of adding controls",
    ],
    stack: ["Python", "Streamlit", "Sentence Transformers", "FAISS", "Ollama"],
    gallery: [],
    githubUrl: "https://github.com/Varsha-98948/Aion",
  },
  {
    slug: "triggerly",
    noun: "Automation",
    letter: 0.63,
    colors: { field: "#f0c9b0", ink: "#3b1420", accent: "#b3311c", night: "#a02f16", wall: ["#f2a283", "#6c1c0e"] },
    cover: "flow",
    name: "Triggerly",
    category: "Automation",
    chapter: "building",
    status: "In progress",
    statusKind: "working",
    platform: "Web",
    role: "Full-stack developer",
    year: "2026",
    statusNote:
      "Accounts, webhooks and run logs work today. The first action, a Telegram message, is still a stand-in.",
    description: "When something happens in one app, Triggerly does the next step for you.",
    overview:
      "Each automation gets its own web address. When another service calls that address, Triggerly finds the automation behind it, runs its action and writes down how it went.",
    whyBuilt:
      "I use automation tools without seeing what they do. Building one is the best way to learn what sits between the trigger and the result.",
    whatMakesDifferent:
      "Every run leaves a record: what arrived, whether it finished, and the error if it didn't.",
    highlights: [
      "A private webhook address for every automation",
      "A log entry for each run, from received to completed or failed",
      "Sign-in, so everyone sees their own automations",
    ],
    told: [0, 1],
    challenges: [
      "Recording a failed run without losing the reason it failed",
      "Keeping triggers and actions separate, so new ones can be added",
    ],
    lessons: [
      "Understanding why a system works is worth more than assembling tools",
      "Small working features beat unfinished ambitious scopes",
    ],
    stack: ["React", "Vite", "Tailwind CSS", "JavaScript", "FastAPI", "Python", "Supabase"],
    gallery: [],
    githubUrl: "https://github.com/Varsha-98948/Triggerly",
  },
  {
    slug: "braviaboost",
    name: "BraviaBoost",
    noun: "TV tune-up",
    category: "Device software",
    chapter: "completed",
    status: "Completed",
    statusKind: "device",
    statusNote: "There's no link to visit, because it runs on one 75-inch Sony BRAVIA.",
    platform: "Android TV",
    role: "Set-up and safety checks",
    year: "2026",
    description:
      "My television at home was painfully slow, so I connected to it and cleaned it up.",
    overview:
      "A computer on the same Wi-Fi talks to the TV over the Android Debug Bridge, backs up its settings, switches off what isn't needed and installs a lighter home screen. Nothing is rooted, nothing is uninstalled, and every step can be reversed.",
    whyBuilt:
      "It also kept throwing authentication errors, and I wanted to fix it for my own use.",
    whatMakesDifferent:
      "My part was small: fitting it to my set, and adding checks so it can't switch off HDMI, the tuner or casting.",
    highlights: [
      "A clean home screen with a dock of the four apps that get used",
      "Checks that refuse to disable HDMI, the tuner or casting",
      "A dry run that prints every command and changes nothing",
    ],
    told: [1],
    challenges: [
      "Telling removable apps apart from packages the television depends on",
      "Sony's own launcher helper has to stay until the new home screen is active",
    ],
    lessons: [],
    stack: ["Python", "ADB", "PowerShell", "Android TV"],
    letter: 0.62,
    colors: { field: "#2b0b0f", ink: "#fbe9e4", accent: "#ff6a55", wall: ["#efab9b", "#6a141a"] },
    cover: "television",
    image: `${web}/braviaboost/03-four-app-dock.webp`,
    gallery: [],
    compare: {
      before: { src: `${web}/braviaboost/01-first-launch.webp`, label: "01:58, first launch" },
      after: { src: `${web}/braviaboost/03-four-app-dock.webp`, label: "02:45, four-app dock" },
    },
    credit: {
      text: "Most of the work is not mine. The launcher, the themes and the core tools come from CleanYourTV, an open-source toolkit by Gathin (MIT licence).",
      label: "CleanYourTV on GitHub",
      url: "https://github.com/Gathin23/cleanyourtv",
    },
    githubUrl: "https://github.com/Varsha-98948/BraviaBoost",
  },
  {
    slug: "wanderwave",
    name: "WanderWave",
    noun: "Travel website",
    category: "Travel",
    chapter: "archived",
    status: "Archived",
    statusKind: "archived",
    statusNote: "The original code and screenshots are gone, so the postcards are only a picture of the idea.",
    platform: "Web",
    role: "Web developer",
    year: "2024",
    description:
      "An early travel website, and my first full build with server-side Java.",
    overview:
      "People could browse destinations and itineraries, with a Java and JSP backend behind the pages.",
    whyBuilt:
      "I wanted to understand how a complete web application connects its pages to the logic on the server.",
    whatMakesDifferent:
      "It was the first time I owned both ends of an application, and saw how a decision in the backend shows up in someone's experience of the page.",
    highlights: [
      "Destination browsing and travel pages",
      "Server-side Java and JSP architecture",
    ],
    told: [0, 1],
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
    colors: { field: "#f3b6c4", ink: "#47102d", accent: "#b01f42", night: "#8d2048", wall: ["#eba3b6", "#5f1231"] },
    cover: "ticket",
    gallery: [],
  },
];

/** Everything in the gallery. */
export const PROJECTS = ALL_PROJECTS.filter((project) => project.listed !== false);

/** The ones to start with. */
export const SELECTED_PROJECTS = PROJECTS.filter((project) => project.selected);

export const getProject = (slug?: string) =>
  ALL_PROJECTS.find((project) => project.slug === slug);

/** Skills whose name in the toolkit differs from the name in a project's stack. */
const SKILL_ALIASES: Record<string, string[]> = {
  "Android (Java and XML)": ["Android"],
  "REST APIs": ["REST APIs", "Spring Boot", "GitHub API", "OpenRouter API", "Node.js"],
  PostgreSQL: ["PostgreSQL", "Neon Postgres"],
  GitHub: ["GitHub", "GitHub API", "GitHub OAuth", "GitHub Pages"],
  SQL: ["PostgreSQL", "Neon Postgres", "SQLite"],
};

export function projectsUsing(skill: string): Project[] {
  const names = SKILL_ALIASES[skill] ?? [skill];
  return PROJECTS.filter((project) => project.stack.some((item) => names.includes(item)));
}
