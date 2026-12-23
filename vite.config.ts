import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Copies static portfolio assets (images, resume PDF, favicon) into dist/
 * while keeping the original root HTML/assets structure untouched.
 */
function copyPortfolioAssets(): Plugin {
  return {
    name: "copy-portfolio-assets",
    closeBundle() {
      const rootDir = process.cwd();
      const outDir = path.resolve(rootDir, "dist");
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
        fs.cpSync(src, dest, { recursive: true, force: true });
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
  plugins: [preferReactRoutes(), react(), tailwindcss(), copyPortfolioAssets()],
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
