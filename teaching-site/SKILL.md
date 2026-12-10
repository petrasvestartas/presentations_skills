---
name: teaching-site
description: Build or adapt a static teaching website for a course - a course page with hero, contents, course map, timeline and chapter sections with cards and slide decks, plus a lessons reader with equations, code, exercises and optional in-browser notebooks. Use when an instructor asks for a course site, a teaching site, lesson pages or a syllabus site for a new course, wants an existing site made from this template restyled, reordered or extended, or wants it validated and previewed at desktop and mobile widths. Not for single slide decks, a blog, or a site that needs a server, logins or grading.
---

# Teaching site

A reusable form of the BRG CAS Computational Form-finding site (`BRG-teaching/Teaching`). The pages,
components, styles and build are shared and stay untouched; one folder, `course/`, holds everything
that belongs to a course. A new course is a new `course/` folder.

## What is in this skill

| Path | Use |
|------|-----|
| `template/` | The shared site: `website/` (Vite + Vue 3 pages, components, styles, vendored KaTeX, marked, DOMPurify), `tools/` (check, build, preview, gate hash), Pages workflow, README and CLAUDE.md for the course repository |
| `scripts/new_course.py` | Creates a course site from the template, copies the example, or updates the shared files of an existing site |
| `example/orbital-mechanics/course/` | A complete course in another subject: 6 chapters, 8 lessons, a slide deck, a notebook, its own theme |
| `example/orbital-mechanics/screenshots/` | What the built example looks like at 1440 and 390 px wide, with the check report of that run |
| `references/course-data.md` | Every key of `course/data.js`, the slide kinds and the theme tokens |
| `references/lessons.md` | The lesson catalogue, markdown conventions, exercises, notebooks |
| `references/source-map.md` | What came from the original site, what was left out, assumptions and dependencies |

## Inputs to get from the instructor

Ask only for what is missing; everything else has a working default.

1. **Course name**, a short code if it has one, and the line for the institution.
2. **Chapters in order**, and roughly how many weeks each takes. Whether a project runs across the course.
3. **Lessons**: existing notes, slides or a syllabus to turn into markdown, or start from placeholders.
4. **Look**: brand colours (two are enough for a chapter ramp) and a hero picture, if any.
5. **Optional parts**: course map, timeline, lessons, slide decks, notebooks in the browser, a password page.
6. **Where it will be published**: a GitHub repository for Pages, or any static host.

## Make a new site

```bash
python scripts/new_course.py ../thermo-site --title "Thermodynamics" --short "ME 210" \
  --org "Mechanical Engineering · Example University" \
  --chapters "First Law; Second Law; Power Cycles" --project "Design Project" --weeks 2 \
  --color-from "#3057b1" --color-to "#c2367d"
cd ../thermo-site
npm ci --prefix website
python tools/build_site.py
node tools/preview_check.mjs
```

The result builds at once: each chapter has a colour, a numbered logo, a lesson unit and a starter
lesson that shows equations, code, a table and an exercise. Then replace the placeholders:

1. **`course/data.js`**: facts, chapter cards (`contents`, `resources`, `exercises`, `submission`),
   `focus` pictures, project `steps`, `links`, `grading`, `labels`, `features`.
   See `references/course-data.md`.
2. **`course/lessons/`**: one folder per unit, one markdown file per lesson, order in `LESSONS.md`.
   See `references/lessons.md`.
3. **`course/theme.css`** and each chapter's `color`: the look.
4. **`course/logos/`**, `images/`, `presentations/`: pictures. SVG logos on a transparent ground work best.

To start from a finished course instead, run `new_course.py TARGET --example` and edit it.

## Adapt an existing site

- **Reorder chapters**: move the objects in `chapters`. Numbers, the menu, the map, the spine and the
  timeline follow.
- **Reorder or add lessons**: move or add lines in `LESSONS.md`.
- **Rebrand**: `theme.css` tokens, chapter colours, `hero`, `short`, `org`.
- **Turn a part off**: `features: { map: false }`, or leave out a card or a key.
- **Another language**: set `lang` and every entry of `labels`.
- **Take newer shared files**: `python scripts/new_course.py TARGET --update` replaces `website/` and
  `tools/` and leaves `course/` alone.

Never put a course's text, names or colours into `website/` or `tools/`. If the shared pages cannot do
something, add it to `template/` here in a way that reads from `data.js`, so every course gets it.

## Validate

Run all three, in this order, after any change.

| Step | Command | Catches |
|------|---------|---------|
| Check the course | `node tools/check_course.mjs` | Missing files, lessons not in the catalogue, broken links and pictures in lessons, unclosed `$$` and code fences, slides without `alt`, chapter colours with poor contrast, unknown units and notebooks |
| Build | `python tools/build_site.py` | Runs the check, builds `docs/`, then checks every file the pages refer to exists |
| Preview | `node tools/preview_check.mjs` | Headless Chrome at 1440 × 900 and 390 × 844: the menu as a sidebar and as a drawer, a menu link landing on its chapter, cards, a slide deck with arrow keys and Escape, the lesson list and search, every lesson (equations typeset, no page-wide sideways scroll, focus and current-lesson marking, line length), notebooks if built. Writes `screenshots/*.png` and `report.json` |

Then **look at the screenshots**. The script proves that nothing overflows or fails to load; it cannot
tell whether a hero title sits on top of the picture's subject or a logo is too small. Read at least the
hero, map, timeline, one chapter, one slide and one lesson at both widths.

For live editing: `npm run dev --prefix website` serves the pages at `http://localhost:5173` and reads
`course/` directly.

## What to preserve

These are the parts of the teaching experience that are easy to break while adapting.

- **Responsive layout**: the menu is a sidebar from 1180 px and a button with a drawer below; the course
  map becomes a grid and the timeline scrolls inside its own box on narrow screens; the reader's lesson
  list moves above the text below 900 px. Wide equations, tables and code scroll in their own box.
- **Accessible navigation**: skip links; `aria-current` on the current section and lesson; cards are
  native `<details>`; decks are native `<dialog>` with focus on Close, arrow keys and Escape; focus moves
  to the lesson when it changes; scrollable code and tables can be focused; visible focus rings;
  reduced-motion is respected. Every slide and picture needs alt text, and the check enforces it for slides.
- **Readable technical content**: a measure of about 75 characters, KaTeX with MathML for screen readers,
  code labelled with its language, exercises marked and solutions closed until opened.

## Dependencies and assumptions

- **Node 20.19+ or 22.12+** with npm, for Vite 8 and Vue 3. **Python 3.9+** for the build and scaffold
  scripts (standard library only). **Chrome or Chromium** for `preview_check.mjs`; pass `--chrome PATH`
  or set `CHROME` if it is not in a usual place.
- **JupyterLite** (`course/jupyter/requirements.txt`) only for courses with `features.notebooks`.
- The site is static and uses relative addresses, so it works under any path. Open Sans and JetBrains
  Mono are loaded from Google Fonts; everything else is served from the site.
- Chapter colours must be six-digit hex: card tints are made by adding an alpha value to them.
- The password gate keeps casual visitors out and nothing more. Do not put anything confidential, or
  anything students must not see (solutions to graded work), on a static site.
- No syntax highlighting, as in the original: code is monospaced on a tinted ground.

More on each of these, and on what was left out of the original site, is in `references/source-map.md`.
