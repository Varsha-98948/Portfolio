# Varsha Jairam · Portfolio

A personal portfolio for selected software projects, product experiments and professional information.

## Stack
- React + TypeScript + Vite
- React Router
- Motion for React
- Lucide icons
- Hand-written CSS in `src/styles`, one file per area

## Development
```bash
npm install
npm run dev
```

## Where things live
- `src/data/projects.ts`: every project. `selected` puts one behind the gallery's Selected filter.
- `src/data/portfolio.ts`: profile, education, experience, leadership and skills.
- `src/data/certificates.ts`: certificates.
- `src/data/aion-knowledge.ts`: Aion Lite's written answers. Everything else it says comes from the files above.
- `src/lib/aion/provider.ts`: set `VITE_AION_ENDPOINT` to a server of your own to replace the local answers. Keep API keys on that server.
- `src/styles/tokens.css`: colours for both themes, taken from the sweater in the profile photo.
- `src/styles/lettering.css`: the fonts. Rakkas for headlines, Mansalva for the pen notes, Familjen Grotesk for reading, and one small font per project for its name.
- `src/components/Pen.tsx`: the hand-drawn arrows, circles and underlines.

A new project needs its own lettering: add a font file with the letters of its name to `src/assets/fonts/marks`, an `@font-face` called `wm-<slug>`, and a `letter` size in `projects.ts`. Without one, the name falls back to Rakkas.

## Build
```bash
npm run build
npm run preview
```

The original HTML pages and assets are retained in the repository while the React experience is developed on `redesign/react-portfolio`.
