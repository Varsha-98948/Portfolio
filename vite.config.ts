import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { PROJECTS } from "./src/data/projects";

/**
 * Copies static portfolio assets (images, resume PDF, favicon) into dist/
 * while keeping the original root HTML/assets structure untouched.
 */
function copyPortfolioAssets(): Plugin {
  let outDir = "";
  return {
    name: "copy-portfolio-assets",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const rootDir = process.cwd();
      if (!fs.existsSync(outDir)) return;

      const copyPairs: Array<[string, string]> = [
        ["favicon.svg", "favicon.svg"],
        ["assets/images", "assets/images"],
        ["assets/pdf", "assets/pdf"],
      ];

      for (const [srcRel, destRel] of copyPairs) {
        const src = path.resolve(rootDir, srcRel);
        const dest = path.resolve(outDir, destRel);
        if (!fs.existsSync(src)) continue;
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        // The site only uses the prepared copies in images/web. The originals stay
        // in the repository, because some show people's names, emails and numbers.
        const originals = ["projects", "certificates", "profile"].map((dir) => path.resolve(rootDir, "assets/images", dir));
        fs.cpSync(src, dest, { recursive: true, force: true, filter: (file) => !originals.includes(path.resolve(file)) });
      }
    },
  };
}

/** Where the site is published. Shared links and their picture need the full address. */
const SITE_URL = "https://varshajairam.vercel.app";

/**
 * A link pasted into a chat is read without running any code, so every page gets
 * its own copy of index.html with its own title and description in the head.
 */
function sharePages(): Plugin {
  const pages: [string, string, string][] = [
    ["work", "Work", `${PROJECTS.length} projects across web, Android and simulation, by Varsha Jairam.`],
    ["about", "About", "From a diploma and a curiosity about how things work to building software people can use."],
    ["resume", "Resume", "Education, skills, internships and projects of Varsha Jairam, in one concise view."],
    ["contact", "Contact", "Write to Varsha Jairam about software, internships or a project."],
    ...PROJECTS.map((p) => [`work/${p.slug}`, p.name, p.description] as [string, string, string]),
  ];
  const safe = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  let outDir = "";
  return {
    name: "share-pages",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", SITE_URL),
    closeBundle() {
      const index = path.join(outDir, "index.html");
      if (!fs.existsSync(index)) return;
      const html = fs.readFileSync(index, "utf8");
      for (const [route, name, about] of pages) {
        const title = safe(`${name} | Varsha Jairam`);
        const page = html
          .replace(/<title>[^<]*/, `<title>${title}`)
          .replace(/(property="og:title"\s+content=")[^"]*/, `$1${title}`)
          .replace(/((?:name|property)="(?:og:)?description"\s+content=")[^"]*/g, `$1${safe(about)}`)
          .replace(/(property="og:url"\s+content=")[^"]*/, `$1${SITE_URL}/${route}`);
        fs.mkdirSync(path.join(outDir, route), { recursive: true });
        fs.writeFileSync(path.join(outDir, route, "index.html"), page);
      }
    },
  };
}

/**
 * The earlier static pages (about.html, resume.html and so on) still sit in the
 * root. Without this, opening /about in development would serve the old page
 * instead of the React route. Production never sees them.
 */
function preferReactRoutes(): Plugin {
  return {
    name: "prefer-react-routes",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const path = (req.url ?? "").split("?")[0];
        const wantsPage = req.headers.accept?.includes("text/html");
        if (wantsPage && !path.startsWith("/assets/") && (path.endsWith(".html") || !path.includes("."))) req.url = "/index.html";
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [preferReactRoutes(), react(), tailwindcss(), copyPortfolioAssets(), sharePages()],
  build: {
    outDir: "dist",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          "motion-vendor": ["motion/react"],
        },
      },
    },
  },
});
