# From the original site to the template

Source: `https://github.com/BRG-teaching/Teaching`, `main` at `fe8c7dc`, the CAS Computational
Form-finding site (`https://brg-teaching.github.io/Teaching/`).

## What the original is made of

| Original | Role |
|----------|------|
| `website/` (`index.html`, `library.html`, `src/CourseApp.vue`, `useCourse.js`, `Spine.vue`, `PresentationSlideshow.vue`, `LibraryApp.vue`, `useLibrary.js`, `BookCover.vue`) | Vite + Vue 3 pages and logic |
| `CAS/website/data.js` (`window.CAS`) | Course title, facts, chapters, cards, decks, links, grading |
| `CAS/website/style.css`, `library.css` | Shared styles, tokens in `:root` |
| `CAS/website/library-config.js` (`window.CAS_LIBRARY`), `LIBRARY.md` in an R2 bucket | Catalogue of books and chapters for the reader |
| `CAS/website/notebook-exercises.js` (`window.CAS_NOTEBOOKS`), `CAS/jupyter/`, `CAS/website/notebooks/` | JupyterLite notebooks |
| `CAS/website/gate.js`, `icon-sizes.js`, `vendor/` | Password page, logo sizes, KaTeX, marked, DOMPurify |
| `tools/build_site.py`, `.github/workflows/pages.yml` | Assemble `docs/`, deploy to GitHub Pages |

## Shared or course-specific

| In the template | Came from | Change |
|-----------------|-----------|--------|
| `website/src/CourseApp.vue`, `useCourse.js`, `Spine.vue` | Same files | All text moved to `data.js`: brand, the “Typical ETH CAS” table (now `about`), “ECTS”, “Chapter”, “Study case”, the three parts, timeline of 8 two-week blocks (now `timeline`), footer links. Logos fall back to the chapter number |
| `website/src/PresentationSlideshow.vue` | Same file | Kept the general slide kinds (`src`, `step`, `gallery`, `caseStudy`, `references`); removed the layouts drawn for one BRG deck |
| `website/src/LessonsApp.vue`, `useLessons.js` | `LibraryApp.vue`, `useLibrary.js` | Kept the catalogue format, markdown and KaTeX rendering, reader with side list and pager, search. Reads local `course/lessons/` instead of a bucket |
| `website/src/courseData.js` | New | Defaults for labels, features, colours; the catalogue parser shared by both pages |
| `website/public/style.css`, `lessons.css` | `style.css`, `library.css` | Same rules and tokens; hard-coded colours became tokens (`--deck`, `--kicker`, `--veil`); timeline and step grids take any count |
| `website/public/gate.js` | `gate.js` | Hash and wording come from `data.js`; no hash is shipped |
| `website/vite.config.js` | Same file | Adds a plugin that serves `course/` in development, copies it at build and writes title, description, language and favicon from `data.js` |
| `tools/build_site.py` | Same file | Without the eQUILIBRIUM branch and PowerPoint copy; runs the checks; builds JupyterLite only when asked for |
| `tools/check_course.mjs`, `tools/preview_check.mjs` | New | The original's CLAUDE.md asks for a docs build and headless Chrome at desktop and mobile sizes; these do it |
| `course/data.js` | `data.js` | `window.COURSE` (the pages also accept `window.CAS`); `ects` is still read as `credits` |
| `course/theme.css` | The `:root` block of `style.css` | Per-course overrides only |
| `course/lessons/LESSONS.md` | `LIBRARY.md` | Same line format |

## Left out, on purpose

These belong to the BRG course, not to teaching sites in general:

- The terminal with Claude, Gemini and Kimi, the BRG MCP connection and the notebook bridge.
- The book library: R2 bucket, covers, series and parts, subject classification, printed-page markers.
- The Session Viewer (WebGPU) decks and the eQUILIBRIUM drawings branch.
- The deck-specific slide layouts and the measured logo sizes of the original PowerPoint (the mechanism,
  `iconSizes`, is kept).

## Assumptions

- One course per repository, published as a static site. No server, accounts, submissions or grading.
- Lessons are written in markdown by the instructor. Nothing converts slides or PDFs automatically.
- The catalogue parser expects the exact unit and lesson line formats; the check warns about lines that
  look like units or lessons but do not match.
- Notebooks need a browser with WebAssembly; packages must exist for Pyodide.
- The vendored libraries are KaTeX 0.16.11 (MIT), marked 12.0.2 (MIT) and DOMPurify 3.1.6
  (Apache-2.0 or MPL-2.0); their licence files are beside them in `website/public/vendor/`.
- The original repository carries no licence file. Ask its owners before publishing a derived site
  outside the group.

## Commands used to build and check this skill

```bash
# example course, from the skill folder
cd template && npm ci --prefix website
python -m pip install -r ../example/orbital-mechanics/course/jupyter/requirements.txt
python tools/build_site.py --course ../example/orbital-mechanics/course --out /tmp/example-site
node tools/preview_check.mjs --site /tmp/example-site --out /tmp/example-shots     # 177 of 177 checks

# a second course from the scaffold, then the update path
python scripts/new_course.py /tmp/thermo --title "Engineering Thermodynamics and Heat Transfer" --short "ME 210" \
  --chapters "First Law; Second Law; Power Cycles; Refrigeration; Heat Exchangers; Combustion; Psychrometrics" \
  --project "Design Project" --weeks 1
cd /tmp/thermo && npm ci --prefix website && python tools/build_site.py && node tools/preview_check.mjs   # 141 of 141
python scripts/new_course.py /tmp/thermo --update
```

Run on Linux with Node 20.19.4, npm 10.8.2, Python 3.14 (scripts) and 3.12 (JupyterLite 0.8.6),
Chrome stable in headless mode.
