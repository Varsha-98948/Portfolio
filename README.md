# Varsha Jairam · Portfolio

A personal portfolio for selected software projects, product experiments and professional information.

## Stack
- React + TypeScript + Vite
- React Router
- Motion for React
- Lucide icons
- Three.js for the shelf on About and the stand on Work, Matter.js for the blocks
- Hand-written CSS in `src/styles`, one file per area

## Development
```bash
npm install
npm run dev
```

## Where things live
- `src/data/projects.ts`: every project. `selected` marks the ones to start with, shown in the gallery's empty Saved view, on the resume page and by Aion.
- `src/data/portfolio.ts`: profile, education, experience, leadership and skills.
- `src/data/certificates.ts`: certificates.
- `src/data/aion-knowledge.ts`: Aion Lite's written answers. Everything else it says comes from the files above.
- `src/lib/aion/provider.ts`: set `VITE_AION_ENDPOINT` to a server of your own to replace the local answers. Keep API keys on that server.
- `src/styles/tokens.css`: colours for both themes. Light is claret, gold and pale blue on warm paper. Dark is wine red walls, gold lettering, walnut, brass and petrol blue between them. `--night`, `--trim` and `--glow` colour every wall, skirting board and pool of light.
- `colors` in `src/data/projects.ts`: each project's paint, and `wall`, the colour of its whole page by day and by night. The Work page keeps the site colours for all of them.
- `src/styles/lettering.css`: the fonts. Rakkas for headlines, Familjen Grotesk for reading, and one small font per project for its name.
- `src/components/aion/AionBody.tsx`: how Aion sits, flies, bounces and hits light switches. `data-perch` on an element gives it a seat there; add the page to `SEATED` too.
- `src/components/about/AboutHero.tsx`: the shelf on About and what each thing on it says (`THINGS`). The things are built in `about/shelf/things.ts` and move in `about/shelf/scene.ts`. The pictures in `assets/images/web/shelf` are photographs of that scene, shown until it is ready. Take them again when the shelf or the framed photo changes.
- `src/components/about/Skills.tsx`: the blocks. Tools and groups come from `SKILL_GROUPS`, what a block says from `SKILL_NOTES`, and logos from `src/data/tool-icons.ts`. They are drawn and dropped in `about/toybox`, with Matter.js.
- `src/components/about/Path.tsx`: the cable with a bulb for every date, and the badges under it. The cable itself is `src/lib/rope.ts`.
- `src/lib/paperPlane.ts`: how the letter on Contact folds and flies off. The email draft opens first, whatever the animation does.
- `src/components/home/WorkIndex.tsx`: the five pictures on the homepage wall (`HUNG`). `home/hang.ts` swings them, and `src/components/ContactBand.tsx` is the front door below.
- `src/components/work/stand`: the brass stand on Work, drawn with Three.js. The short line under each project is in `work/lines.ts`.
- `src/components/project/toys`: the thing to play with at the top of each project page. Each has a `hint` that says what to do and `means` that says what it shows about the project, so a first visit needs no guessing. The rules for a new one are at the top of `index.ts`; a project that isn't listed there shows its cover. What the toys contain (beds, messages, bank rows and so on) is made up.
- `src/components/resume/Printer.tsx` prints the resume page, and `src/components/lost` is the television on the 404 page.
- `src/components/home/Hero.tsx`: the wall, the light and the three signs that show at night (`SIGNS`). A new photo needs new files in `assets/images/web/profile`: `varsha-cutout.webp` and `varsha-shadow.webp` for the wall, `varsha-framed.webp` for the frame on About, and a new `assets/images/web/share.jpg`.
- `src/components/home/letters`: "Building is exciting." as solid letters. They hang where `.hero-one` is written, so the text stays the only place to change it. A letter that isn't in `glyphs.ts` stays flat, so add its outline from the font there.
- `src/components/song`: "Play this page". `THINGS` in `touch.ts` says what makes a sound and which, and `sound.ts` is the band, made without any audio files.
- `src/components/Asleep.tsx`: after 45 seconds without a move, or 15 in another tab, the lights go out around Aion and everything nods off. The resume page stays awake.
- `vite.config.ts`: `SITE_URL` is the published address. Shared links and their picture (`assets/images/web/share.jpg`) use it, so change it if the site moves.
- `src/context/FavoritesContext.tsx`: projects a visitor saves with the heart. They stay in that browser and show under "Saved by you" on the Work page.
- `SITE.leetcode` in `src/data/portfolio.ts`: paste a LeetCode profile link there and it appears in the footer, on Contact and in Aion's answers.

A new project needs its own lettering: add a font file with the letters of its name to `src/assets/fonts/marks`, an `@font-face` called `wm-<slug>`, and a `letter` size in `projects.ts`. Without one, the name falls back to Rakkas.

## Build
```bash
npm run build
npm run preview
```

The site only uses the prepared pictures in `assets/images/web`. `assets/images/certificates` and `assets/images/profile` hold the original certificates and an unused photo, and are never published. The earlier HTML site is in the git history.
